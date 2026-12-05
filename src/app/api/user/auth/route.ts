import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getProfilesByMobile } from '@/backend/actions/registration';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action = 'login', identifier, mobile, username, password } = body || {};

    if (action === 'update_username') {
      const rawMobile = mobile || identifier || '';
      const cleanMobile = rawMobile.replace(/\D/g, '').slice(-10);
      const newUsername = (username || '').trim();

      if (!newUsername || newUsername.length < 2) {
        return NextResponse.json({
          success: false,
          error: 'பயனர் பெயர் குறைந்தது 2 எழுத்துக்கள் இருக்க வேண்டும்',
        }, { status: 400 });
      }

      if (cleanMobile) {
        await supabase
          .from('User')
          .update({ userid: newUsername, updatedAt: new Date().toISOString() })
          .eq('mobile_no', cleanMobile);
      }

      return NextResponse.json({
        success: true,
        user: {
          mobile: cleanMobile,
          username: newUsername,
        },
        message: 'பயனர் பெயர் வெற்றிகரமாக மாற்றப்பட்டது',
      });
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

      // Check if mobile or username already exists
      const { data: existingUser } = await supabase
        .from('User')
        .select('id, mobile_no, userid')
        .or(`mobile_no.eq.${cleanMobile},userid.eq.${cleanUsername}`)
        .maybeSingle();

      if (existingUser) {
        if (existingUser.mobile_no === cleanMobile) {
          return NextResponse.json({
            success: false,
            error: 'இந்த மொபைல் எண்ணில் ஏற்கனவே தனிவிவர கணக்கு உள்ளது. தயவுசெய்து உள்நுழையவும்.',
          }, { status: 409 });
        }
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
          error: insertErr.message || 'தனிவிவர கணக்கு உருவாக்குவதில் பிழை',
        }, { status: 500 });
      }

      const profiles = await getProfilesByMobile(cleanMobile);

      return NextResponse.json({
        success: true,
        user: {
          id: newUserId,
          mobile: cleanMobile,
          username: cleanUsername,
        },
        profiles,
        message: 'தனிவிவர கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது',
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

    const { data: user, error: userError } = await query.maybeSingle();

    if (userError) {
      console.warn('User auth lookup error:', userError);
    }

    if (user) {
      // If user has a set password, verify it
      if (user.password && user.password !== cleanPassword) {
        return NextResponse.json({
          success: false,
          error: 'தவறான கடவுச்சொல். தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
        }, { status: 401 });
      }

      // If user had no password set yet, update it with provided password
      if (!user.password && cleanPassword) {
        await supabase
          .from('User')
          .update({ password: cleanPassword, updatedAt: new Date().toISOString() })
          .eq('id', user.id);
      }

      const effectiveMobile = user.mobile_no || cleanDigits;
      const profiles = effectiveMobile ? await getProfilesByMobile(effectiveMobile) : [];
      const candidateName = profiles && profiles.length > 0 ? (profiles[0].name || profiles[0].fullName) : null;
      const resolvedUsername = (user.userid && !user.userid.toLowerCase().startsWith('nm-') && !user.userid.startsWith('ACC-'))
        ? user.userid
        : (candidateName || user.mobile_no || 'பயனர்');

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          mobile: user.mobile_no || '',
          username: resolvedUsername,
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
      error: 'தனிவிவர கணக்கு கிடைக்கவில்லை. தயவுசெய்து புதிய கணக்கு பதிவு செய்யவும்.',
    }, { status: 404 });

  } catch (err: any) {
    console.error('API /api/user/auth error:', err);
    return NextResponse.json({
      success: false,
      error: err.message || 'அகப் பிழை ஏற்பட்டது',
    }, { status: 500 });
  }
}
