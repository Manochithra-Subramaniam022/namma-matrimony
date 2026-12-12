import { NextRequest, NextResponse } from 'next/server';
import {
  verifyAdminCredentialsAsync,
  createAdminToken,
  verifyAdminRequest,
  getAdminUsername,
  listAdminAccounts,
  upsertAdminPassword,
  createExtraAdminAccount,
  deleteExtraAdminAccount,
} from '@/backend/auth/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const isValid = verifyAdminRequest(req);
    const { searchParams } = new URL(req.url);
    const includeList = searchParams.get('list') === 'true';

    return NextResponse.json({
      success: isValid,
      authenticated: isValid,
      username: isValid ? getAdminUsername() : null,
      ...(isValid && includeList ? { accounts: await listAdminAccounts() } : {}),
    });
  } catch (err: any) {
    console.error('GET /api/admin/auth error:', err);
    return NextResponse.json({ success: false, authenticated: false }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body || {};

    const isValid = await verifyAdminCredentialsAsync(username, password);
    if (!isValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'தவறான நிர்வாக பயனர் பெயர் அல்லது கடவுச்சொல் (Invalid admin username or password)',
        },
        { status: 401 }
      );
    }

    const token = createAdminToken(username || 'admin');

    const res = NextResponse.json({
      success: true,
      message: 'நிர்வாக உள்நுழைவு வெற்றிகரமானது (Admin login successful)',
      token,
      username: username || 'admin',
    });

    // Set HTTP-Only Cookie with 24h validity
    res.cookies.set({
      name: 'namma_admin_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    return res;
  } catch (err: any) {
    console.error('POST /api/admin/auth error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Login failed' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({
    success: true,
    message: 'நிர்வாக கணக்கிலிருந்து வெளியேறப்பட்டது (Logged out)',
  });

  res.cookies.set({
    name: 'namma_admin_token',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return res;
}

export async function PUT(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { action, targetUsername, newUsername, newPassword } = body || {};

    if (action === 'change_password') {
      const target = (targetUsername || getAdminUsername()).trim();
      const result = await upsertAdminPassword(target, newPassword || '');
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        message: 'நிர்வாகக் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது',
        accounts: await listAdminAccounts(),
      });
    }

    if (action === 'create_admin') {
      const result = await createExtraAdminAccount(newUsername || '', newPassword || '');
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        message: 'புதிய நிர்வாக ID வெற்றிகரமாக உருவாக்கப்பட்டது',
        accounts: await listAdminAccounts(),
      });
    }

    if (action === 'delete_admin') {
      const result = await deleteExtraAdminAccount(targetUsername || '');
      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        message: 'நிர்வாக ID நீக்கப்பட்டது',
        accounts: await listAdminAccounts(),
      });
    }

    return NextResponse.json({ success: false, error: 'Unsupported action' }, { status: 400 });
  } catch (err: any) {
    console.error('PUT /api/admin/auth error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal error' }, { status: 500 });
  }
}
