import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import {
  DataRequestItem,
  getAllRequestsAsync,
  getIncomingRequestsAsync,
  getSentRequestsAsync,
  createOrUpdateRequestAsync,
  updateRequestStatusAsync,
  cleanMobileNumber,
} from '@/backend/data/dataRequestsStore';

export const dynamic = 'force-dynamic';

// 1. GET: Fetch incoming requests (for profile owner) or sent requests (for viewer)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mobile = searchParams.get('mobile')?.trim();
    const requesterMobile = searchParams.get('requesterMobile')?.trim();
    const profileId = searchParams.get('profileId')?.trim();

    // Case A: Fetch for a specific profile by ID or Display ID
    if (profileId) {
      const requests = await getIncomingRequestsAsync(undefined, profileId);
      return NextResponse.json({
        success: true,
        requests,
        unreadCount: requests.filter((r) => r.status === 'PENDING').length,
      });
    }

    // Case B: Fetch incoming requests for a user by their registered mobile
    if (mobile) {
      const cleanMob = cleanMobileNumber(mobile);

      // Get all profile IDs and displayIds belonging to this mobile (via User.mobile_no OR Profile.profileCreatedBy)
      const targetIdentifiers = new Set<string>();
      try {
        const { data: userRows } = await supabase
          .from('User')
          .select('id')
          .or(`mobile_no.eq.${cleanMob},mobile_no.ilike.%${cleanMob}%`);

        const userIds = (userRows || []).map((u: any) => u.id).filter(Boolean);

        let profileQuery = supabase
          .from('Profile')
          .select('id, displayId, userId, profileCreatedBy');

        if (userIds.length > 0) {
          const idFilters = userIds.map((uid: string) => `userId.eq.${uid}`).join(',');
          profileQuery = profileQuery.or(`${idFilters},profileCreatedBy.eq.${cleanMob},profileCreatedBy.ilike.%${cleanMob}%`);
        } else {
          profileQuery = profileQuery.or(`profileCreatedBy.eq.${cleanMob},profileCreatedBy.ilike.%${cleanMob}%`);
        }

        const { data: userProfiles } = await profileQuery;
        if (userProfiles && userProfiles.length > 0) {
          userProfiles.forEach((p: any) => {
            if (p.id) targetIdentifiers.add(String(p.id).toLowerCase());
            if (p.displayId) targetIdentifiers.add(String(p.displayId).toLowerCase());
          });
        }
      } catch (err) {
        console.warn('Profile fetch for mobile warning:', err);
      }

      const all = await getAllRequestsAsync();
      const receivedRequests = all.filter((r) => {
        const matchMob = Boolean(cleanMob && cleanMobileNumber(r.targetMobile) === cleanMob);
        const rTargetId = String(r.targetProfileId || '').toLowerCase();
        const rTargetDisp = String(r.targetDisplayId || '').toLowerCase();
        const matchDisplay =
          (rTargetId && targetIdentifiers.has(rTargetId)) ||
          (rTargetDisp && targetIdentifiers.has(rTargetDisp));
        return matchMob || matchDisplay;
      }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return NextResponse.json({
        success: true,
        receivedRequests,
        unreadCount: receivedRequests.filter((r) => r.status === 'PENDING').length,
      });
    }

    // Case C: Fetch sent requests for a viewer by requesterMobile
    if (requesterMobile) {
      const rawSent = await getSentRequestsAsync(requesterMobile);
      const sentRequests = await Promise.all(
        rawSent.map(async (r) => {
          if (r.status !== 'ACCEPTED') return r;
          const reqType = String(r.requestType || 'BOTH').toUpperCase();
          const needsPhone = reqType === 'PHONE' || reqType === 'BOTH';
          const needsPhoto = reqType === 'PHOTO' || reqType === 'BOTH';

          let unlockedPhone = needsPhone ? (cleanMobileNumber(r.targetMobile) || '') : '';
          let unlockedPhotoUrl = '';

          try {
            const lookupKey = r.targetProfileId || r.targetDisplayId;
            if (lookupKey) {
              const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(lookupKey));
              let q = supabase.from('Profile').select('id, displayId, userId, profileCreatedBy, photoUrl');
              q = isUuid
                ? q.or(`id.eq.${lookupKey},displayId.ilike.${lookupKey}`)
                : q.ilike('displayId', String(r.targetDisplayId || lookupKey));
              const { data: p } = await q.maybeSingle();

              if (p) {
                if (needsPhone && !unlockedPhone) {
                  let mob = p.profileCreatedBy || '';
                  if (!mob && p.userId) {
                    const { data: u } = await supabase
                      .from('User')
                      .select('mobile_no, whatsappProfileDeliveryNumber')
                      .eq('id', p.userId)
                      .maybeSingle();
                    mob = u?.mobile_no || u?.whatsappProfileDeliveryNumber || '';
                  }
                  unlockedPhone = cleanMobileNumber(mob) || mob;
                }
                if (needsPhoto && p.photoUrl) {
                  unlockedPhotoUrl = p.photoUrl.includes('/storage/v1/object/')
                    ? `/api/storage/document?url=${encodeURIComponent(p.photoUrl)}`
                    : p.photoUrl;
                }
              }
            }
          } catch (err) {
            console.warn('Enrich accepted sent request warning:', err);
          }

          return {
            ...r,
            ...(needsPhone ? { unlockedPhone } : {}),
            ...(needsPhoto ? { unlockedPhotoUrl } : {}),
          };
        })
      );

      return NextResponse.json({
        success: true,
        sentRequests,
      });
    }

    // Default: Return all requests (for admin view)
    const all = await getAllRequestsAsync();
    return NextResponse.json({
      success: true,
      requests: all,
      unreadCount: all.filter((r) => r.status === 'PENDING').length,
    });
  } catch (err: any) {
    console.error('GET /api/requests/data error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// 2. POST: Viewer sends a new data request (req ph no and/or photo)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      targetProfileId,
      targetDisplayId,
      targetName,
      targetMobile,
      requesterMobile,
      requesterName,
      requesterDisplayId,
      requestType = 'BOTH',
      note = '',
    } = body || {};

    if (!targetProfileId || !requesterMobile) {
      return NextResponse.json(
        { success: false, error: 'targetProfileId and requesterMobile are required' },
        { status: 400 }
      );
    }

    // Resolve target profile details if missing or masked
    let resolvedTargetDisplayId = targetDisplayId;
    let resolvedTargetName = targetName;
    const rawCleanTargetMob = cleanMobileNumber(targetMobile);
    let resolvedTargetMobile = rawCleanTargetMob.length >= 10 ? rawCleanTargetMob : '';

    if (!resolvedTargetDisplayId || !resolvedTargetName || !resolvedTargetMobile) {
      try {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(targetProfileId));
        let query = supabase
          .from('Profile')
          .select('id, name, displayId, userId, profileCreatedBy');
        query = isUuid
          ? query.or(`id.eq.${targetProfileId},displayId.ilike.${targetProfileId}`)
          : query.ilike('displayId', String(targetProfileId));

        const { data: p } = await query.maybeSingle();

        if (p) {
          let userMob = p.profileCreatedBy || '';
          if (!userMob && p.userId) {
            const { data: u } = await supabase
              .from('User')
              .select('mobile_no, whatsappProfileDeliveryNumber')
              .eq('id', p.userId)
              .maybeSingle();
            userMob = u?.mobile_no || u?.whatsappProfileDeliveryNumber || '';
          }
          resolvedTargetDisplayId = resolvedTargetDisplayId || p.displayId;
          resolvedTargetName = resolvedTargetName || p.name;
          const cleanLookupMob = cleanMobileNumber(userMob);
          if (cleanLookupMob.length >= 10) {
            resolvedTargetMobile = cleanLookupMob;
          }
        }
      } catch (e) {
        console.warn('Profile lookup warning in request POST:', e);
      }
    }

    const savedRequest = await createOrUpdateRequestAsync({
      targetProfileId,
      targetDisplayId: resolvedTargetDisplayId,
      targetName: resolvedTargetName,
      targetMobile: resolvedTargetMobile,
      requesterMobile,
      requesterName,
      requesterDisplayId,
      requestType: requestType as any,
      note,
    });

    return NextResponse.json({
      success: true,
      message: 'தகவல் அனுமதி கோரிக்கை வெற்றிகரமாக அனுப்பப்பட்டது (Data request sent successfully)',
      request: savedRequest,
    });
  } catch (err: any) {
    console.error('POST /api/requests/data error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// 3. PATCH: Profile owner accepts or declines a request
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { requestId, status } = body || {};

    if (!requestId || !['ACCEPTED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'requestId and valid status (ACCEPTED|REJECTED) are required' },
        { status: 400 }
      );
    }

    const updated = await updateRequestStatusAsync(requestId, status);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Request not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: status === 'ACCEPTED'
        ? 'தகவல் அனுமதி வெற்றிகரமாக வழங்கப்பட்டது (Access granted)'
        : 'தகவல் கோரிக்கை நிராகரிக்கப்பட்டது (Request declined)',
      request: updated,
    });
  } catch (err: any) {
    console.error('PATCH /api/requests/data error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
