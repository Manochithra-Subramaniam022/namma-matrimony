import { supabase } from '@/lib/supabase';
import { getDeletedProfilesSetAsync } from '@/backend/utils/deletedProfilesStore';
import { setProfileStatusOverrideAsync, getProfileStatusOverridesMapAsync, applyStatusOverrideFromMap } from '@/backend/utils/profileStatusStore';
import { getProfileEditOverridesMapAsync, applyEditOverrideToRawProfile } from '@/backend/utils/profileEditStore';

export function parseSupabaseStorageUrl(url?: string | null): { bucket: string; path: string } | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/(.+?)(?:\?.*)?$/);
  if (!match) return null;
  const bucket = decodeURIComponent(match[1]);
  const path = decodeURIComponent(match[2]);
  return { bucket, path };
}

export async function signStorageUrl(url?: string | null, expiresIn = 86400 * 7): Promise<string | null> {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('data:')) return url;
  if (url.includes('/storage/v1/object/sign/') && url.includes('token=')) return url;

  const parsed = parseSupabaseStorageUrl(url);
  if (!parsed) return url;

  try {
    const { data, error } = await supabase.storage
      .from(parsed.bucket)
      .createSignedUrl(parsed.path, expiresIn);
    if (!error && data?.signedUrl) {
      return data.signedUrl;
    }
  } catch (e) {
    console.warn('signStorageUrl error:', e);
  }
  return url;
}

export interface AdminProfileStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export async function getAllProfilesForAdmin(options?: {
  status?: string;
  search?: string;
  gender?: string;
}) {
  try {
    let query = supabase.from('Profile').select('*');

    if (options?.gender && options.gender !== 'ALL') {
      query = query.eq('gender', options.gender);
    }

    const [{ data: rawProfiles, error }, deletedSet, statusMap, editMap] = await Promise.all([
      query.order('id', { ascending: false }),
      getDeletedProfilesSetAsync(),
      getProfileStatusOverridesMapAsync(),
      getProfileEditOverridesMapAsync(),
    ]);

    if (error) {
      console.error('getAllProfilesForAdmin error:', error);
      throw error;
    }

    const profiles = (rawProfiles || [])
      .filter((p: any) => {
        if (p.rejectedReason === '__DELETED_BY_ADMIN__' || p.jathagamData?.deletedByAdmin === true) return false;
        const pId = p.id ? String(p.id).trim().toLowerCase() : '';
        const pDisp = p.displayId ? String(p.displayId).trim().toLowerCase() : '';
        if (pId && deletedSet.ids.has(pId)) return false;
        if (pDisp && deletedSet.displayIds.has(pDisp)) return false;
        return true;
      })
      .map((p: any) => applyEditOverrideToRawProfile(applyStatusOverrideFromMap(p, statusMap), editMap));

    // Fast bulk fetching of associated Users, Families, Siblings, and Educations
    const userIds = Array.from(new Set(profiles.map((p) => p.userId).filter(Boolean)));
    const profileIds = Array.from(new Set(profiles.map((p) => p.id).filter(Boolean)));
    const mobiles = Array.from(new Set(profiles.map((p) => p.profileCreatedBy).filter(Boolean)));

    // Fetch in parallel
    const [usersByIdRes, usersByMobileRes, familiesByUserIdRes, educationsRes, expectationsRes] = await Promise.all([
      userIds.length > 0
        ? supabase.from('User').select('id, email, mobile_no, whatsappProfileDeliveryNumber, createdAt').in('id', userIds)
        : { data: [] },
      mobiles.length > 0
        ? supabase.from('User').select('id, email, mobile_no, whatsappProfileDeliveryNumber, createdAt').in('mobile_no', mobiles)
        : { data: [] },
      userIds.length > 0
        ? supabase.from('Family').select('*').in('userId', userIds)
        : { data: [] },
      profileIds.length > 0
        ? supabase.from('Education').select('*').in('profileId', profileIds)
        : { data: [] },
      userIds.length > 0
        ? supabase.from('Expectations').select('*').in('userId', userIds)
        : { data: [] },
    ]);

    // Build fast lookup maps
    const usersByIdMap = new Map<string, any>();
    (usersByIdRes.data || []).forEach((u: any) => usersByIdMap.set(u.id, u));

    const usersByMobileMap = new Map<string, any>();
    (usersByMobileRes.data || []).forEach((u: any) => usersByMobileMap.set(u.mobile_no, u));

    const familiesByUserIdMap = new Map<string, any>();
    (familiesByUserIdRes.data || []).forEach((f: any) => familiesByUserIdMap.set(f.userId, f));

    const expectationsByUserIdMap = new Map<string, any>();
    (expectationsRes.data || []).forEach((exp: any) => expectationsByUserIdMap.set(exp.userId, exp));

    // Fetch any families and expectations by creator mobile user IDs if not found by profile.userId
    const secondaryUserIdsToFetch = mobiles
      .map((m) => usersByMobileMap.get(m)?.id)
      .filter((uid) => uid && (!familiesByUserIdMap.has(uid) || !expectationsByUserIdMap.has(uid)));

    if (secondaryUserIdsToFetch.length > 0) {
      const [extraFamiliesRes, extraExpRes] = await Promise.all([
        supabase.from('Family').select('*').in('userId', secondaryUserIdsToFetch),
        supabase.from('Expectations').select('*').in('userId', secondaryUserIdsToFetch),
      ]);
      (extraFamiliesRes.data || []).forEach((f: any) => familiesByUserIdMap.set(f.userId, f));
      (extraExpRes.data || []).forEach((exp: any) => expectationsByUserIdMap.set(exp.userId, exp));
    }

    // Collect all family IDs for bulk Sibling fetch
    const familyIds = Array.from(familiesByUserIdMap.values()).map((f) => f.id).filter(Boolean);
    const siblingsRes = familyIds.length > 0
      ? await supabase.from('Sibling').select('*').in('familyId', familyIds)
      : { data: [] };

    const siblingsByFamilyIdMap = new Map<string, any[]>();
    (siblingsRes.data || []).forEach((s: any) => {
      const list = siblingsByFamilyIdMap.get(s.familyId) || [];
      list.push(s);
      siblingsByFamilyIdMap.set(s.familyId, list);
    });

    const educationsByProfileIdMap = new Map<string, any[]>();
    (educationsRes.data || []).forEach((e: any) => {
      const list = educationsByProfileIdMap.get(e.profileId) || [];
      list.push(e);
      educationsByProfileIdMap.set(e.profileId, list);
    });

    // Enrich profiles synchronously using pre-fetched Maps
    const enrichedProfiles = profiles.map((p) => {
      let user = p.userId ? usersByIdMap.get(p.userId) : null;
      if (!user && p.profileCreatedBy) {
        user = usersByMobileMap.get(p.profileCreatedBy);
      }

      let userContact: any = {
        mobile: user?.mobile_no || p.profileCreatedBy || null,
        email: user?.email && !user.email.endsWith('@nammamatrimony.local') ? user.email : null,
        whatsapp: user?.whatsappProfileDeliveryNumber || user?.mobile_no || p.profileCreatedBy || null,
        registeredAt: user?.createdAt || null,
      };

      let family: any = (p.userId ? familiesByUserIdMap.get(p.userId) : null) || (user?.id ? familiesByUserIdMap.get(user.id) : null) || null;

      const siblings = family?.id ? (siblingsByFamilyIdMap.get(family.id) || []) : [];
      const educations = p.id ? (educationsByProfileIdMap.get(p.id) || []) : [];

      const dbSiblings = Array.isArray(siblings) && siblings.length > 0
        ? siblings.map((s: any) => ({ name: s.name, relation: s.relation, maritalStatus: s.status }))
        : [];
      const jsonSiblings = Array.isArray(p.jathagamData?.siblingsList) && p.jathagamData.siblingsList.length > 0
        ? p.jathagamData.siblingsList
        : (family?.siteLand ? (() => { try { const parsed = JSON.parse(family.siteLand); return Array.isArray(parsed) ? parsed : []; } catch { return []; } })() : []);
      const siblingsList = dbSiblings.length > 0 ? dbSiblings : jsonSiblings;

      const dbEdu = Array.isArray(educations) && educations.length > 0
        ? educations.map((e: any) => ({ level: e.level, degree: e.degreeName, institution: e.institution }))
        : [];
      const jsonEdu = Array.isArray(p.jathagamData?.educationList) && p.jathagamData.educationList.length > 0
        ? p.jathagamData.educationList
        : [];
      const educationList = dbEdu.length > 0 ? dbEdu : (jsonEdu.length > 0 ? jsonEdu : (p.education ? [{ level: 'Degree', degree: p.education, institution: '' }] : []));

      const isFatherLate = String(family?.fatherLivingStatus || p.jathagamData?.fatherLivingStatus || p.fatherLivingStatus || family?.fatherStatus || p.jathagamData?.fatherStatus || p.fatherStatus).toUpperCase() === 'LATE';
      const isMotherLate = String(family?.motherLivingStatus || p.jathagamData?.motherLivingStatus || p.motherLivingStatus || family?.motherStatus || p.jathagamData?.motherStatus || p.motherStatus).toUpperCase() === 'LATE';

      const fatherName = family?.fatherName || p.jathagamData?.fatherName || p.fatherName || null;
      const fatherOccupation = isFatherLate ? null : (family?.fatherStatus || p.jathagamData?.fatherOccupation || p.fatherOccupation || null);
      const fatherMobile = family?.fatherMobile || p.jathagamData?.fatherMobile || p.fatherMobile || null;

      const motherName = family?.motherName || p.jathagamData?.motherName || p.motherName || null;
      const motherOccupation = isMotherLate ? null : (family?.motherStatus || p.jathagamData?.motherOccupation || p.motherOccupation || null);
      const motherMobile = family?.motherMobile || p.jathagamData?.motherMobile || p.motherMobile || null;

      return {
        ...p,
        // Flattened backward-compatible accessors
        fatherName,
        fatherStatus: isFatherLate ? 'LATE' : (family?.fatherStatus || p.jathagamData?.fatherStatus || p.fatherStatus || 'ALIVE'),
        fatherLivingStatus: isFatherLate ? 'LATE' : 'ALIVE',
        fatherOccupation,
        fatherMobile,

        motherName,
        motherStatus: isMotherLate ? 'LATE' : (family?.motherStatus || p.jathagamData?.motherStatus || p.motherStatus || 'ALIVE'),
        motherLivingStatus: isMotherLate ? 'LATE' : 'ALIVE',
        motherOccupation,
        motherMobile,

        workNature: family?.workNature || p.jathagamData?.workNature || p.workNature || null,
        workSector: p.jathagamData?.workSector || null,
        businessType: p.jathagamData?.businessType || null,
        workMode: p.jathagamData?.workMode || null,
        businessDetails: p.jathagamData?.businessDetails || null,
        designation: family?.designation || p.jathagamData?.designation || p.designation || null,
        companyName: family?.organisation || p.jathagamData?.companyName || p.companyName || null,
        monthlyIncome: p.monthlyIncome || p.jathagamData?.monthlyIncome || family?.salary || null,
        annualIncome: null,
        workCity: family?.workingAddress || p.jathagamData?.workCity || p.workCity || null,
        workMapLink: family?.googleLocation || p.jathagamData?.workMapLink || p.workMapLink || null,

        houseType: family?.houseType || p.jathagamData?.houseType || p.houseType || null,
        houseSqft: family?.houseSqFt || p.jathagamData?.houseSqft || p.houseSqft || null,
        rentalIncome: family?.rentalIncome || p.jathagamData?.rentalIncomeMonthly || p.rentalIncome || null,
        thottam: family?.thottam || p.jathagamData?.agriculturalLandAcres || p.thottam || null,
        vacantLand: family?.vacantLand || p.jathagamData?.vacantLandSqft || p.vacantLand || null,
        totalAssetValue: family?.totalAssetValue || p.jathagamData?.totalNetAssets || p.totalAssetValue || null,
        propertyComments: family?.assetComments || p.jathagamData?.propertyComments || p.propertyComments || null,
        goldPavun: p.jathagamData?.goldPavun || p.goldPavun || null,
        seerCash: p.jathagamData?.seerCash || p.seerCash || null,
        seerVehicle: p.jathagamData?.seerVehicle || p.seerVehicle || null,
        dowryDetails: (family?.dowryDetails && !family.dowryDetails.includes('Gold: 0 Pavun')) ? family.dowryDetails : (p.jathagamData?.dowryDetails || null),

        educationList,
        siblingsList,
        userContact,
        family: {
          ...(family || {}),
          fatherName,
          fatherStatus: isFatherLate ? 'LATE' : (family?.fatherStatus || p.jathagamData?.fatherStatus || p.fatherStatus || 'ALIVE'),
          fatherLivingStatus: isFatherLate ? 'LATE' : 'ALIVE',
          fatherOccupation,
          fatherMobile,
          motherName,
          motherStatus: isMotherLate ? 'LATE' : (family?.motherStatus || p.jathagamData?.motherStatus || p.motherStatus || 'ALIVE'),
          motherLivingStatus: isMotherLate ? 'LATE' : 'ALIVE',
          motherOccupation,
          motherMobile,
          siblings: siblingsList,
        },
        // Normalized Documents & Attachments
        photoUrl: p.photoUrl || p.profilePhotoUrl || p.jathagamData?.photoUrl || null,
        jathakamUrl: p.jathakamUrl || p.horoscopeUrl || p.jathagamData?.jathakamUrl || p.jathagamData?.horoscopeUrl || null,
        horoscopeUrl: p.jathakamUrl || p.horoscopeUrl || p.jathagamData?.horoscopeUrl || p.jathagamData?.jathakamUrl || null,
        idProofUrl: p.idProofUrl || p.jathagamData?.idProofUrl || null,
        casteCertificateUrl: p.casteCertificateUrl || p.jathagamData?.casteCertificateUrl || null,

        expectations: (p.userId ? expectationsByUserIdMap.get(p.userId) : null) || (user?.id ? expectationsByUserIdMap.get(user.id) : null) || p.jathagamData?.expectations || {},
      };
    });

    // Sign private storage URLs with 7-day validity so they render seamlessly
    const signedProfiles = await Promise.all(
      enrichedProfiles.map(async (p) => {
        const [photoUrl, jathakamUrl, idProofUrl, casteCertificateUrl] = await Promise.all([
          signStorageUrl(p.photoUrl),
          signStorageUrl(p.jathakamUrl),
          signStorageUrl(p.idProofUrl),
          signStorageUrl(p.casteCertificateUrl),
        ]);
        return {
          ...p,
          photoUrl: photoUrl || p.photoUrl,
          jathakamUrl: jathakamUrl || p.jathakamUrl,
          horoscopeUrl: jathakamUrl || p.jathakamUrl,
          idProofUrl: idProofUrl || p.idProofUrl,
          casteCertificateUrl: casteCertificateUrl || p.casteCertificateUrl,
        };
      })
    );

    // Filter by status & search term if provided (after status overrides are applied)
    let filtered = signedProfiles;
    if (options?.status && options.status !== 'ALL') {
      filtered = filtered.filter((p) => (p.status || 'PENDING') === options.status);
    }
    if (options?.search && options.search.trim()) {
      const q = options.search.trim().toLowerCase();
      filtered = filtered.filter((p) => {
        const name = (p.name || '').toLowerCase();
        const displayId = (p.displayId || '').toLowerCase();
        const mobile = (p.userContact?.mobile || '').toLowerCase();
        const city = (p.city || '').toLowerCase();
        const caste = (p.caste || '').toLowerCase();
        return (
          name.includes(q) ||
          displayId.includes(q) ||
          mobile.includes(q) ||
          city.includes(q) ||
          caste.includes(q)
        );
      });
    }

    // Compute stats across all profiles
    const stats: AdminProfileStats = {
      total: signedProfiles.length,
      pending: signedProfiles.filter((p) => !p.status || p.status === 'PENDING').length,
      approved: signedProfiles.filter((p) => p.status === 'APPROVED').length,
      rejected: signedProfiles.filter((p) => p.status === 'REJECTED').length,
    };

    return {
      success: true,
      profiles: filtered,
      stats,
    };
  } catch (err: any) {
    console.error('Error in getAllProfilesForAdmin:', err);
    return {
      success: false,
      error: err.message || 'Failed to fetch profiles',
      profiles: [],
      stats: { total: 0, pending: 0, approved: 0, rejected: 0 },
    };
  }
}

export async function updateProfileStatus(params: {
  profileId: string;
  status: 'APPROVED' | 'REJECTED' | 'PENDING';
  rejectedReason?: string;
  approvedBy?: string;
}) {
  try {
    const { profileId, status, rejectedReason, approvedBy = 'ADMIN' } = params;

    if (!profileId) {
      throw new Error('Profile ID is required.');
    }

    // First find the profile by id or displayId
    let query = supabase.from('Profile').select('id, displayId, name, userId, status');
    if (profileId.toLowerCase().startsWith('nm-')) {
      query = query.ilike('displayId', profileId);
    } else {
      query = query.or(`id.eq.${profileId},displayId.ilike.${profileId}`);
    }

    const { data: profile, error: findError } = await query.maybeSingle();

    if (findError || !profile) {
      throw new Error('Profile not found.');
    }

    const nowIso = new Date().toISOString();
    const updatePayload: any = {
      status,
      isLive: status === 'APPROVED',
      approvedAt: status === 'APPROVED' ? nowIso : null,
      approvedBy: status === 'APPROVED' ? approvedBy : null,
      rejectedReason: status === 'REJECTED' ? (rejectedReason || 'Admin Denied') : null,
    };

    // Persist status override in local + Supabase fallback so RLS on Profile UPDATE never reverts status on refresh
    await setProfileStatusOverrideAsync(profile.id, profile.displayId, {
      status,
      isLive: updatePayload.isLive,
      approvedAt: updatePayload.approvedAt,
      approvedBy: updatePayload.approvedBy,
      rejectedReason: updatePayload.rejectedReason,
      updatedAt: nowIso,
    });

    const { data: updated, error: updateError } = await supabase
      .from('Profile')
      .update(updatePayload)
      .eq('id', profile.id)
      .select()
      .maybeSingle();

    if (updateError) {
      console.warn('Supabase status update blocked/failed, using local profile_statuses store:', updateError.message);
    }

    return {
      success: true,
      message: `Profile ${profile.displayId || profile.name} marked as ${status}`,
      profile: updated || { ...profile, ...updatePayload },
    };
  } catch (err: any) {
    console.error('Error in updateProfileStatus:', err);
    return {
      success: false,
      error: err.message || 'Failed to update profile status',
    };
  }
}

