import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getProfilesByMobile, deleteProfile } from '@/backend/actions/registration';
import { verifyAdminRequest } from '@/backend/auth/adminAuth';
import { getUserOverrideAsync, saveUserOverrideAsync } from '@/backend/data/userAccountsStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action = 'login', identifier, mobile, username, password, newPassword, caste } = body || {};

    if (action === 'admin_reset_password') {
      if (!verifyAdminRequest(req)) {
        return NextResponse.json({ success: false, error: 'Unauthorized: Admin required' }, { status: 401 });
      }
      const cleanMobile = (mobile || identifier || '').replace(/\D/g, '').slice(-10);
      const cleanUsername = (username || '').trim();
      const pass = (newPassword || password || '').trim();

      if (pass.length < 4) {
        return NextResponse.json({
          success: false,
          error: 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }

      let targetUser: any = null;
      if (cleanMobile) {
        const { data: uByMob } = await supabase
          .from('User')
          .select('id, mobile_no, userid')
          .or(`mobile_no.eq.${cleanMobile},mobile_no.ilike.%${cleanMobile}%`)
          .maybeSingle();
        targetUser = uByMob;
      }
      if (!targetUser && cleanUsername) {
        const { data: uById } = await supabase
          .from('User')
          .select('id, mobile_no, userid')
          .eq('userid', cleanUsername)
          .maybeSingle();
        targetUser = uById;
      }

      if (targetUser) {
        const updateFields: any = { password: pass, updatedAt: new Date().toISOString() };
        await supabase
          .from('User')
          .update(updateFields)
          .eq('id', targetUser.id);
        const effMob = targetUser.mobile_no || cleanMobile;
        if (effMob) await saveUserOverrideAsync({ mobile: effMob, password: pass });
        return NextResponse.json({
          success: true,
          message: 'பயனர் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது',
        });
      }

      if (cleanMobile) {
        const { error: insErr } = await supabase.from('User').insert([{
          id: crypto.randomUUID(),
          mobile_no: cleanMobile,
          userid: cleanUsername || cleanMobile,
          password: pass,
          email: `${cleanMobile}@nammamatrimony.local`,
          whatsappProfileDeliveryNumber: cleanMobile,
          role: 'USER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }]);
        if (insErr) {
          return NextResponse.json({ success: false, error: insErr.message }, { status: 500 });
        }
        return NextResponse.json({
          success: true,
          message: 'பயனர் கடவுச்சொல் வெற்றிகரமாக அமைக்கப்பட்டது',
        });
      }

      return NextResponse.json({ success: false, error: 'பயனர் கணக்கு கிடைக்கவில்லை' }, { status: 404 });
    }

    if (action === 'update_username' || action === 'update_account') {
      const rawMobile = mobile || identifier || '';
      const cleanMobile = rawMobile.replace(/\D/g, '').slice(-10);
      const oldUsername = (body?.oldUsername || '').trim();
      const newUsername = (username || '').trim();
      const optionalPass = (newPassword || password || '').trim();

      if (!newUsername || newUsername.length < 2) {
        return NextResponse.json({
          success: false,
          error: 'பயனர் பெயர் குறைந்தது 2 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }
      if (optionalPass && optionalPass.length < 4) {
        return NextResponse.json({
          success: false,
          error: 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }

      if (!cleanMobile && !oldUsername) {
        return NextResponse.json({
          success: false,
          error: 'கணக்கு அடையாளம் கிடைக்கவில்லை (Missing mobile or user identifier)',
        }, { status: 400 });
      }

      // Locate User row reliably by mobile_no (exact or suffix) or previous userid
      let targetUser: any = null;
      if (cleanMobile) {
        const { data: uByMob } = await supabase
          .from('User')
          .select('id, mobile_no, userid')
          .or(`mobile_no.eq.${cleanMobile},mobile_no.ilike.%${cleanMobile}%`)
          .maybeSingle();
        targetUser = uByMob;
      }
      if (!targetUser && oldUsername) {
        const { data: uById } = await supabase
          .from('User')
          .select('id, mobile_no, userid')
          .eq('userid', oldUsername)
          .maybeSingle();
        targetUser = uById;
      }

      if (targetUser) {
        const updateFields: any = { userid: newUsername, updatedAt: new Date().toISOString() };
        if (optionalPass) updateFields.password = optionalPass;

        const { data: updatedUser, error: updErr } = await supabase
          .from('User')
          .update(updateFields)
          .eq('id', targetUser.id)
          .select('id, mobile_no, userid')
          .maybeSingle();

        if (updErr && (updErr.message?.includes('unique') || updErr.code === '23505')) {
          return NextResponse.json({
            success: false,
            error: 'இந்தப் பயனர் பெயர் ஏற்கனவே பயன்பாட்டில் உள்ளது. வேறு பெயரைத் தேர்ந்தெடுக்கவும்.',
          }, { status: 409 });
        }

        const effMob = updatedUser?.mobile_no || targetUser.mobile_no || cleanMobile;
        // Persist in server store & Profile jathagamData fallback so RLS on User table never loses edits
        if (effMob) {
          await saveUserOverrideAsync({
            mobile: effMob,
            username: newUsername,
            ...(optionalPass ? { password: optionalPass } : {}),
          });
          try {
            const { data: profs } = await supabase
              .from('Profile')
              .select('id, jathagamData')
              .or(`userId.eq.${targetUser.id},profileCreatedBy.eq.${effMob}`);
            if (Array.isArray(profs) && profs.length > 0) {
              await supabase
                .from('Profile')
                .update({
                  jathagamData: {
                    ...(profs[0].jathagamData && typeof profs[0].jathagamData === 'object' ? profs[0].jathagamData : {}),
                    accountUsername: newUsername,
                  },
                })
                .eq('id', profs[0].id);
            }
          } catch { }
        }

        return NextResponse.json({
          success: true,
          user: {
            id: updatedUser?.id || targetUser.id,
            mobile: effMob,
            username: updatedUser?.userid || newUsername,
          },
          message: 'பயனர் பெயர் வெற்றிகரமாக மாற்றப்பட்டது',
        });
      } else if (cleanMobile) {
        // Create User row if user only had Profile records without a User row
        const newId = crypto.randomUUID();
        const { data: insertedUser, error: insErr } = await supabase
          .from('User')
          .insert([{
            id: newId,
            mobile_no: cleanMobile,
            userid: newUsername,
            ...(optionalPass ? { password: optionalPass } : {}),
            email: `${cleanMobile}@nammamatrimony.local`,
            whatsappProfileDeliveryNumber: cleanMobile,
            role: 'USER',
            status: 'ACTIVE',
            updatedAt: new Date().toISOString(),
          }])
          .select('id, mobile_no, userid')
          .maybeSingle();

        if (insErr || !insertedUser) {
          console.error('update_username insert fallback error:', insErr);
          return NextResponse.json({
            success: false,
            error: insErr?.message || 'பயனர் பெயரைச் சேமிக்க முடியவில்லை',
          }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          user: {
            id: insertedUser.id,
            mobile: insertedUser.mobile_no || cleanMobile,
            username: insertedUser.userid || newUsername,
          },
          message: 'பயனர் பெயர் வெற்றிகரமாக மாற்றப்பட்டது',
        });
      }

      return NextResponse.json({
        success: false,
        error: 'பயனர் கணக்கு கிடைக்கவில்லை',
      }, { status: 404 });
    }

    if (action === 'signup') {
      const rawMobile = mobile || identifier || '';
      const cleanMobile = rawMobile.replace(/\D/g, '').slice(-10);

      if (!cleanMobile || cleanMobile.length !== 10 || !/^[6-9]/.test(cleanMobile)) {
        return NextResponse.json({
          success: false,
          error: 'சரியான 10 இலக்க மொபைல் எண் தேவை (6-9 இல் தொடங்க வேண்டும்)',
        }, { status: 400 });
      }

      const cleanUsername = (username || '').trim();
      if (!cleanUsername || cleanUsername.length < 3) {
        return NextResponse.json({
          success: false,
          error: 'பயனர் பெயர் குறைந்தது 3 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }

      const cleanPassword = (password || '').trim();
      if (!cleanPassword || cleanPassword.length < 4) {
        return NextResponse.json({
          success: false,
          error: 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }

      const cleanCaste = (caste || '').trim();
      if (!cleanCaste) {
        return NextResponse.json({
          success: false,
          error: 'சமூகம் / சாதியைத் தேர்ந்தெடுக்கவும்',
        }, { status: 400 });
      }

      // Check separately if mobile or username already exists (avoid .or().maybeSingle() error if two different rows match)
      const [{ data: existingByMobile }, { data: existingByUsername }] = await Promise.all([
        supabase
          .from('User')
          .select('id, mobile_no, userid')
          .or(`mobile_no.eq.${cleanMobile},mobile_no.ilike.%${cleanMobile}%`)
          .limit(1)
          .maybeSingle(),
        supabase
          .from('User')
          .select('id, mobile_no, userid')
          .ilike('userid', cleanUsername)
          .limit(1)
          .maybeSingle(),
      ]);

      const existingOvByMob = await getUserOverrideAsync(cleanMobile, null);
      const existingProfiles = await getProfilesByMobile(cleanMobile);

      const isUsernameConflict = async (uRow: any) => {
        if (!uRow) return false;
        const rowMob = String(uRow.mobile_no || '').replace(/\D/g, '').slice(-10);
        if (rowMob && rowMob === cleanMobile) return false;
        const ov = await getUserOverrideAsync(rowMob || null, uRow.userid);
        if (ov?.deleted) return false;
        return true;
      };

      if (existingByMobile) {
        const existingOv = await getUserOverrideAsync(cleanMobile, existingByMobile.userid);
        if (existingOv?.deleted) {
          if (await isUsernameConflict(existingByUsername)) {
            return NextResponse.json({
              success: false,
              error: 'இந்த பயனர் பெயர் ஏற்கனவே பயன்படுத்தப்பட்டுள்ளது. தயவுசெய்து வேறு பயனர் பெயரைத் தேர்ந்தெடுக்கவும்.',
            }, { status: 409 });
          }
          await saveUserOverrideAsync({
            mobile: cleanMobile,
            username: cleanUsername,
            password: cleanPassword,
            caste: cleanCaste,
            deleted: false,
          });
          return NextResponse.json({
            success: true,
            user: {
              id: existingByMobile.id,
              mobile: cleanMobile,
              username: cleanUsername,
              caste: cleanCaste,
            },
            profiles: [],
            message: 'பதிவாளர் விவர கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது',
          });
        }
        return NextResponse.json({
          success: false,
          error: 'இந்த மொபைல் எண்ணில் ஏற்கனவே பதிவாளர் விவர கணக்கு உள்ளது. 1 மொபைல் எண்ணிற்கு 1 கணக்கு மட்டுமே அனுமதிக்கப்படும். தயவுசெய்து உள்நுழையவும்.',
        }, { status: 409 });
      }

      if ((existingOvByMob && !existingOvByMob.deleted) || existingProfiles.length > 0) {
        return NextResponse.json({
          success: false,
          error: 'இந்த மொபைல் எண்ணில் ஏற்கனவே ஒரு வரன் / பதிவாளர் விவரம் உள்ளது. 1 மொபைல் எண்ணிற்கு 1 கணக்கு மட்டுமே அனுமதிக்கப்படும். தயவுசெய்து உள்நுழையவும்.',
        }, { status: 409 });
      }

      if (await isUsernameConflict(existingByUsername)) {
        return NextResponse.json({
          success: false,
          error: 'இந்த பயனர் பெயர் ஏற்கனவே பயன்படுத்தப்பட்டுள்ளது. தயவுசெய்து வேறு பயனர் பெயரைத் தேர்ந்தெடுக்கவும்.',
        }, { status: 409 });
      }

      const newUserId = crypto.randomUUID();
      const email = `${cleanMobile}@nammamatrimony.local`;

      const { error: insertErr } = await supabase.from('User').insert([{
        id: newUserId,
        mobile_no: cleanMobile,
        userid: cleanUsername,
        password: cleanPassword,
        email,
        whatsappProfileDeliveryNumber: cleanMobile,
        role: 'USER',
        status: 'ACTIVE',
        updatedAt: new Date().toISOString(),
      }]);

      if (insertErr) {
        console.error('User signup insert error:', insertErr);
        return NextResponse.json({
          success: false,
          error: insertErr.message || 'பதிவாளர் விவர கணக்கு உருவாக்குவதில் பிழை',
        }, { status: 500 });
      }

      await saveUserOverrideAsync({
        mobile: cleanMobile,
        username: cleanUsername,
        password: cleanPassword,
        caste: cleanCaste,
        deleted: false,
      });

      const profiles = await getProfilesByMobile(cleanMobile);

      return NextResponse.json({
        success: true,
        user: {
          id: newUserId,
          mobile: cleanMobile,
          username: cleanUsername,
          caste: cleanCaste,
        },
        profiles,
        message: 'பதிவாளர் விவர கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது',
      });
    }

    // Default: LOGIN
    const rawInput = (identifier || mobile || username || '').trim();
    const cleanPassword = (password || '').trim();

    if (!rawInput) {
      return NextResponse.json({
        success: false,
        error: 'மொபைல் எண் அல்லது பயனர் பெயரை உள்ளிடவும்',
      }, { status: 400 });
    }

    if (!cleanPassword) {
      return NextResponse.json({
        success: false,
        error: 'கடவுச்சொல்லை உள்ளிடவும்',
      }, { status: 400 });
    }

    const cleanDigits = rawInput.replace(/\D/g, '').slice(-10);
    const isMobileFormat = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);

    let query = supabase.from('User').select('*');
    if (isMobileFormat) {
      query = query.or(`mobile_no.eq.${cleanDigits},userid.eq.${rawInput}`);
    } else {
      query = query.eq('userid', rawInput);
    }

    let { data: user, error: userError } = await query.maybeSingle();
    if (!user && !isMobileFormat) {
      const ovByUsername = await getUserOverrideAsync(null, rawInput);
      if (ovByUsername?.mobile) {
        const { data: uByOvMob } = await supabase
          .from('User')
          .select('*')
          .or(`mobile_no.eq.${ovByUsername.mobile},mobile_no.ilike.%${ovByUsername.mobile}%`)
          .maybeSingle();
        if (uByOvMob) user = uByOvMob;
      }
    }

    if (userError) {
      console.warn('User auth lookup error:', userError);
    }

    if (user) {
      const effectiveMobile = user.mobile_no || cleanDigits;
      const override = await getUserOverrideAsync(effectiveMobile, user.userid);
      if (override?.deleted) {
        return NextResponse.json({
          success: false,
          error: 'இந்தப் பதிவாளர் விவரக் கணக்கு நீக்கப்பட்டுவிட்டது. புதிய கணக்கு பதிவு செய்யவும்.',
        }, { status: 404 });
      }
      const activePassword = override?.password || user.password;

      // If user has a set password, verify it
      if (activePassword && activePassword !== cleanPassword) {
        return NextResponse.json({
          success: false,
          error: 'தவறான கடவுச்சொல். தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
        }, { status: 401 });
      }

      // If user had no password set yet, update it with provided password
      if (!activePassword && cleanPassword) {
        await supabase
          .from('User')
          .update({ password: cleanPassword, updatedAt: new Date().toISOString() })
          .eq('id', user.id);
      }

      const profiles = effectiveMobile ? await getProfilesByMobile(effectiveMobile) : [];
      const candidateName = profiles && profiles.length > 0 ? (profiles[0].name || profiles[0].fullName) : null;
      const profileAccountUsername = profiles && profiles.length > 0 ? profiles[0]?.jathagamData?.accountUsername : null;
      const baseUsername = (user.userid && !user.userid.toLowerCase().startsWith('nm-') && !user.userid.startsWith('ACC-'))
        ? user.userid
        : null;
      const resolvedUsername = override?.username || profileAccountUsername || baseUsername || candidateName || user.mobile_no || 'பயனர்';

      const resolvedCaste = override?.caste || (profiles && profiles.length > 0 ? profiles[0]?.caste : '') || '';

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          mobile: user.mobile_no || '',
          username: resolvedUsername,
          caste: resolvedCaste,
        },
        profiles,
        message: 'வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்',
      });
    }

    // Fallback: Check if candidate profiles exist with this mobile number
    if (isMobileFormat) {
      const existingProfiles = await getProfilesByMobile(cleanDigits);
      if (existingProfiles && existingProfiles.length > 0) {
        // Auto-create User account so existing registered users can log in seamlessly
        const autoId = crypto.randomUUID();
        const firstCandidateName = existingProfiles[0].name || existingProfiles[0].fullName || cleanDigits;
        await supabase.from('User').insert([{
          id: autoId,
          mobile_no: cleanDigits,
          userid: firstCandidateName,
          password: cleanPassword,
          email: `${cleanDigits}@nammamatrimony.local`,
          role: 'USER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }]);

        return NextResponse.json({
          success: true,
          user: {
            id: autoId,
            mobile: cleanDigits,
            username: firstCandidateName,
          },
          profiles: existingProfiles,
          message: 'வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்',
        });
      }
    }

    return NextResponse.json({
      success: false,
      error: 'பதிவாளர் விவர கணக்கு கிடைக்கவில்லை. தயவுசெய்து புதிய கணக்கு பதிவு செய்யவும்.',
    }, { status: 404 });

  } catch (err: any) {
    console.error('API /api/user/auth error:', err);
    return NextResponse.json({
      success: false,
      error: err.message || 'அகப் பிழை ஏற்பட்டது',
    }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let rawMobile = searchParams.get('mobile') || '';

    if (!rawMobile) {
      try {
        const body = await req.json();
        rawMobile = body?.mobile || '';
      } catch { }
    }

    const cleanMobile = String(rawMobile).replace(/\D/g, '').slice(-10);
    if (cleanMobile.length < 10) {
      return NextResponse.json({
        success: false,
        error: 'சரியான 10-இலக்க மொபைல் எண் தேவை (Valid 10-digit mobile number is required)',
      }, { status: 400 });
    }

    // 1. Delete all candidate profiles created under this Pathivalar Vivaram mobile
    const profiles = await getProfilesByMobile(cleanMobile);
    for (const p of profiles) {
      const pid = p.id || p.displayId;
      if (pid) {
        await deleteProfile(String(pid));
      }
    }

    // 2. Mark Pathivalar Vivaram account as deleted in Supabase system store
    await saveUserOverrideAsync({
      mobile: cleanMobile,
      deleted: true,
    });

    // 3. Attempt to delete User row if RLS permits
    await supabase
      .from('User')
      .delete()
      .or(`mobile_no.eq.${cleanMobile},mobile_no.ilike.%${cleanMobile}%`);

    return NextResponse.json({
      success: true,
      message: 'பதிவாளர் விவரக் கணக்கு மற்றும் அனைத்து வரன் பதிவுகளும் நிரந்தரமாக நீக்கப்பட்டன.',
    });
  } catch (err: any) {
    console.error('DELETE /api/user/auth error:', err);
    return NextResponse.json({
      success: false,
      error: err.message || 'கணக்கை நீக்குவதில் பிழை ஏற்பட்டது',
    }, { status: 500 });
  }
}
