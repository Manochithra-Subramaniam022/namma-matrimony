import { supabase } from '@/lib/supabase';
import { markProfileDeletedAsync, getDeletedProfilesSetAsync, isProfileMarkedDeleted } from '@/backend/utils/deletedProfilesStore';
import { getProfileStatusOverridesMapAsync, applyStatusOverrideFromMap, setProfileStatusOverrideAsync } from '@/backend/utils/profileStatusStore';
import { saveProfileEditOverrideAsync, getProfileEditOverridesMapAsync, applyEditOverrideToRawProfile } from '@/backend/utils/profileEditStore';

export async function getNextRegistrationId(): Promise<string> {
  try {
    const { data: profiles, error } = await supabase
      .from('Profile')
      .select('displayId')
      .not('displayId', 'is', null);

    if (error) {
      console.error('Supabase getNextRegistrationId query error:', error);
      return 'NM-0001';
    }

    let maxNum = 0;
    if (profiles && profiles.length > 0) {
      for (const p of profiles) {
        if (p.displayId) {
          const match = p.displayId.match(/nm-(\d+)/i);
          if (match) {
            const num = parseInt(match[1], 10);
            if (!isNaN(num) && num > maxNum) {
              maxNum = num;
            }
          }
        }
      }
    }
    const nextNum = maxNum + 1;
    return `NM-${String(nextNum).padStart(4, '0')}`;
  } catch (err) {
    console.error('getNextRegistrationId failed:', err);
    return 'NM-0001';
  }
}

function isSoftDeletedProfile(p: any): boolean {
  return Boolean(
    p &&
    (p.rejectedReason === '__DELETED_BY_ADMIN__' ||
      p.jathagamData?.deletedByAdmin === true ||
      isProfileMarkedDeleted(p.id, p.displayId))
  );
}

export async function getProfilesByMobile(mobile: string) {
  try {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    if (!cleanMobile || cleanMobile.length < 10) return [];

    const { data: user } = await supabase
      .from('User')
      .select('id, email, mobile_no, whatsappProfileDeliveryNumber')
      .or(`mobile_no.eq.${cleanMobile},mobile_no.ilike.%${cleanMobile}%`)
      .limit(1)
      .maybeSingle();

    let query = supabase.from('Profile').select('*');
    if (user?.id) {
      query = query.or(`userId.eq.${user.id},profileCreatedBy.eq.${cleanMobile},profileCreatedBy.ilike.%${cleanMobile}%`);
    } else {
      query = query.or(`profileCreatedBy.eq.${cleanMobile},profileCreatedBy.ilike.%${cleanMobile}%`);
    }

    const [{ data: profiles, error }, deletedSet, statusMap, editMap] = await Promise.all([
      query.order('displayId', { ascending: false }),
      getDeletedProfilesSetAsync(),
      getProfileStatusOverridesMapAsync(),
      getProfileEditOverridesMapAsync(),
    ]);
    if (error) {
      console.error('getProfilesByMobile query error:', error);
      return [];
    }

    const activeProfiles = (profiles || [])
      .filter((p) => {
        if (isSoftDeletedProfile(p)) return false;
        const pId = p.id ? String(p.id).trim().toLowerCase() : '';
        const pDisp = p.displayId ? String(p.displayId).trim().toLowerCase() : '';
        if (pId && deletedSet.ids.has(pId)) return false;
        if (pDisp && deletedSet.displayIds.has(pDisp)) return false;
        return true;
      })
      .map((p) => applyEditOverrideToRawProfile(applyStatusOverrideFromMap(p, statusMap), editMap));

    // Attach family and expectations for each profile
    const fullProfiles = await Promise.all(
      activeProfiles.map(async (p) => {
        let family: any = null;
        if (p.userId) {
          const { data: f } = await supabase.from('Family').select('*').eq('userId', p.userId).maybeSingle();
          family = f;
        }

        const { data: expectations } = p.userId
          ? await supabase.from('Expectations').select('*').eq('userId', p.userId).maybeSingle()
          : { data: null };

        const { data: siblings } = family?.id
          ? await supabase.from('Sibling').select('*').eq('familyId', family.id)
          : { data: [] };

        const { data: educations } = p.id
          ? await supabase.from('Education').select('*').eq('profileId', p.id)
          : { data: [] };

        const dbSiblings = Array.isArray(siblings) && siblings.length > 0
          ? siblings.map((s: any) => ({ name: s.name, relation: s.relation, maritalStatus: s.status }))
          : [];
        const jsonSiblings = Array.isArray(p.jathagamData?.siblingsList) && p.jathagamData.siblingsList.length > 0
          ? p.jathagamData.siblingsList
          : (family?.siteLand ? (() => { try { const parsed = JSON.parse(family.siteLand); return Array.isArray(parsed) ? parsed : []; } catch { return []; } })() : []);
        const siblingsList = Array.isArray(p.jathagamData?.siblingsList) ? p.jathagamData.siblingsList : (jsonSiblings.length > 0 ? jsonSiblings : dbSiblings);

        const dbEdu = Array.isArray(educations) && educations.length > 0
          ? educations.map((e: any) => ({ level: e.level, degree: e.degreeName, institution: e.institution }))
          : [];
        const jsonEdu = Array.isArray(p.jathagamData?.educationList) && p.jathagamData.educationList.length > 0
          ? p.jathagamData.educationList
          : [];
        const educationList = jsonEdu.length > 0 ? jsonEdu : (dbEdu.length > 0 ? dbEdu : (p.education ? [{ level: 'Degree', degree: p.education, institution: '' }] : []));

        const isFatherLate = String(p.jathagamData?.fatherLivingStatus || p.jathagamData?.fatherStatus || family?.fatherLivingStatus || p.fatherLivingStatus || family?.fatherStatus || p.fatherStatus).toUpperCase() === 'LATE';
        const isMotherLate = String(p.jathagamData?.motherLivingStatus || p.jathagamData?.motherStatus || family?.motherLivingStatus || p.motherLivingStatus || family?.motherStatus || p.motherStatus).toUpperCase() === 'LATE';

        const fatherName = p.jathagamData?.fatherName || family?.fatherName || p.fatherName || null;
        const fatherOccupation = isFatherLate ? null : (p.jathagamData?.fatherOccupation || family?.fatherStatus || p.fatherOccupation || null);
        const fatherMobile = p.jathagamData?.fatherMobile || family?.fatherMobile || p.fatherMobile || null;

        const motherName = p.jathagamData?.motherName || family?.motherName || p.motherName || null;
        const motherOccupation = isMotherLate ? null : (p.jathagamData?.motherOccupation || family?.motherStatus || p.motherOccupation || null);
        const motherMobile = p.jathagamData?.motherMobile || family?.motherMobile || p.motherMobile || null;

        return {
          ...p,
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

          workNature: p.jathagamData?.workNature || family?.workNature || p.workNature || null,
          workSector: p.jathagamData?.workSector || null,
          businessType: p.jathagamData?.businessType || null,
          workMode: p.jathagamData?.workMode || null,
          businessDetails: p.jathagamData?.businessDetails || null,
          designation: p.jathagamData?.designation || family?.designation || p.designation || null,
          companyName: p.jathagamData?.companyName || family?.organisation || p.companyName || null,
          monthlyIncome: p.jathagamData?.monthlyIncome || p.monthlyIncome || family?.salary || null,
          annualIncome: null,
          workCity: p.jathagamData?.workCity || family?.workingAddress || p.workCity || null,
          workMapLink: p.jathagamData?.workMapLink || family?.googleLocation || p.workMapLink || null,

          houseType: p.jathagamData?.houseType || family?.houseType || p.houseType || null,
          houseSqft: p.jathagamData?.houseSqft || family?.houseSqFt || p.houseSqft || null,
          rentalIncome: p.jathagamData?.rentalIncomeMonthly || family?.rentalIncome || p.rentalIncome || null,
          thottam: p.jathagamData?.agriculturalLandAcres || family?.thottam || p.thottam || null,
          vacantLand: p.jathagamData?.vacantLandSqft || family?.vacantLand || p.vacantLand || null,
          totalAssetValue: p.jathagamData?.totalNetAssets || family?.totalAssetValue || p.totalAssetValue || null,
          propertyComments: p.jathagamData?.propertyComments || family?.assetComments || p.propertyComments || null,
          goldPavun: p.jathagamData?.goldPavun || p.goldPavun || null,
          seerCash: p.jathagamData?.seerCash || p.seerCash || null,
          seerVehicle: p.jathagamData?.seerVehicle || p.seerVehicle || null,
          dowryDetails: (family?.dowryDetails && !family.dowryDetails.includes('Gold: 0 Pavun')) ? family.dowryDetails : (p.jathagamData?.dowryDetails || null),

          educationList,
          siblingsList,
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
          expectations: p.__editedExpectations || expectations || p.jathagamData?.expectations || {},
          userContact: {
            mobile: user?.mobile_no || cleanMobile,
            email: user?.email,
          },
        };
      })
    );

    return fullProfiles;
  } catch (err) {
    console.error('getProfilesByMobile error:', err);
    return [];
  }
}

export async function getProfileById(displayIdOrId: string) {
  try {
    let query = supabase.from('Profile').select('*');
    query = query.or(`displayId.ilike.${displayIdOrId},id.eq.${displayIdOrId}`);

    const [{ data: rawProfile, error }, editMap, statusMap] = await Promise.all([
      query.maybeSingle(),
      getProfileEditOverridesMapAsync(),
      getProfileStatusOverridesMapAsync(),
    ]);
    if (error || !rawProfile || isSoftDeletedProfile(rawProfile)) return null;
    const profile = applyEditOverrideToRawProfile(applyStatusOverrideFromMap(rawProfile, statusMap), editMap);

    // Fetch family and expectations
    let family: any = null;
    if (profile.userId) {
      const { data: f } = await supabase.from('Family').select('*').eq('userId', profile.userId).maybeSingle();
      family = f;
    }

    const { data: expectations } = profile.userId
      ? await supabase.from('Expectations').select('*').eq('userId', profile.userId).maybeSingle()
      : { data: null };

    let userMobile: string | null = profile.profileCreatedBy || null;
    if (profile.userId) {
      const { data: uRow } = await supabase.from('User').select('mobile_no').eq('id', profile.userId).maybeSingle();
      if (uRow?.mobile_no) userMobile = uRow.mobile_no;
    }

    const { data: siblings } = family?.id
      ? await supabase.from('Sibling').select('*').eq('familyId', family.id)
      : { data: [] };

    const { data: educations } = profile.id
      ? await supabase.from('Education').select('*').eq('profileId', profile.id)
      : { data: [] };

    const dbSiblings = Array.isArray(siblings) && siblings.length > 0
      ? siblings.map((s: any) => ({ name: s.name, relation: s.relation, maritalStatus: s.status }))
      : [];
    const jsonSiblings = Array.isArray(profile.jathagamData?.siblingsList) && profile.jathagamData.siblingsList.length > 0
      ? profile.jathagamData.siblingsList
      : (family?.siteLand ? (() => { try { const parsed = JSON.parse(family.siteLand); return Array.isArray(parsed) ? parsed : []; } catch { return []; } })() : []);
    const siblingsList = Array.isArray(profile.jathagamData?.siblingsList) ? profile.jathagamData.siblingsList : (jsonSiblings.length > 0 ? jsonSiblings : dbSiblings);

    const dbEdu = Array.isArray(educations) && educations.length > 0
      ? educations.map((e: any) => ({ level: e.level, degree: e.degreeName, institution: e.institution }))
      : [];
    const jsonEdu = Array.isArray(profile.jathagamData?.educationList) && profile.jathagamData.educationList.length > 0
      ? profile.jathagamData.educationList
      : [];
    const educationList = jsonEdu.length > 0 ? jsonEdu : (dbEdu.length > 0 ? dbEdu : (profile.education ? [{ level: 'Degree', degree: profile.education, institution: '' }] : []));

    const isFatherLate = String(profile.jathagamData?.fatherLivingStatus || profile.jathagamData?.fatherStatus || family?.fatherLivingStatus || profile.fatherLivingStatus || family?.fatherStatus || profile.fatherStatus).toUpperCase() === 'LATE';
    const isMotherLate = String(profile.jathagamData?.motherLivingStatus || profile.jathagamData?.motherStatus || family?.motherLivingStatus || profile.motherLivingStatus || family?.motherStatus || profile.motherStatus).toUpperCase() === 'LATE';

    const fatherName = profile.jathagamData?.fatherName || family?.fatherName || profile.fatherName || null;
    const fatherOccupation = isFatherLate ? null : (profile.jathagamData?.fatherOccupation || family?.fatherStatus || profile.fatherOccupation || null);
    const fatherMobile = profile.jathagamData?.fatherMobile || family?.fatherMobile || profile.fatherMobile || null;

    const motherName = profile.jathagamData?.motherName || family?.motherName || profile.motherName || null;
    const motherOccupation = isMotherLate ? null : (profile.jathagamData?.motherOccupation || family?.motherStatus || profile.motherOccupation || null);
    const motherMobile = profile.jathagamData?.motherMobile || family?.motherMobile || profile.motherMobile || null;

    const rawChildrenAge = typeof profile.childrenAge === 'string' ? profile.childrenAge : '';
    const parsedChildrenDep = profile.jathagamData?.childrenDependency
      || (rawChildrenAge.includes('Not Dependent') ? 'NOT_DEPENDENT' : 'DEPENDENT');
    const parsedChildrenDetails = profile.jathagamData?.childrenDetails
      || rawChildrenAge.replace(/\s*\((?:Not\s+)?Dependent\)\s*$/i, '').trim()
      || null;

    return {
      ...profile,
      whatsappNumber: profile.whatsappNumber || userMobile || profile.profileCreatedBy || null,
      profileFor: profile.jathagamData?.profileFor || profile.profileFor || 'SELF',
      customKoottam: profile.jathagamData?.customKoottam || profile.customKoottam || null,
      motherTongue: profile.jathagamData?.motherTongue || profile.motherTongue || null,
      marriageYear: profile.jathagamData?.marriageYear || profile.marriageYear || null,
      divorceYear: profile.jathagamData?.divorceYear || profile.divorceYear || null,
      haveChildren: Boolean(profile.haveChildren ?? profile.jathagamData?.haveChildren),
      childrenCount: Number(profile.numberOfChildren ?? profile.jathagamData?.childrenCount) || 0,
      childrenDependency: parsedChildrenDep,
      childrenDetails: parsedChildrenDetails,
      dasaPlanet: profile.jathagamData?.dasaPlanet || profile.dasaPlanet || 'Sun',
      dasaYears: Number(profile.jathagamData?.dasaYears ?? profile.dasaYears) || 0,
      dasaMonths: Number(profile.jathagamData?.dasaMonths ?? profile.dasaMonths) || 0,
      dasaDays: Number(profile.jathagamData?.dasaDays ?? profile.dasaDays) || 0,
      casteVisibility: profile.jathagamData?.casteVisibility || 'MY_CASTE',
      visibleToCastes: Array.isArray(profile.jathagamData?.visibleToCastes) ? profile.jathagamData.visibleToCastes : [],

      fatherName,
      fatherStatus: isFatherLate ? 'LATE' : (family?.fatherStatus || profile.jathagamData?.fatherStatus || profile.fatherStatus || 'ALIVE'),
      fatherLivingStatus: isFatherLate ? 'LATE' : 'ALIVE',
      fatherOccupation,
      fatherMobile,

      motherName,
      motherStatus: isMotherLate ? 'LATE' : (family?.motherStatus || profile.jathagamData?.motherStatus || profile.motherStatus || 'ALIVE'),
      motherLivingStatus: isMotherLate ? 'LATE' : 'ALIVE',
      motherOccupation,
      motherMobile,

      workNature: profile.jathagamData?.workNature || family?.workNature || profile.workNature || null,
      workSector: profile.jathagamData?.workSector || null,
      businessType: profile.jathagamData?.businessType || null,
      workMode: profile.workMode || profile.jathagamData?.workMode || null,
      businessDetails: profile.jathagamData?.businessDetails || null,
      designation: profile.jathagamData?.designation || family?.designation || profile.designation || null,
      companyName: profile.jathagamData?.companyName || family?.organisation || profile.companyName || null,
      monthlyIncome: profile.jathagamData?.monthlyIncome || profile.monthlyIncome || family?.salary || null,
      annualIncome: null,
      workCity: profile.jathagamData?.workCity || family?.workingAddress || profile.workCity || null,
      workMapLink: profile.jathagamData?.workMapLink || family?.googleLocation || profile.workMapLink || null,

      houseType: profile.jathagamData?.houseType || family?.houseType || profile.houseType || null,
      houseSqft: profile.jathagamData?.houseSqft || family?.houseSqFt || profile.houseSqft || null,
      rentalIncome: profile.jathagamData?.rentalIncomeMonthly || family?.rentalIncome || profile.rentalIncome || null,
      thottam: profile.jathagamData?.agriculturalLandAcres || family?.thottam || profile.thottam || null,
      vacantLand: profile.jathagamData?.vacantLandSqft || family?.vacantLand || profile.vacantLand || null,
      totalAssetValue: profile.jathagamData?.totalNetAssets || family?.totalAssetValue || profile.totalAssetValue || null,
      propertyComments: profile.jathagamData?.propertyComments || family?.assetComments || profile.propertyComments || null,
      goldPavun: profile.jathagamData?.goldPavun || profile.goldPavun || null,
      seerCash: profile.jathagamData?.seerCash || profile.seerCash || null,
      seerVehicle: profile.jathagamData?.seerVehicle || profile.seerVehicle || null,
      dowryDetails: (family?.dowryDetails && !family.dowryDetails.includes('Gold: 0 Pavun')) ? family.dowryDetails : (profile.jathagamData?.dowryDetails || null),

      educationList,
      siblingsList,
      family: {
        ...(family || {}),
        fatherName,
        fatherStatus: isFatherLate ? 'LATE' : (family?.fatherStatus || profile.jathagamData?.fatherStatus || profile.fatherStatus || 'ALIVE'),
        fatherLivingStatus: isFatherLate ? 'LATE' : 'ALIVE',
        fatherOccupation,
        fatherMobile,
        motherName,
        motherStatus: isMotherLate ? 'LATE' : (family?.motherStatus || profile.jathagamData?.motherStatus || profile.motherStatus || 'ALIVE'),
        motherLivingStatus: isMotherLate ? 'LATE' : 'ALIVE',
        motherOccupation,
        motherMobile,
        siblings: siblingsList,
      },
      expectations: {
        ...(profile.jathagamData?.expectations || {}),
        ...(expectations || {}),
        ...(profile.__editedExpectations || {}),
      },
    };
  } catch (err) {
    console.error('getProfileById error:', err);
    return null;
  }
}

export async function registerProfileWithPrisma(formData: any) {
  try {
    if (!formData.fullName || typeof formData.fullName !== 'string' || !formData.fullName.trim()) {
      throw new Error('Full Name is required for registration.');
    }

    if (!formData.accountMobile && !formData.whatsappNumber && !formData.mobileNumber) {
      throw new Error('வரன் பதிவு செய்ய மொபைல் எண் மிக முக்கியம் / Mobile number is mandatory to create a profile.');
    }

    const displayId = await getNextRegistrationId();

    const rawAccountMobile = formData.accountMobile || formData.whatsappNumber || formData.mobileNumber || '';
    const cleanMobile = rawAccountMobile.replace(/\D/g, '').slice(-10);

    if (cleanMobile.length < 10) {
      throw new Error('சரியான 10 இலக்க மொபைல் எண் கட்டாயம் / A valid 10-digit mobile number is required to create a profile.');
    }

    const email = formData.email || `${cleanMobile}@nammamatrimony.local`;

    // Map gender enum
    const gender =
      formData.gender === 'FEMALE'
        ? 'FEMALE'
        : formData.gender === 'TRANSGENDER'
          ? 'TRANSGENDER'
          : 'MALE';

    // Map marital status
    let maritalStatus: any = 'NEVER_MARRIED';
    if (formData.maritalStatus?.toLowerCase().includes('divorced')) maritalStatus = 'DIVORCED';
    else if (formData.maritalStatus?.toLowerCase().includes('widow')) maritalStatus = 'WIDOWED';
    else if (formData.maritalStatus?.toLowerCase().includes('awaiting')) maritalStatus = 'AWAITING_DIVORCE';

    // Map physical condition
    let physicalCondition: any = 'AVERAGE';
    if (formData.physicalCondition?.toLowerCase().includes('differently')) physicalCondition = 'AVERAGE';

    // Map family status (preserve exact VVIP/VIP/etc. in jathagamData, map DB column safely to Postgres enum)
    let rawSelectedFamilyStatus: string | null = null;
    const rawFamStatus = (formData.familyStatus || '').toLowerCase();
    if (rawFamStatus.includes('vvip')) rawSelectedFamilyStatus = 'VVIP';
    else if (rawFamStatus.includes('vip') || rawFamStatus.includes('affluent')) rawSelectedFamilyStatus = 'VIP';
    else if (rawFamStatus.includes('upper')) rawSelectedFamilyStatus = 'UPPER_MIDDLE';
    else if (rawFamStatus.includes('lower')) rawSelectedFamilyStatus = 'LOWER_MIDDLE';
    else if (rawFamStatus.includes('middle')) rawSelectedFamilyStatus = 'MIDDLE';

    const dbFamilyStatus: any =
      rawSelectedFamilyStatus === 'LOWER_MIDDLE'
        ? 'LOWER_MIDDLE'
        : rawSelectedFamilyStatus === 'UPPER_MIDDLE' || rawSelectedFamilyStatus === 'VVIP' || rawSelectedFamilyStatus === 'VIP'
          ? 'UPPER_MIDDLE'
          : 'MIDDLE';

    // Map habits (Profile.foodHabits, drinkingHabits, smokingHabits all use Postgres enum "Habit": NONE | OCCASIONAL | REGULAR)
    const habitMap = (val?: string): any => {
      if (!val || val.toLowerCase() === 'no') return 'NONE';
      if (val.toLowerCase().includes('occasion')) return 'OCCASIONAL';
      return 'REGULAR';
    };

    // Parse DOB
    let dob = new Date('1998-01-01');
    if (formData.dob) {
      if (formData.dob.includes('-')) {
        const parts = formData.dob.split('-');
        if (parts[0].length === 4) {
          dob = new Date(formData.dob);
        } else if (parts[2].length === 4) {
          dob = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
        }
      }
    }

    // Work nature enum
    let workNature: any = 'JOB';
    if (formData.workNature?.toLowerCase().includes('business') || formData.workNature?.toLowerCase().includes('self')) {
      workNature = 'BUSINESS';
    } else if (formData.workNature?.toLowerCase().includes('not')) {
      workNature = 'NOT_WORKING';
    }

    // Direct Database Storage via Supabase
    // 1. Check or Insert Primary User Account
    const { data: existingUser } = await supabase
      .from('User')
      .select('id, userid')
      .eq('mobile_no', cleanMobile)
      .maybeSingle();

    let primaryUserId = existingUser?.id;

    const chosenUsername = (formData.username || '').trim() || cleanMobile;

    if (!existingUser) {
      primaryUserId = crypto.randomUUID();
      const { error: userErr } = await supabase.from('User').insert([{
        id: primaryUserId,
        mobile_no: cleanMobile,
        email,
        password: formData.password || null,
        whatsappProfileDeliveryNumber: formData.whatsappNumber || null,
        userid: chosenUsername,
        role: 'USER',
        status: 'ACTIVE',
        updatedAt: new Date().toISOString(),
      }]);
      if (userErr) {
        console.error('Supabase User insertion error:', userErr);
        throw new Error(userErr.message || 'Failed to create user account');
      }
    } else if (formData.username && formData.username.trim()) {
      const cleanU = formData.username.trim();
      if (!existingUser.userid || existingUser.userid.startsWith('ACC-') || existingUser.userid.toLowerCase().startsWith('nm-')) {
        await supabase.from('User').update({ userid: cleanU, updatedAt: new Date().toISOString() }).eq('id', existingUser.id);
      }
    }

    // 2. Check if we are EDITING an existing candidate registration or CREATING a new one
    let targetCandidateUserId = primaryUserId!;
    let targetProfileId = crypto.randomUUID();
    let profileDisplayId = displayId;
    let isEditing = false;

    if (formData.profileId || formData.editDisplayId || formData.displayId) {
      const searchId = formData.profileId || formData.editDisplayId || formData.displayId;
      const { data: foundProfile } = await supabase
        .from('Profile')
        .select('id, userId, displayId')
        .or(`id.eq.${searchId},displayId.ilike.${searchId}`)
        .maybeSingle();

      if (foundProfile) {
        isEditing = true;
        targetProfileId = foundProfile.id;
        targetCandidateUserId = foundProfile.userId;
        profileDisplayId = foundProfile.displayId;
      }
    }

    if (!isEditing) {
      // For a NEW candidate registration (supports N varans per Pathivalar account):
      // Check if primaryUserId already has a row in Profile (to avoid Profile_userId_key violation)
      const { data: profileWithSameUserId } = await supabase
        .from('Profile')
        .select('id')
        .eq('userId', primaryUserId)
        .maybeSingle();

      if (profileWithSameUserId) {
        // Primary user already has candidate #1.
        // For candidate #2, #3, ..., #N: create a guaranteed-unique candidate sub-user record in User table
        const candidateSubUserId = crypto.randomUUID();
        const uniqueSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const { error: subUserErr } = await supabase.from('User').insert([{
          id: candidateSubUserId,
          mobile_no: null,
          email: `${cleanMobile}+${displayId.replace(/[^a-zA-Z0-9]/g, '')}+${uniqueSuffix}@nammamatrimony.local`,
          password: null,
          whatsappProfileDeliveryNumber: formData.whatsappNumber || cleanMobile,
          userid: `${displayId}-${uniqueSuffix}`,
          role: 'USER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }]);

        if (subUserErr) {
          console.error('Candidate sub-user creation error:', subUserErr);
          throw new Error(subUserErr.message || 'Failed to create candidate sub-user record');
        }
        targetCandidateUserId = candidateSubUserId;
      }
    }

    const profileData: any = {
      userId: targetCandidateUserId,
      name: formData.fullName.trim(),
      gender,
      livingCountry: formData.country || 'India',
      state: formData.state || 'Tamil Nadu',
      city: formData.city || 'Coimbatore',
      religion: formData.religion || 'Hindu',
      caste: formData.caste || 'Tamil',
      subCaste: formData.subCaste || null,
      koottam: formData.kootam || formData.koottam || null,
      dob: dob.toISOString(),
      tob: formData.birthTime || formData.timeOfBirth || null,
      lob: formData.birthPlace || formData.placeOfBirth || null,
      height: parseFloat(formData.heightCm || formData.height) || 165,
      weight: parseFloat(formData.weightKg || formData.weight) || 60,
      physicalCondition,
      skinColour: formData.complexion || 'WHEATISH',
      maritalStatus,
      familyStatus: dbFamilyStatus,
      foodHabits: habitMap(formData.foodHabit),
      drinkingHabits: habitMap(formData.drinkingHabit),
      smokingHabits: habitMap(formData.smokingHabit),
      rasi: formData.rasi || null,
      nakshatra: formData.nakshatram || null,
      poruthaNakshatram: Array.isArray(formData.poruthaNakshatram) ? formData.poruthaNakshatram : (Array.isArray(formData.poruthamNakshatras) ? formData.poruthamNakshatras : []),
      dosham: Array.isArray(formData.doshams) ? formData.doshams.join(', ') : (Array.isArray(formData.dosham) ? formData.dosham.join(', ') : formData.dosham || null),
      displayId: profileDisplayId,
      profileCreatedBy: cleanMobile,
      status: 'PENDING',
      isLive: false,
      houseAddress: formData.address || null,
      houseLocation: formData.locationLandmark || formData.landmark || null,
      hideMobileNo: Boolean(formData.hideMobile ?? true),
      hideHouseAddress: Boolean(formData.hideAddress ?? true),
      hidePhoto: Boolean(formData.hidePhoto ?? false),
      photoUrl: formData.photoUrl || formData.profilePhotoUrl || null,
      jathakamUrl: formData.horoscopeUrl || formData.horoscopeFileUrl || null,
      jathagamData: {
        ...(formData.jathagamData || {}),
        profileFor: formData.profileFor || 'SELF',
        familyStatus: rawSelectedFamilyStatus,
        skinColour: formData.complexion || null,
        customKoottam: formData.customKoottam || null,
        marriageYear: formData.marriageYear || null,
        divorceYear: formData.divorceYear || null,
        haveChildren: Boolean(formData.haveChildren === true || formData.haveChildren === 'Yes'),
        childrenCount: parseInt(formData.childrenCount) || 0,
        childrenDependency: formData.childrenDependency || 'DEPENDENT',
        childrenDetails: formData.childrenDetails || null,
        dasaPlanet: formData.dasaPlanet || 'Sun',
        dasaYears: Number(formData.dasaYears) || 0,
        dasaMonths: Number(formData.dasaMonths) || 0,
        dasaDays: Number(formData.dasaDays) || 0,
        casteVisibility: formData.casteVisibility || 'MY_CASTE',
        visibleToCastes: Array.isArray(formData.visibleToCastes) ? formData.visibleToCastes : [],
        fatherName: formData.fatherName || null,
        fatherStatus: formData.fatherStatus || 'ALIVE',
        fatherLivingStatus: String(formData.fatherStatus).toUpperCase() === 'LATE' ? 'LATE' : 'ALIVE',
        fatherOccupation: String(formData.fatherStatus).toUpperCase() === 'LATE' ? null : (formData.fatherOccupation || null),
        fatherMobile: String(formData.fatherStatus).toUpperCase() === 'LATE' ? null : (formData.fatherMobile || null),
        motherName: formData.motherName || null,
        motherStatus: formData.motherStatus || 'ALIVE',
        motherLivingStatus: String(formData.motherStatus).toUpperCase() === 'LATE' ? 'LATE' : 'ALIVE',
        motherOccupation: String(formData.motherStatus).toUpperCase() === 'LATE' ? null : (formData.motherOccupation || null),
        motherMobile: String(formData.motherStatus).toUpperCase() === 'LATE' ? null : (formData.motherMobile || null),
        siblingsList: Array.isArray(formData.siblingsList) ? formData.siblingsList : [],
        educationList: Array.isArray(formData.educationList) ? formData.educationList : [],
        workNature,
        workSector: formData.workSector || null,
        businessType: formData.businessType || null,
        workMode: formData.workMode || null,
        businessDetails: formData.businessDetails || null,
        monthlyIncome: formData.monthlyIncome || null,
        annualIncome: formData.annualIncome || null,
        companyName: formData.companyName || null,
        designation: formData.designation || null,
        workCity: formData.workCity || formData.workLocation || null,
        workMapLink: formData.workMapLink || formData.workMapUrl || null,
        motherTongue: formData.motherTongue || null,
        foodHabit: formData.foodHabit || null,
        smokingHabit: formData.smokingHabit || null,
        drinkingHabit: formData.drinkingHabit || null,
        nativePlace: formData.nativePlace || formData.city || null,
        houseType: formData.houseType || null,
        houseSqft: formData.houseSqft || null,
        rentalIncomeMonthly: formData.rentalIncomeMonthly || formData.rentalIncome || null,
        agriculturalLandAcres: formData.agriculturalLandAcres || formData.landAcres || null,
        vacantLandSqft: formData.vacantLandSqft || formData.commercialSqft || null,
        totalNetAssets: formData.totalNetAssets || formData.netAssets || null,
        propertyComments: formData.propertyComments || formData.assetComments || null,
        goldPavun: formData.goldPavun || formData.seerGoldPavun || null,
        seerCash: formData.seerCash || null,
        seerVehicle: formData.seerVehicle || null,
        expectations: {
          expectedAgeGap: formData.expectedAgeGap ? Number(formData.expectedAgeGap) : null,
          expectedMinHeightCm: formData.expectedMinHeightCm ? Number(formData.expectedMinHeightCm) : null,
          expectedMaxHeightCm: formData.expectedMaxHeightCm ? Number(formData.expectedMaxHeightCm) : null,
          complexionPreference: formData.complexionPreference || null,
          careerTypePreference: formData.careerTypePreference || null,
          preferredSectors: Array.isArray(formData.preferredSectors) ? formData.preferredSectors : [],
          expectedMinMonthlyIncome: formData.expectedMinMonthlyIncome || null,
          expectsRentalIncome: Boolean(formData.expectsRentalIncome),
          expectsThottamLand: Boolean(formData.expectsThottamLand),
          expectsVacantLand: Boolean(formData.expectsVacantLand),
          openToRemarriage: Boolean(formData.openToRemarriage),
          excludeSelfKulam: formData.excludeSelfKulam !== undefined ? Boolean(formData.excludeSelfKulam) : true,
          preferredKulams: Array.isArray(formData.preferredKulams) ? formData.preferredKulams : [],
          distanceRadiusKm: formData.distanceRadiusKm ? Number(formData.distanceRadiusKm) : null,
          preferredCity1: formData.preferredCity1 || null,
          preferredCity2: formData.preferredCity2 || null,
          preferredCity3: formData.preferredCity3 || null,
          preferredLocations: [formData.preferredCity1, formData.preferredCity2, formData.preferredCity3].filter(Boolean),
          livingAreaType: formData.livingAreaType || null,
          referredBy: formData.referredBy || null,
          comments: formData.partnerExpectationsNotes || formData.comments || null,
        },
      },
      idProofUrl: formData.idProofUrl || null,
      casteCertificateUrl: formData.casteCertificateUrl || null,
      haveChildren: Boolean(formData.haveChildren === true || formData.haveChildren === 'Yes'),
      numberOfChildren: parseInt(formData.childrenCount) || 0,
      childrenAge: formData.childrenDetails
        ? `${formData.childrenDetails}${formData.childrenDependency ? ` (${formData.childrenDependency === 'NOT_DEPENDENT' ? 'Not Dependent' : 'Dependent'})` : ''}`
        : (formData.haveChildren && formData.childrenDependency ? (formData.childrenDependency === 'NOT_DEPENDENT' ? 'Not Dependent' : 'Dependent') : null),
    };

    let actualProfileId = targetProfileId;

    if (isEditing) {
      const { error: pUpErr } = await supabase
        .from('Profile')
        .update(profileData)
        .eq('id', targetProfileId);
      if (pUpErr) {
        console.warn('Supabase profile update warning (RLS fallback):', pUpErr.message);
      }
      // Reset status to PENDING so an edited/resubmitted profile re-enters Admin review
      await setProfileStatusOverrideAsync(actualProfileId, profileDisplayId, {
        status: 'PENDING',
        isLive: false,
        approvedAt: null,
        approvedBy: null,
        rejectedReason: null,
        updatedAt: new Date().toISOString(),
      });
    } else {
      const { data: newP, error: pInErr } = await supabase
        .from('Profile')
        .insert([{ id: targetProfileId, ...profileData }])
        .select('id, displayId')
        .single();
      if (pInErr) {
        console.error('Supabase profile insertion error:', pInErr);
        throw new Error(pInErr.message || 'Failed to save profile');
      }
      actualProfileId = newP?.id || targetProfileId;
    }

    // 3. Family Data
    const seerParts: string[] = [];
    if (formData.goldPavun && formData.goldPavun !== '0') seerParts.push(`தங்கம்: ${formData.goldPavun} பவுன்`);
    if (formData.seerCash && formData.seerCash !== '0') seerParts.push(`ரொக்கம்: ${formData.seerCash}`);
    if (formData.seerVehicle && formData.seerVehicle.toLowerCase() !== 'none') seerParts.push(`வாகனம்: ${formData.seerVehicle}`);
    const resolvedDowryDetails = seerParts.length > 0 ? seerParts.join(', ') : null;

    const familyPayload = {
      userId: targetCandidateUserId,
      fatherName: formData.fatherName || null,
      fatherLivingStatus: String(formData.fatherStatus).toUpperCase() === 'LATE' ? 'LATE' : 'ALIVE',
      fatherStatus: String(formData.fatherStatus).toUpperCase() === 'LATE' ? null : (formData.fatherOccupation || null),
      fatherMobile: String(formData.fatherStatus).toUpperCase() === 'LATE' ? null : (formData.fatherMobile || null),
      motherName: formData.motherName || null,
      motherLivingStatus: String(formData.motherStatus).toUpperCase() === 'LATE' ? 'LATE' : 'ALIVE',
      motherStatus: String(formData.motherStatus).toUpperCase() === 'LATE' ? null : (formData.motherOccupation || null),
      motherMobile: String(formData.motherStatus).toUpperCase() === 'LATE' ? null : (formData.motherMobile || null),
      workNature,
      salary: formData.monthlyIncome || formData.annualIncome || null,
      organisation: formData.companyName || null,
      designation: formData.designation || null,
      workingAddress: formData.workCity || formData.workLocation || null,
      googleLocation: formData.workMapLink || formData.workMapUrl || null,
      rentalIncome: formData.rentalIncomeMonthly || formData.rentalIncome || null,
      houseType: formData.houseType || null,
      houseSqFt: formData.houseSqft || null,
      siteLand: JSON.stringify(formData.siblingsList || []),
      thottam: formData.agriculturalLandAcres || formData.landAcres || null,
      vacantLand: formData.vacantLandSqft || formData.commercialSqft || null,
      totalAssetValue: formData.totalNetAssets || formData.netAssets || null,
      assetComments: formData.propertyComments || formData.assetComments || null,
      dowryDetails: resolvedDowryDetails,
    };

    const { data: existingFamily } = await supabase
      .from('Family')
      .select('id')
      .eq('userId', targetCandidateUserId)
      .maybeSingle();

    let targetFamilyId = existingFamily?.id;
    if (existingFamily) {
      await supabase.from('Family').update(familyPayload).eq('id', existingFamily.id);
    } else {
      targetFamilyId = crypto.randomUUID();
      await supabase.from('Family').insert([{ id: targetFamilyId, ...familyPayload }]);
    }

    // Save Siblings (with graceful fallback against RLS)
    if (targetFamilyId && Array.isArray(formData.siblingsList)) {
      try {
        await supabase.from('Sibling').delete().eq('familyId', targetFamilyId);
        const validSiblings = formData.siblingsList.filter((s: any) => s && s.name && s.name.trim());
        if (validSiblings.length > 0) {
          const siblingInserts = validSiblings.map((s: any) => ({
            id: crypto.randomUUID(),
            familyId: targetFamilyId,
            name: s.name.trim(),
            relation: s.relation || 'Sibling',
            status: s.maritalStatus || s.status || 'UNMARRIED',
          }));
          await supabase.from('Sibling').insert(siblingInserts);
        }
      } catch (sibErr) {
        console.warn('Supabase Sibling insert fallback:', sibErr);
      }
    }

    // Save Education (with graceful fallback against RLS)
    if (actualProfileId && Array.isArray(formData.educationList)) {
      try {
        await supabase.from('Education').delete().eq('profileId', actualProfileId);
        const validEdu = formData.educationList.filter((e: any) => e && (e.degree?.trim() || e.degreeName?.trim()));
        if (validEdu.length > 0) {
          const eduInserts = validEdu.map((e: any) => ({
            id: crypto.randomUUID(),
            profileId: actualProfileId,
            level: e.level || 'Degree',
            degreeName: (e.degree || e.degreeName).trim(),
            institution: e.institution?.trim() || '',
          }));
          await supabase.from('Education').insert(eduInserts);
        }
      } catch (eduErr) {
        console.warn('Supabase Education insert fallback:', eduErr);
      }
    }

    // 4. Expectations Data
    const expectationsPayload = {
      userId: targetCandidateUserId,
      expectedHeight: parseFloat(formData.expectedMinHeightCm || formData.partnerHeightMin) || null,
      colourPreference: formData.complexionPreference || formData.partnerComplexion || null,
      maxAgeLimit: parseInt(formData.expectedAgeGap || formData.partnerMaxAgeGap) || null,
      preferredSectors: Array.isArray(formData.preferredSectors) ? formData.preferredSectors : (Array.isArray(formData.partnerSectors) ? formData.partnerSectors : []),
      preferredLocations: [formData.preferredCity1, formData.preferredCity2, formData.preferredCity3].filter(Boolean),
      expectedIncome: formData.expectedMinMonthlyIncome || formData.partnerMinIncome || null,
      expectsRentalIncome: Boolean(formData.expectsRentalIncome),
      expectsThottam: Boolean(formData.expectsThottamLand),
      expectsVacantLand: Boolean(formData.expectsVacantLand),
      acceptsDivorced: Boolean(formData.openToRemarriage),
      preferredDistanceRadius: parseFloat(formData.distanceRadiusKm) || 100,
      preferredResidentArea: formData.livingAreaType || null,
      referredBy: formData.referredBy || null,
      comments: formData.partnerExpectationsNotes || formData.openExpectations || null,
    };

    const { data: existingExp } = await supabase
      .from('Expectations')
      .select('id')
      .eq('userId', targetCandidateUserId)
      .maybeSingle();

    if (existingExp) {
      await supabase.from('Expectations').update(expectationsPayload).eq('id', existingExp.id);
    } else {
      await supabase.from('Expectations').insert([{ id: crypto.randomUUID(), ...expectationsPayload }]);
    }

    // Persist edited profile snapshot in Supabase system store so RLS on UPDATE never loses edits
    if (isEditing) {
      await saveProfileEditOverrideAsync(actualProfileId, profileDisplayId, profileData, {
        expectations: expectationsPayload,
      });
    }

    return {
      success: true,
      method: 'SUPABASE_CLIENT',
      registrationId: profileDisplayId,
      userId: targetCandidateUserId,
      profileId: actualProfileId,
    };
  } catch (err: any) {
    console.error('Error in registerProfileWithPrisma:', err);
    return {
      success: false,
      error: err.message,
    };
  }
}

export async function deleteProfile(profileIdOrDisplayId: string) {
  try {
    if (!profileIdOrDisplayId || typeof profileIdOrDisplayId !== 'string') {
      throw new Error('Profile identifier is required.');
    }

    const cleanId = profileIdOrDisplayId.trim();

    // 1. Locate the Profile
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanId);
    let query = supabase.from('Profile').select('id, userId, displayId, jathagamData');
    if (cleanId.toLowerCase().startsWith('nm-') || !isUuid) {
      query = query.ilike('displayId', cleanId);
    } else {
      query = query.or(`id.eq.${cleanId},displayId.ilike.${cleanId}`);
    }

    const { data: profile, error } = await query.maybeSingle();
    if (error) {
      console.error('Error finding profile to delete:', error);
      throw error;
    }

    if (!profile) {
      await markProfileDeletedAsync(cleanId, cleanId);
      return { success: true, message: 'Profile not found or already deleted' };
    }

    const { id: profileId, userId, displayId } = profile;

    // 2. Check if another active profile shares this userId
    let hasOtherProfiles = false;
    if (userId) {
      const { data: siblingProfiles } = await supabase
        .from('Profile')
        .select('id, rejectedReason, jathagamData')
        .eq('userId', userId)
        .neq('id', profileId);
      hasOtherProfiles = (siblingProfiles || []).some((sp) => !isSoftDeletedProfile(sp));
    }

    // 3. Delete Education rows linked to profileId
    await supabase.from('Education').delete().eq('profileId', profileId);

    // 4. Delete Family, Sibling, Expectations only if no other profile shares this userId
    if (userId && !hasOtherProfiles) {
      const { data: family } = await supabase.from('Family').select('id').eq('userId', userId).maybeSingle();
      if (family?.id) {
        await supabase.from('Sibling').delete().eq('familyId', family.id);
        await supabase.from('Family').delete().eq('id', family.id);
      } else {
        await supabase.from('Family').delete().eq('userId', userId);
      }

      await supabase.from('Expectations').delete().eq('userId', userId);
    }

    // 5. Try physical DELETE and verify a row was actually removed
    const { data: deletedRows, error: profileDeleteErr } = await supabase
      .from('Profile')
      .delete()
      .eq('id', profileId)
      .select('id');

    const physicallyDeleted = !profileDeleteErr && Array.isArray(deletedRows) && deletedRows.length > 0;

    if (!physicallyDeleted) {
      // Persist deletion in local + Supabase fallback store so RLS cannot resurrect the deleted profile
      await markProfileDeletedAsync(profileId, displayId);

      // Fallback: RLS may block anonymous DELETE; mark permanently deleted via UPDATE as well
      const { error: softDeleteErr } = await supabase
        .from('Profile')
        .update({
          status: 'REJECTED',
          isLive: false,
          rejectedReason: '__DELETED_BY_ADMIN__',
          jathagamData: {
            ...(profile.jathagamData && typeof profile.jathagamData === 'object' ? profile.jathagamData : {}),
            deletedByAdmin: true,
            deletedAt: new Date().toISOString(),
          },
        })
        .eq('id', profileId)
        .select('id');

      if (softDeleteErr) {
        console.warn('Supabase soft-delete blocked by RLS, using local deleted_profiles store:', softDeleteErr.message);
      }
    }

    // 6. Clean up candidate sub-user if unused and no other profiles exist
    if (userId && !hasOtherProfiles) {
      const { data: subUser } = await supabase.from('User').select('id, mobile_no').eq('id', userId).maybeSingle();
      if (subUser && !subUser.mobile_no) {
        await supabase.from('User').delete().eq('id', userId);
      }
    }

    return {
      success: true,
      message: 'Profile deleted successfully',
      deletedId: profileId,
      deletedDisplayId: displayId,
    };
  } catch (err: any) {
    console.error('deleteProfile error:', err);
    return {
      success: false,
      error: err.message || 'Failed to delete profile',
    };
  }
}
