import crypto from 'crypto';
import { supabase } from '@/lib/supabase';

/**
 * Inserts a hidden system snapshot row into Supabase `Profile` (with a fresh `User` row
 * to satisfy `Profile_userId_key` and all NOT NULL columns).
 * Marked with `status: 'REJECTED'`, `isLive: false`, `rejectedReason: '__DELETED_BY_ADMIN__'`,
 * and `jathagamData.deletedByAdmin: true` so it is excluded from all normal profile queries.
 */
export async function insertSystemProfileRecord(
  name: string,
  displayId: string,
  jathagamData: Record<string, any>
): Promise<boolean> {
  try {
    const uid = crypto.randomUUID();
    const { error: userErr } = await supabase.from('User').insert([
      {
        id: uid,
        email: `sys-${uid}@nammamatrimony.local`,
        password: null,
        userid: displayId,
        role: 'USER',
        status: 'ACTIVE',
        updatedAt: new Date().toISOString(),
      },
    ]);

    if (userErr) {
      console.warn('insertSystemProfileRecord User insert warning:', userErr.message);
      return false;
    }

    const { error: profErr } = await supabase.from('Profile').insert([
      {
        id: crypto.randomUUID(),
        userId: uid,
        name,
        gender: 'MALE',
        livingCountry: 'India',
        state: 'Tamil Nadu',
        city: 'Coimbatore',
        religion: 'Hindu',
        caste: 'Tamil',
        dob: '2000-01-01T00:00:00',
        height: 165,
        weight: 60,
        physicalCondition: 'AVERAGE',
        skinColour: 'WHEATISH',
        maritalStatus: 'NEVER_MARRIED',
        familyStatus: 'MIDDLE',
        foodHabits: 'REGULAR',
        drinkingHabits: 'NONE',
        smokingHabits: 'NONE',
        hideMobileNo: true,
        hideHouseAddress: true,
        hideHouseLocation: true,
        hidePhoto: true,
        haveChildren: false,
        numberOfChildren: 0,
        status: 'REJECTED',
        isLive: false,
        rejectedReason: '__DELETED_BY_ADMIN__',
        displayId,
        jathagamData: {
          ...jathagamData,
          deletedByAdmin: true,
        },
      },
    ]);

    if (profErr) {
      console.warn('insertSystemProfileRecord Profile insert warning:', profErr.message);
      return false;
    }

    return true;
  } catch (err) {
    console.warn('insertSystemProfileRecord error:', err);
    return false;
  }
}
