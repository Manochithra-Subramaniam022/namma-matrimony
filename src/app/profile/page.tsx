'use client';

import React, { useState, useEffect } from 'react';
import AkshayamProfileView from '@/frontend/components/profile/AkshayamProfileView';
import { useLanguage } from '@/frontend/context/LanguageContext';
import BrandLogo from '@/frontend/components/BrandLogo';
import { ProfilePageSkeleton } from '@/frontend/components/SkeletonLoaders';
import { BRANDING } from '@/constants/branding';
import { CASTE_OPTIONS } from '@/constants/demographics';
import { activatePathivalarSession, clearActivePathivalarSession } from '@/frontend/utils/pathivalarSession';
import {
  UserPlus,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Heart,
  User,
  Users,
  Printer,
  Share2,
  Edit3,
  Phone,
  Search,
  Sparkles,
  ChevronRight,
  ExternalLink,
  MapPin,
  Briefcase,
  GraduationCap,
  Calendar,
  Lock,
  PlusCircle,
  RotateCcw,
  Trash2,
  CheckCircle,
  Bell,
  LogIn,
  LogOut,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import Link from 'next/link';
import NotificationDrawer from '@/frontend/components/notifications/NotificationDrawer';

export const dynamic = 'force-dynamic';

export default function ProfilePage() {
  const { language, toggleLanguage } = useLanguage();
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [userMobile, setUserMobile] = useState<string>('');
  const [activeViewCandidate, setActiveViewCandidate] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');

  // Phone search / switch state
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showEditAccountModal, setShowEditAccountModal] = useState(false);
  const [editAccountUsername, setEditAccountUsername] = useState('');
  const [editAccountPassword, setEditAccountPassword] = useState('');
  const [editAccountError, setEditAccountError] = useState('');
  const [isSavingAccount, setIsSavingAccount] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [isSearchingPhone, setIsSearchingPhone] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Delete candidate confirmation state
  const [candidateToDelete, setCandidateToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

  // Pathivalar Vivaram Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const active = localStorage.getItem('namma_thanivivaram_active') === 'true';
      const mob = localStorage.getItem('namma_user_mobile');
      return Boolean(active && mob);
    }
    return false;
  });

  const [thanivivaramUser, setThanivivaramUser] = useState<{ username: string; mobile: string } | null>(() => {
    if (typeof window !== 'undefined') {
      const active = localStorage.getItem('namma_thanivivaram_active') === 'true';
      const mob = localStorage.getItem('namma_user_mobile') || '';
      const user = localStorage.getItem('namma_thanivivaram_username') || localStorage.getItem('namma_user_name') || mob;
      if (active && mob) {
        return { username: user, mobile: mob };
      }
    }
    return null;
  });

  const [authMode, setAuthMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const handleDeleteAccount = async () => {
    const mob =
      userMobile ||
      thanivivaramUser?.mobile ||
      (typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') || '' : '');
    if (!mob) return;
    setIsDeletingAccount(true);
    try {
      const res = await fetch(`/api/user/auth?mobile=${encodeURIComponent(mob)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || 'Failed to delete account');
      }
      if (typeof window !== 'undefined') {
        clearActivePathivalarSession({ deletePermanentScopedData: true, mobile: userMobile });
      }
      setShowDeleteAccountModal(false);
      setIsLoggedIn(false);
      setUserMobile('');
      setThanivivaramUser(null);
      setRegistrations([]);
      setDeleteSuccessMsg(
        language === 'TA'
          ? 'உங்கள் பதிவாளர் விவரக் கணக்கு நிரந்தரமாக நீக்கப்பட்டது.'
          : 'Your Pathivalar Vivaram account has been permanently deleted.'
      );
      setTimeout(() => setDeleteSuccessMsg(''), 4000);
    } catch (err: any) {
      alert(
        language === 'TA'
          ? `கணக்கை நீக்குவதில் பிழை: ${err?.message || 'மீண்டும் முயற்சிக்கவும்'}`
          : `Failed to delete account: ${err?.message || 'Please try again'}`
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // Login form state
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup form state
  const [signupMobile, setSignupMobile] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupCaste, setSignupCaste] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');

  const handleAuthLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    const id = authIdentifier.trim();
    if (!id) {
      setAuthError(language === 'TA' ? 'மொபைல் எண் அல்லது பயனர் பெயரை உள்ளிடவும்' : 'Enter mobile number or username');
      return;
    }
    if (!authPassword) {
      setAuthError(language === 'TA' ? 'கடவுச்சொல்லை உள்ளிடவும்' : 'Enter password');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      const res = await fetch('/api/user/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          identifier: id,
          password: authPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || (language === 'TA' ? 'உள்நுழைவு தோல்வியடைந்தது. விவரங்களை சரிபார்க்கவும்.' : 'Login failed. Check your credentials.'));
        return;
      }

      const user = data.user;
      activatePathivalarSession({
        mobile: user.mobile,
        username: user.username,
        caste: user.caste,
        profiles: Array.isArray(data.profiles) ? data.profiles : [],
      });

      setIsLoggedIn(true);
      setUserMobile(user.mobile);
      setThanivivaramUser({ mobile: user.mobile, username: user.username });
      if (Array.isArray(data.profiles)) {
        setRegistrations(data.profiles);
      }
      setAuthPassword('');
      checkUnreadRequests(user.mobile);
    } catch (err: any) {
      setAuthError(err.message || 'Login failed. Try again.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleAuthSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    const cleanMob = signupMobile.replace(/\D/g, '').slice(-10);
    if (cleanMob.length !== 10 || !/^[6-9]/.test(cleanMob)) {
      setAuthError(language === 'TA' ? 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும் (6-9 இல் தொடங்க வேண்டும்)' : 'Enter a valid 10-digit mobile number starting with 6-9');
      return;
    }
    const trimmedUser = signupUsername.trim();
    if (trimmedUser.length < 3) {
      setAuthError(language === 'TA' ? 'பயனர் பெயர் குறைந்தது 3 எழுத்துக்கள் கொண்டிருக்க வேண்டும்' : 'Username must be at least 3 characters');
      return;
    }
    if (!signupCaste.trim()) {
      setAuthError(language === 'TA' ? 'சமூகம் / சாதியைத் தேர்ந்தெடுக்கவும்' : 'Please select your caste');
      return;
    }
    if (signupPassword.length < 4) {
      setAuthError(language === 'TA' ? 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் கொண்டிருக்க வேண்டும்' : 'Password must be at least 4 characters');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setAuthError(language === 'TA' ? 'கடவுச்சொல் பொருந்தவில்லை' : 'Passwords do not match');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      const res = await fetch('/api/user/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'signup',
          mobile: cleanMob,
          username: trimmedUser,
          caste: signupCaste.trim(),
          password: signupPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || (language === 'TA' ? 'பதிவு தோல்வியடைந்தது' : 'Signup failed'));
        return;
      }

      const user = data.user;
      activatePathivalarSession({
        mobile: user.mobile,
        username: user.username,
        caste: user.caste || signupCaste.trim(),
        profiles: [],
      });

      setIsLoggedIn(true);
      setUserMobile(user.mobile);
      setThanivivaramUser({ mobile: user.mobile, username: user.username });
      setRegistrations([]);
      setSignupCaste('');
      setSignupPassword('');
      setSignupConfirmPassword('');
      checkUnreadRequests(user.mobile);
    } catch (err: any) {
      setAuthError(err.message || 'Signup failed. Try again.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLogout = () => {
    clearActivePathivalarSession();
    setIsLoggedIn(false);
    setThanivivaramUser(null);
    setUserMobile('');
    setRegistrations([]);
    setAuthSuccessMsg('');
    setAuthError('');
  };

  // Notifications & Data Request state
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);
  const [unreadRequestsCount, setUnreadRequestsCount] = useState(0);

  const checkUnreadRequests = async (mobile?: string) => {
    const mob = mobile || userMobile;
    if (!mob) return;
    try {
      const res = await fetch(`/api/requests/data?mobile=${encodeURIComponent(mob)}`);
      const data = await res.json();
      if (data.success && typeof data.unreadCount === 'number') {
        setUnreadRequestsCount(data.unreadCount);
      }
    } catch { }
  };

  // Delete candidate handler
  const handleConfirmDelete = async () => {
    if (!candidateToDelete) return;
    setIsDeleting(true);
    const targetId = candidateToDelete.id || candidateToDelete.profileId || candidateToDelete.displayId || candidateToDelete.registrationId;
    const targetDisplayId = candidateToDelete.displayId || candidateToDelete.registrationId || '';

    try {
      if (targetId || targetDisplayId) {
        const res = await fetch(`/api/register?id=${encodeURIComponent(targetId || targetDisplayId)}`, {
          method: 'DELETE',
        });
        const delResult = await res.json().catch(() => ({}));
        if (!res.ok || delResult?.success === false) {
          throw new Error(delResult?.error || 'Failed to delete profile');
        }
      }

      // Update in-memory and localStorage lists (only remove the exact matching profile)
      const updated = registrations.filter((c) => {
        const cId = c.id || c.profileId || c.displayId || c.registrationId || '';
        const cDisp = c.displayId || c.registrationId || '';
        const matchesId = Boolean(targetId && cId && cId === targetId);
        const matchesDisp = Boolean(targetDisplayId && cDisp && cDisp === targetDisplayId);
        return !matchesId && !matchesDisp;
      });

      setRegistrations(updated);
      localStorage.setItem('namma_registrations', JSON.stringify(updated));

      // Clear draft if it was the deleted profile
      const draft = localStorage.getItem('namma_matrimony_draft');
      if (draft) {
        try {
          const parsed = JSON.parse(draft);
          if (parsed.displayId === targetDisplayId || parsed.id === targetId) {
            localStorage.removeItem('namma_matrimony_draft');
          }
        } catch { }
      }

      if (activeViewCandidate && (activeViewCandidate.displayId === targetDisplayId || activeViewCandidate.id === targetId)) {
        setActiveViewCandidate(null);
      }

      setCandidateToDelete(null);
      setDeleteSuccessMsg(
        language === 'TA'
          ? `வரன் பதிவு (${targetDisplayId || ''}) வெற்றிகரமாக நீக்கப்பட்டது.`
          : `Candidate profile (${targetDisplayId || ''}) deleted successfully.`
      );
      setTimeout(() => setDeleteSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error('Delete candidate error:', err);
      alert(language === 'TA' ? 'வரன் பதிவை நீக்குவதில் பிழை ஏற்பட்டது.' : 'Failed to delete profile. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  // 1. Initial Load from LocalStorage and Supabase API
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const isActive = typeof window !== 'undefined' && localStorage.getItem('namma_thanivivaram_active') === 'true';
        const storedMobile =
          (typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') : null) ||
          (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mobile') : null);
        const storedUsername =
          (typeof window !== 'undefined' ? localStorage.getItem('namma_thanivivaram_username') || localStorage.getItem('namma_user_name') : null) ||
          storedMobile ||
          '';

        if (!isActive || !storedMobile) {
          setIsLoggedIn(false);
          setUserMobile('');
          setThanivivaramUser(null);
          setRegistrations([]);
          setIsLoading(false);
          return;
        }

        setIsLoggedIn(true);
        setUserMobile(storedMobile);
        setThanivivaramUser({ mobile: storedMobile, username: storedUsername });
        checkUnreadRequests(storedMobile);

        // Fetch fresh list from Supabase
        try {
          const res = await fetch(`/api/register?mobile=${encodeURIComponent(storedMobile)}`);
          const data = await res.json();
          if (data.success && Array.isArray(data.profiles)) {
            setRegistrations(data.profiles);
            localStorage.setItem('namma_registrations', JSON.stringify(data.profiles));
            setIsLoading(false);
            return;
          }
        } catch (apiErr) {
          console.warn('Failed to fetch profiles from API', apiErr);
        }

        let localList: any[] = [];
        try {
          const listStr = localStorage.getItem('namma_registrations');
          if (listStr) {
            localList = JSON.parse(listStr);
          }
        } catch (e) {
          console.warn('Failed to parse namma_registrations', e);
        }
        setRegistrations(localList);
      } catch (err) {
        console.error('ProfilePage load error:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  // Handle searching by mobile number (to load registrations on new device)
  const handleSearchByMobile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = phoneInput.replace(/\D/g, '').slice(-10);
    if (clean.length < 10) {
      setSearchError(language === 'TA' ? 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்' : 'Please enter a valid 10-digit mobile number');
      return;
    }

    setIsSearchingPhone(true);
    setSearchError('');
    try {
      const res = await fetch(`/api/register?mobile=${clean}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.profiles) && data.profiles.length > 0) {
        setRegistrations(data.profiles);
        setUserMobile(clean);
        localStorage.setItem('namma_user_mobile', clean);
        localStorage.setItem('namma_registrations', JSON.stringify(data.profiles));
        setShowPhoneModal(false);
        setPhoneInput('');
      } else {
        setSearchError(
          language === 'TA'
            ? 'இந்த தொலைபேசி எண்ணில் வரன் பதிவுகள் எதுவும் கிடைக்கவில்லை.'
            : 'No registrations found for this mobile number.'
        );
      }
    } catch (err: any) {
      setSearchError(err.message || 'Failed to fetch profiles');
    } finally {
      setIsSearchingPhone(false);
    }
  };

  // Calculate age helper
  const calculateAge = (dobString?: string) => {
    if (!dobString) return null;
    const bDate = new Date(dobString);
    if (isNaN(bDate.getTime())) return null;
    const diff = Date.now() - bDate.getTime();
    return Math.abs(new Date(diff).getUTCFullYear() - 1970);
  };

  // Format height helper
  const formatHeight = (cm?: number) => {
    if (!cm) return null;
    const totalInches = Math.round(cm / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${cm} cm (${feet}'${inches}")`;
  };

  // Open candidate view with fresh full profile from API
  const handleOpenCandidateView = async (candidate: any) => {
    setActiveViewCandidate(candidate);
    const targetId = candidate.displayId || candidate.id || candidate.registrationId;
    if (targetId) {
      try {
        const res = await fetch(`/api/register?id=${encodeURIComponent(targetId)}`);
        const data = await res.json();
        if (data.success && data.profile) {
          setActiveViewCandidate(data.profile);
        }
      } catch (err) {
        console.warn('Failed to fetch full candidate profile:', err);
      }
    }
  };

  // WhatsApp share for candidate card
  const handleCardWhatsAppShare = (c: any) => {
    const dispId = c.displayId || c.registrationId || c.refId || 'NM-0001';
    const cName = c.fullName || c.name || 'வரன்';
    const cGender = c.gender === 'FEMALE' ? 'மணமகள்' : c.gender === 'TRANSGENDER' ? 'திருநங்கை / திருநம்பி' : 'மணமகன்';
    const cAge = calculateAge(c.dob) || c.age;
    const cHeight = formatHeight(c.heightCm || c.height);

    const text = `*நம்ம மேட்ரிமோனி - ${cGender} சுயவிவரம்*
------------------------------------
*பதிவு எண் (ID):* ${dispId}
*பெயர்:* ${cName}
*வயது & உயரம்:* ${cAge ? `${cAge} வயது` : ''} ${cHeight ? `• ${cHeight}` : ''}
*சமூகம் & குலம்:* ${c.caste || 'தமிழ் சமூகம்'} ${c.koottam || c.kootam ? `(${c.koottam || c.kootam})` : ''}
*ராசி & நட்சத்திரம்:* ${c.rasi || '-'} • ${c.nakshatram || '-'}
*கல்வி & பணி:* ${c.designation || c.workNature || 'பணியில்'} (${c.city || 'Tamil Nadu'})
------------------------------------
100% இலவச மேட்ரிமோனி தளம்: ${typeof window !== 'undefined' ? window.location.origin : ''}`;

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // Delete Confirmation Modal Renderer
  const renderDeleteModal = () => {
    if (!candidateToDelete) return null;
    const targetName = candidateToDelete.fullName || candidateToDelete.name || (language === 'TA' ? 'வரன்' : 'Candidate');
    const targetId = candidateToDelete.displayId || candidateToDelete.registrationId || '';

    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-primary/20 space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>

          <div className="text-center space-y-1.5">
            <h3 className="text-lg font-bold text-gray-900 font-serif">
              {language === 'TA' ? 'வரன் பதிவை நீக்க வேண்டுமா?' : 'Delete Candidate Profile?'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              {language === 'TA'
                ? `நீங்கள் "${targetName}" ${targetId ? `(${targetId})` : ''} அவர்களின் பதிவை நீக்க விரும்புகிறீர்களா? நீக்கிய பிறகு இதை மீட்டெடுக்க முடியாது.`
                : `Are you sure you want to permanently delete "${targetName}" ${targetId ? `(${targetId})` : ''}? This action cannot be undone.`}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setCandidateToDelete(null)}
              className="flex-1 py-2.5 px-4 rounded-full border border-gray-300 text-gray-700 font-bold text-xs sm:text-sm hover:bg-gray-100 transition-all cursor-pointer"
            >
              {language === 'TA' ? 'ரத்து செய்க' : 'Cancel'}
            </button>

            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {isDeleting
                  ? (language === 'TA' ? 'நீக்கப்படுகிறது...' : 'Deleting...')
                  : (language === 'TA' ? 'ஆம், நீக்குக' : 'Yes, Delete')}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  // If user selected a specific candidate to view in Akshayam format
  if (activeViewCandidate) {
    return (
      <div>
        {/* Sticky Top Navigation Bar */}
        <div className="bg-[#580016] text-white px-4 py-2.5 flex items-center justify-between shadow-md sticky top-0 z-50">
          <button
            onClick={() => setActiveViewCandidate(null)}
            type="button"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full transition-all cursor-pointer border border-[#D4AF37]/50"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{language === 'TA' ? 'எனது பதிவாளர் விவரத்திற்குத் திரும்பு' : 'Back to My Profile Dashboard'}</span>
          </button>

          <Link
            href="/register?new=true"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold bg-[#D4AF37] text-gray-900 hover:bg-[#c49f2e] px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{language === 'TA' ? '+ புதிய வரன் பதிவு' : '+ Register Bride/Groom'}</span>
          </Link>
        </div>

        <AkshayamProfileView
          profile={activeViewCandidate}
          language={language}
          onBack={() => setActiveViewCandidate(null)}
          onEdit={() => {
            localStorage.setItem('namma_matrimony_draft', JSON.stringify(activeViewCandidate));
            const editTarget = activeViewCandidate.displayId || activeViewCandidate.registrationId || activeViewCandidate.id || '';
            window.location.href = editTarget ? `/register?edit=${encodeURIComponent(editTarget)}` : '/register';
          }}
          onDelete={() => setCandidateToDelete(activeViewCandidate)}
        />

        {renderDeleteModal()}
      </div>
    );
  }

  // Filtered candidate list
  const filteredList = registrations.filter((c) => {
    if (selectedFilter === 'ALL') return true;
    return c.gender === selectedFilter;
  });

  const groomsCount = registrations.filter((c) => c.gender === 'MALE').length;
  const bridesCount = registrations.filter((c) => c.gender === 'FEMALE').length;

  if (isLoading) {
    return <ProfilePageSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-gray-900 font-sans pb-16">

      {/* 1. TOP HEADER & NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-primary/10 shadow-xs">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.history.length > 1) {
                  window.history.back();
                } else {
                  window.location.href = '/';
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/5 hover:bg-primary/10 border border-primary/20 text-xs font-bold text-primary transition-all cursor-pointer shrink-0"
              title={language === 'TA' ? 'பின்செல்க' : 'Go Back'}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{language === 'TA' ? 'பின்செல்க' : 'Back'}</span>
            </button>

            <Link href="/" className="inline-flex items-center gap-1.5 shrink-0">
              <BrandLogo size="md" />
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Language Switcher */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-primary/5 hover:bg-primary/10 border border-primary/20 text-[11px] sm:text-xs font-bold text-primary transition-all cursor-pointer shrink-0"
              title="Switch Language"
            >
              <span>{language === 'TA' ? 'English' : 'தமிழ்'}</span>
            </button>

            {/* Logged in / Logged out visual badge */}
            {isLoggedIn ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="max-w-[140px] truncate font-black">{thanivivaramUser?.username || 'பயனர்'}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] sm:text-xs font-bold transition-all cursor-pointer shrink-0"
                  title={language === 'TA' ? 'வெளியேறு' : 'Logout'}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{language === 'TA' ? 'வெளியேறு' : 'Logout'}</span>
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-950 text-[11px] sm:text-xs font-bold shrink-0">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
                <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                <span>{language === 'TA' ? 'உள்நுழையவில்லை' : 'Not Logged In'}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT AREA: AUTH GATEWAY OR AUTHENTICATED DASHBOARD */}
      {!isLoggedIn ? (
        /* THANIVIVARAM LOGIN & SIGNUP CARD */
        <div className="max-w-md mx-auto px-4 py-8 sm:py-16 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-primary/20 space-y-5">
            {/* Header */}
            <div className="text-center space-y-1.5">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border-2 border-amber-300 flex items-center justify-center mx-auto text-amber-700 shadow-xs">
                <Lock className="w-7 h-7 text-amber-700" />
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-black text-primary">
                {language === 'TA' ? 'பதிவாளர் விவரத்தில் உள்நுழையவும்' : 'Log In to Pathivalar Vivaram'}
              </h2>
              <p className="text-xs text-gray-600 leading-relaxed max-w-sm mx-auto">
                {language === 'TA'
                  ? 'உங்கள் வரன்களைப் பார்வையிட, நிர்வகிக்க மற்றும் புதிய வரன் பதிவு செய்ய உங்கள் பதிவாளர் விவரத்தில் உள்நுழையவும் அல்லது புதிய கணக்கு தொடங்கவும்.'
                  : 'Log in or sign up to your Pathivalar Vivaram account to manage profiles, register candidates, and view data requests.'}
              </p>
            </div>

            {/* Status Alert Banner: Explicit Not Logged In Indicator */}
            <div className="bg-amber-50 border-2 border-amber-300/90 rounded-2xl p-3.5 text-xs text-amber-950 flex items-start gap-2.5 shadow-2xs">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-extrabold text-amber-950 text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span>{language === 'TA' ? 'நீங்கள் தற்போது உள்நுழையவில்லை (Not Logged In)' : 'Currently Not Logged In'}</span>
                </div>
                <div className="text-[11px] text-amber-800 font-medium leading-relaxed">
                  {language === 'TA'
                    ? 'பதிவாளர் விவரத்தில் உள்நுழைந்த பிறகு மட்டுமே வரன்களை நிர்வகிக்கவும், புதிய வரன் பதிவு செய்யவும் முடியும்.'
                    : 'Log in or sign up below to unlock and manage your candidate varan profiles.'}
                </div>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="flex rounded-xl bg-primary/5 p-1 border border-primary/15">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('LOGIN');
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${authMode === 'LOGIN' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                {language === 'TA' ? 'உள்நுழைவு (Log In)' : 'Log In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('SIGNUP');
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${authMode === 'SIGNUP' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                {language === 'TA' ? 'புதிய பதிவு (Sign Up)' : 'Sign Up'}
              </button>
            </div>

            {/* Alerts */}
            {authError && (
              <div className="bg-rose-50 border border-rose-300 text-rose-800 p-3 rounded-xl text-xs font-bold flex items-start gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}
            {authSuccessMsg && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs font-bold flex items-start gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{authSuccessMsg}</span>
              </div>
            )}

            {/* Form */}
            {authMode === 'LOGIN' ? (
              <form onSubmit={handleAuthLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                    {language === 'TA' ? 'முதன்மை மொபைல் எண் அல்லது பயனர் பெயர்' : 'Mobile Number or Username'}
                  </label>
                  <input
                    type="text"
                    value={authIdentifier}
                    onChange={(e) => setAuthIdentifier(e.target.value)}
                    placeholder={language === 'TA' ? '9876543210 அல்லது ramesh' : '9876543210 or username'}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                    {language === 'TA' ? 'கடவுச்சொல்' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 px-3.5 pr-10 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary-light text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmittingAuth ? (language === 'TA' ? 'உள்நுழைகிறது...' : 'Logging in...') : (language === 'TA' ? 'பதிவாளர் விவரத்தில் உள்நுழைக' : 'Log In to Pathivalar Vivaram')}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuthSignup} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                    {language === 'TA' ? 'முதன்மை மொபைல் எண் (10 இலக்கங்கள்)' : 'Primary Mobile (10 digits)'}
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-100 text-gray-800 font-bold text-xs sm:text-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={signupMobile}
                      onChange={(e) => setSignupMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="w-full h-11 px-3.5 rounded-r-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-mono font-bold text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                    {language === 'TA' ? 'பயனர் பெயர் (Username)' : 'Username'}
                  </label>
                  <input
                    type="text"
                    value={signupUsername}
                    onChange={(e) => setSignupUsername(e.target.value)}
                    placeholder={language === 'TA' ? 'எ.கா: ramesh_kumar (குறைந்தது 3 எழுத்துக்கள்)' : 'e.g. ramesh_kumar (min 3 chars)'}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                    {language === 'TA' ? 'சமூகம் / சாதி (Caste)' : 'Caste'} *
                  </label>
                  <select
                    value={signupCaste}
                    onChange={(e) => setSignupCaste(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                    required
                  >
                    <option value="">{language === 'TA' ? 'சாதியைத் தேர்ந்தெடுக்கவும்...' : 'Select Caste...'}</option>
                    {CASTE_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {language === 'TA' ? c.labelTa : c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                      {language === 'TA' ? 'கடவுச்சொல்' : 'Password'}
                    </label>
                    <div className="relative">
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-11 px-3 pr-9 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-2.5 top-3 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-800 uppercase mb-1">
                      {language === 'TA' ? 'உறுதி செய்க' : 'Confirm'}
                    </label>
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      value={signupConfirmPassword}
                      onChange={(e) => setSignupConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary-light text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{isSubmittingAuth ? (language === 'TA' ? 'பதிவாகிறது...' : 'Creating...') : (language === 'TA' ? 'பதிவாளர் விவரம் உருவாக்குக' : 'Create Pathivalar Vivaram')}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 2. USER ACCOUNT PROFILE HERO BANNER */}
          <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
            <div className="bg-gradient-to-br from-primary via-[#580016] to-primary text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl border-2 border-[#D4AF37]/50 relative overflow-hidden">
              <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-[#D4AF37]/20 rounded-full blur-2xl pointer-events-none"></div>

              <div className="relative z-10 row align-items-center g-3 g-lg-4">
                <div className="col-12 col-lg-8">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/10 backdrop-blur-md border-2 border-[#D4AF37] flex items-center justify-center shrink-0 shadow-lg text-[#F3E5AB]">
                    <Users className="w-6 h-6 sm:w-8 sm:h-8 text-[#D4AF37]" />
                  </div>

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h1 className="text-base sm:text-lg md:text-xl font-serif font-black tracking-tight text-white flex flex-wrap items-center gap-2">
                      <span>{thanivivaramUser?.username ? `${thanivivaramUser.username} - ` : ''}{language === 'TA' ? 'எனது பதிவாளர் விவரம்' : 'My Pathivalar Vivaram'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditAccountUsername(thanivivaramUser?.username || '');
                          setEditAccountPassword('');
                          setEditAccountError('');
                          setShowEditAccountModal(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-bold transition-all cursor-pointer shrink-0"
                        title={language === 'TA' ? 'பதிவாளர் விவரத்தைத் திருத்து' : 'Edit Pathivalar Vivaram'}
                      >
                        <Edit3 className="w-3 h-3 text-[#D4AF37]" />
                        <span>{language === 'TA' ? 'திருத்து' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDeleteAccountModal(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600/80 hover:bg-rose-600 text-white border border-rose-300/50 text-[11px] font-bold transition-all cursor-pointer shrink-0"
                        title={language === 'TA' ? 'பதிவாளர் விவரக் கணக்கை நீக்கு' : 'Delete Pathivalar Vivaram Account'}
                      >
                        <Trash2 className="w-3 h-3 text-white" />
                        <span>{language === 'TA' ? 'கணக்கை நீக்கு' : 'Delete Account'}</span>
                      </button>
                    </h1>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-rose-100 font-medium">
                      {userMobile && (
                        <span className="inline-flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-lg">
                          <Phone className="w-3 h-3 text-[#D4AF37]" />
                          <span className="font-mono font-bold">+91 {userMobile}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 bg-white/10 px-2.5 py-1 rounded-lg">
                        <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                        <span>{language === 'TA' ? '100% இலவச சமூக சேவை' : '100% Free Initiative'}</span>
                      </span>
                    </div>
                  </div>
                  </div>
                </div>

                {/* Quick Actions in Banner */}
                <div className="col-12 col-lg-4 d-flex justify-content-start justify-content-lg-end">
                  <Link
                    href="/register?new=true"
                    className="w-full sm:w-auto bg-[#D4AF37] hover:bg-[#c49f2e] text-gray-900 px-4 py-2.5 rounded-full font-extrabold text-xs shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-1.5 hover:scale-[1.02] cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-4 h-4 text-gray-900 shrink-0" />
                    <span>{language === 'TA' ? '+ புதிய வரன் பதிவு செய்க' : '+ Register New Bride/Groom'}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 3. CANDIDATE REGISTRATIONS SECTION (N PATHIVUGAL) */}
          <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">

            {/* NOTIFICATIONS & DATA ACCESS REQUESTS CARD */}
            <div
              onClick={() => setShowNotificationDrawer(true)}
              className="bg-gradient-to-r from-amber-50 via-orange-50/40 to-amber-50 hover:from-amber-100/70 hover:to-orange-100/70 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-xs transition-all cursor-pointer group"
            >
              <div className="row align-items-center g-3">
                <div className="col-12 col-md-8 col-lg-9">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md relative group-hover:scale-105 transition-transform">
                      <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                      {unreadRequestsCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white font-black text-[10px] flex items-center justify-center animate-bounce">
                          {unreadRequestsCount}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif font-black text-sm sm:text-base text-gray-900 leading-snug">
                        {language === 'TA' ? 'புதிய தகவல் கோரிக்கைகள் & அறிவிப்புகள் (Data Access Requests)' : 'Data Access Requests & Notifications'}
                      </h3>
                      <p className="text-xs text-amber-950 font-medium mt-1 leading-relaxed">
                        {unreadRequestsCount > 0
                          ? (language === 'TA' ? `🔔 ${unreadRequestsCount} புதிய தகவல் கோரிக்கை நிலுவையில் உள்ளது (ஒப்புதல் அளிக்க கிளிக் செய்க)` : `${unreadRequestsCount} new request(s) awaiting your approval`)
                          : (language === 'TA' ? 'பார்வையாளர்கள் உங்கள் தொடர்பு எண் மற்றும் புகைப்படத்தை அணுக கோரியுள்ள விவரங்களை இங்கே நிர்வகிக்கலாம்.' : 'Manage phone & photo access requests received from prospective matches.')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-4 col-lg-3 d-flex justify-content-start justify-content-md-end">
                  <div className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/15 text-amber-950 font-bold text-xs shrink-0 group-hover:bg-amber-500/25 transition-colors whitespace-nowrap">
                    <span>{language === 'TA' ? 'பார்வையிடுக' : 'View Requests'}</span>
                    <ChevronRight className="w-4 h-4 text-amber-800" />
                  </div>
                </div>
              </div>
            </div>

            {/* Section Header with Stats and Filters */}
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-primary/15 shadow-xs">
              <div className="row align-items-center g-3">
                <div className="col-12 col-lg-7">
                  <h2 className="text-lg sm:text-2xl font-black text-primary font-serif flex flex-wrap items-center gap-2">
                    <span>{language === 'TA' ? 'பதிவு செய்யப்பட்ட வரன்கள்' : 'Registered Candidate Profiles'}</span>
                    <span className="text-xs sm:text-sm font-sans font-bold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      {registrations.length} {language === 'TA' ? 'பதிவுகள்' : 'Registrations'}
                    </span>
                  </h2>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    {language === 'TA'
                      ? 'உங்கள் கணக்கில் நீங்கள் பதிவு செய்துள்ள அனைத்து மணமகன் மற்றும் மணமகள் விவரங்கள் கீழே உள்ளன.'
                      : 'All bride and groom candidates registered under your account are listed below.'}
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="col-12 col-lg-5 d-flex justify-content-start justify-content-lg-end">
                  <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('ALL')}
                      className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap text-center ${selectedFilter === 'ALL'
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-gray-700 hover:text-gray-900'
                        }`}
                    >
                      {language === 'TA' ? 'அனைத்தும்' : 'All'} ({registrations.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('MALE')}
                      className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap text-center ${selectedFilter === 'MALE'
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-gray-700 hover:text-gray-900'
                        }`}
                    >
                      {language === 'TA' ? 'மணமகன்' : 'Grooms'} ({groomsCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFilter('FEMALE')}
                      className={`px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap text-center ${selectedFilter === 'FEMALE'
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-gray-700 hover:text-gray-900'
                        }`}
                    >
                      {language === 'TA' ? 'மணமகள்' : 'Brides'} ({bridesCount})
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. CANDIDATES LIST GRID */}
            {filteredList.length === 0 ? (
              /* EMPTY STATE */
              <div className="bg-white rounded-3xl border-2 border-dashed border-primary/20 p-8 sm:p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  <Users className="w-8 h-8 text-[#D4AF37]" />
                </div>

                <div className="max-w-md mx-auto">
                  <h3 className="text-xl font-bold text-primary font-serif">
                    {language === 'TA' ? 'வரன் பதிவுகள் எதுவும் இல்லை' : 'No Candidate Registrations Found'}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                    {language === 'TA'
                      ? 'உங்கள் பதிவாளர் விவரத்தில் எத்தனை வரன்களை வேண்டுமானாலும் (மகன், மகள், சகோதரர், சகோதரி, அல்லது சுயவிவரம்) முற்றிலும் இலவசமாகப் பதிவு செய்யலாம்.'
                      : 'You can register multiple candidates (Son, Daughter, Brother, Sister, Self, or Relative) under this account for free.'}
                  </p>
                </div>

                <div className="pt-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                  <Link
                    href="/register?new=true"
                    className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-light text-white h-11 px-5 rounded-full font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer whitespace-nowrap"
                  >
                    <PlusCircle className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>{language === 'TA' ? '+ முதல் வரனைப் பதிவு செய்க' : '+ Register First Candidate Now'}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowPhoneModal(true)}
                    className="inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 h-11 px-5 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 text-primary shrink-0" />
                    <span>{language === 'TA' ? 'ஏற்கனவே உள்ள பதிவுகளைக் கண்டறிக' : 'Find Existing Registrations'}</span>
                  </button>

                  <Link
                    href="/"
                    className="inline-flex items-center justify-center gap-2 bg-primary/5 hover:bg-primary/10 text-primary border border-primary/20 h-11 px-5 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4 text-primary shrink-0" />
                    <span>{language === 'TA' ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}</span>
                  </Link>
                </div>
              </div>
            ) : (
              /* CANDIDATE CARDS GRID */
              <div className="row g-3 g-md-4">
                {filteredList.map((candidate, idx) => {
                  const cDisplayId = candidate.displayId || candidate.registrationId || candidate.refId || `NM-000${idx + 1}`;
                  const cName = candidate.fullName || candidate.name || 'பெயர் குறிப்பிடப்படவில்லை';
                  const isBride = candidate.gender === 'FEMALE';
                  const cAge = calculateAge(candidate.dob) || candidate.age;
                  const cHeight = formatHeight(candidate.heightCm || candidate.height);
                  const cPhoto = candidate.photoUrl || candidate.profilePhotoUrl;
                  const cRelationship = candidate.profileFor || 'SELF';

                  // Map relationship tag
                  const relationshipLabel = {
                    SON: language === 'TA' ? 'மகன் (Son)' : 'Son',
                    DAUGHTER: language === 'TA' ? 'மகள் (Daughter)' : 'Daughter',
                    SELF: language === 'TA' ? 'சுயவிவரம் (Self)' : 'Self',
                    BROTHER: language === 'TA' ? 'சகோதரர் (Brother)' : 'Brother',
                    SISTER: language === 'TA' ? 'சகோதரி (Sister)' : 'Sister',
                    RELATIVE: language === 'TA' ? 'உறவினர் (Relative)' : 'Relative',
                  }[cRelationship as string] || (language === 'TA' ? 'வரன்' : 'Candidate');

                  return (
                    <div
                      key={candidate.id || cDisplayId}
                      className="col-12 col-md-6"
                    >
                    <div
                      className="h-full bg-white rounded-2xl sm:rounded-3xl border-2 border-primary/20 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                    >
                      {/* Top Header Row of Card */}
                      <div className="bg-gradient-to-r from-primary/10 via-[#FFFDF9] to-primary/5 px-4 sm:px-6 py-3 border-b border-primary/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wide border whitespace-nowrap ${isBride
                            ? 'bg-rose-100 text-rose-800 border-rose-300'
                            : 'bg-blue-100 text-blue-800 border-blue-300'
                            }`}>
                            {isBride ? (language === 'TA' ? 'மணமகள் (Bride)' : 'Bride') : (language === 'TA' ? 'மணமகன் (Groom)' : 'Groom')}
                          </span>
                          <span className="text-[11px] font-bold text-gray-600 bg-white px-2 py-0.5 rounded-full border border-gray-200 whitespace-nowrap">
                            {relationshipLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 whitespace-nowrap">
                            {cDisplayId}
                          </span>
                        </div>
                      </div>

                      {/* Body: Candidate Details & Photo */}
                      <div className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-5">

                        {/* Candidate Photo / Avatar Thumbnail */}
                        <div className="shrink-0 mx-auto sm:mx-0">
                          <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl sm:rounded-2xl border-2 border-[#D4AF37]/60 overflow-hidden shadow-sm bg-[#FAF6F0] relative flex items-center justify-center">
                            {cPhoto ? (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={cPhoto}
                                  alt={cName}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-y-0 right-1 pointer-events-none flex items-center justify-center">
                                  <span
                                    className="text-[8px] text-white/45 font-semibold uppercase tracking-widest whitespace-nowrap select-none"
                                    style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
                                  >
                                    {BRANDING.brandName}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="text-center p-2 text-primary/60">
                                <User className="w-10 h-10 mx-auto text-[#D4AF37]" />
                                <span className="text-[10px] font-bold text-gray-500 block mt-1">
                                  {language === 'TA' ? 'புகைப்படம் இல்லை' : 'No Photo'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Candidate Specs Info */}
                        <div className="flex-1 space-y-2">
                          <div>
                            <h3 className="text-base sm:text-lg font-black text-primary font-serif">
                              {cName}
                            </h3>
                            <p className="text-xs font-bold text-gray-700">
                              {candidate.caste || (language === 'TA' ? 'அனைத்து தமிழ் சமூகம்' : 'All Tamil Communities')} {candidate.koottam || candidate.kootam ? `• ${candidate.koottam || candidate.kootam}` : ''}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-gray-600 pt-1">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span>{cAge ? `${cAge} வயது` : 'வயது குறிக்கப்படவில்லை'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">{candidate.city || 'Tamil Nadu'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                              <span className="truncate">{candidate.rasi || '-'} • {candidate.nakshatra || candidate.nakshatram || '-'}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">
                                {(() => {
                                  const isBiz = String(candidate.workNature).toUpperCase().includes('BUSINESS');
                                  const role = candidate.designation || (isBiz ? (language === 'TA' ? 'சொந்த தொழில்' : 'Business') : '');
                                  const comp = candidate.companyName || candidate.organisation || '';
                                  return role ? (comp ? `${role} @ ${comp}` : role) : (comp || (candidate.workNature && candidate.workNature !== 'PRIVATE' ? candidate.workNature : (language === 'TA' ? 'பணியில்' : 'Employed')));
                                })()}
                              </span>
                            </div>
                          </div>

                          <div className="pt-1 flex items-center gap-2">
                            {String(candidate.status || '').toUpperCase() === 'APPROVED' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                <span>{language === 'TA' ? 'சரிபார்க்கப்பட்டது' : 'Verified'}</span>
                              </span>
                            ) : String(candidate.status || '').toUpperCase() === 'REJECTED' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-300">
                                <ShieldCheck className="w-3 h-3 text-rose-600" />
                                <span>{language === 'TA' ? 'நிராகரிக்கப்பட்டது (திருத்தம் தேவை)' : 'Rejected (Needs Update)'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                <ShieldCheck className="w-3 h-3 text-amber-600" />
                                <span>{language === 'TA' ? 'சரிபார்ப்பில் உள்ளது' : 'Under Review'}</span>
                              </span>
                            )}
                            {cHeight && (
                              <span className="text-[11px] font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                                {cHeight}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* REJECTION NOTIFICATION BANNER */}
                      {String(candidate.status || '').toUpperCase() === 'REJECTED' && (
                        <div className="mx-4 sm:mx-6 mb-3 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 space-y-2">
                          <div className="text-xs leading-relaxed">
                            <p className="font-black text-rose-800">
                              {language === 'TA'
                                ? '⚠️ நிர்வாகத்தால் நிராகரிக்கப்பட்டது — விவரங்களைச் சரிபார்த்து புதுப்பிக்கவும்'
                                : '⚠️ Rejected by Admin — Please recheck and update your profile'}
                            </p>
                            {candidate.rejectedReason && (
                              <p className="text-[11px] text-rose-800 mt-0.5">
                                <strong>{language === 'TA' ? 'காரணம்:' : 'Reason:'}</strong> {candidate.rejectedReason}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              localStorage.setItem('namma_matrimony_draft', JSON.stringify(candidate));
                              window.location.href = `/register?edit=${encodeURIComponent(cDisplayId)}`;
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{language === 'TA' ? 'திருத்தி மீண்டும் சமர்ப்பிக்கவும்' : 'Edit & Resubmit for Approval'}</span>
                          </button>
                        </div>
                      )}

                      {/* 4 ACTION BUTTONS FOR EACH CANDIDATE */}
                      <div className="bg-[#FFFDF9] border-t border-primary/10 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenCandidateView(candidate)}
                          className="bg-primary hover:bg-primary-light text-white px-3.5 sm:px-4 py-2 rounded-full font-bold text-xs shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>{language === 'TA' ? 'பயோடேட்டா காண்க' : 'View Akshayam Biodata'}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#D4AF37]" />
                        </button>

                        <div className="flex items-center gap-1.5 sm:gap-2">
                          {/* WhatsApp Share */}
                          <button
                            type="button"
                            onClick={() => handleCardWhatsAppShare(candidate)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 p-2 rounded-full transition-all cursor-pointer"
                            title="Share on WhatsApp"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Print Biodata */}
                          <button
                            type="button"
                            onClick={async () => {
                              await handleOpenCandidateView(candidate);
                              setTimeout(() => window.print(), 300);
                            }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 p-2 rounded-full transition-all cursor-pointer"
                            title="Print Biodata"
                          >
                            <Printer className="w-3.5 h-3.5 text-primary" />
                          </button>

                          {/* Edit Candidate */}
                          <button
                            type="button"
                            onClick={() => {
                              localStorage.setItem('namma_matrimony_draft', JSON.stringify(candidate));
                              window.location.href = `/register?edit=${cDisplayId}`;
                            }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-200 p-2 rounded-full transition-all cursor-pointer"
                            title="Edit Details"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-gray-700" />
                          </button>

                          {/* Delete Candidate */}
                          <button
                            type="button"
                            onClick={() => setCandidateToDelete(candidate)}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 p-2 rounded-full transition-all cursor-pointer hover:scale-105 shadow-2xs"
                            title={language === 'TA' ? 'வரன் பதிவை நீக்குக' : 'Delete Profile'}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          </button>
                        </div>
                      </div>
                    </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* 6. SWITCH PHONE / SEARCH MODAL */}
      {showPhoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border-2 border-[#D4AF37]/50 space-y-4">
            <div className="flex items-center justify-between border-b border-primary/10 pb-3">
              <h3 className="text-base sm:text-lg font-black text-primary font-serif">
                {language === 'TA' ? 'வரன் பதிவுகளைத் தேடுக' : 'Find Your Registrations'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowPhoneModal(false);
                  setSearchError('');
                }}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              {language === 'TA'
                ? 'நீங்கள் பதிவு செய்யும்போது பயன்படுத்திய 10 இலக்க முதன்மை மொபைல் எண்ணை உள்ளிட்டு உங்கள் அனைத்து வரன் பதிவுகளையும் கண்டறியலாம்.'
                : 'Enter your 10-digit registered mobile number to fetch all candidate profiles registered under your account.'}
            </p>

            <form onSubmit={handleSearchByMobile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  {language === 'TA' ? 'பதிவு செய்யப்பட்ட மொபைல் எண்' : 'Registered Mobile Number'}
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-700 font-bold text-xs sm:text-sm">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="9952562920"
                    className="w-full h-11 px-3.5 rounded-r-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-bold text-sm focus:border-primary focus:outline-none"
                    autoFocus
                  />
                </div>
                {searchError && (
                  <p className="text-xs text-red-600 font-bold mt-1.5">{searchError}</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isSearchingPhone}
                  className="w-full bg-primary hover:bg-primary-light text-white py-3 rounded-full font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {isSearchingPhone
                      ? (language === 'TA' ? 'தேடப்படுகிறது...' : 'Searching...')
                      : (language === 'TA' ? 'பதிவுகளைக் காண்க' : 'Fetch Registrations')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. DELETE CONFIRMATION MODAL */}
      {renderDeleteModal()}

      {/* 7.5 DELETE PATHIVALAR VIVARAM ACCOUNT WARNING DIALOG */}
      {showDeleteAccountModal && (
        <div className="fixed inset-0 z-[150] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-300 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-base sm:text-lg font-black text-rose-700 font-serif">
                {language === 'TA'
                  ? '⚠️ எச்சரிக்கை: பதிவாளர் விவரக் கணக்கை நீக்க வேண்டுமா?'
                  : '⚠️ Warning: Delete Pathivalar Vivaram Account?'}
              </h3>
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                {language === 'TA'
                  ? `நீங்கள் உங்கள் பதிவாளர் விவரக் கணக்கை (${thanivivaramUser?.username || userMobile}) நிரந்தரமாக நீக்க விரும்புகிறீர்களா? இதில் பதிவு செய்யப்பட்டுள்ள அனைத்து வரன் விவரங்களும் (${registrations.length}) நிரந்தரமாக நீக்கப்படும். இதை மீட்டெடுக்க முடியாது.`
                  : `Are you sure you want to permanently delete your Pathivalar Vivaram account (${thanivivaramUser?.username || userMobile})? All ${registrations.length} candidate profile(s) registered under this account will also be permanently deleted. This action cannot be undone.`}
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteAccountModal(false)}
                className="flex-1 py-2.5 px-4 rounded-full border border-gray-300 text-gray-700 font-bold text-xs sm:text-sm hover:bg-gray-100 transition-colors cursor-pointer"
              >
                {language === 'TA' ? 'ரத்து செய்க' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isDeletingAccount
                    ? (language === 'TA' ? 'நீக்கப்படுகிறது...' : 'Deleting...')
                    : (language === 'TA' ? 'ஆம், நிரந்தரமாக நீக்கு' : 'Yes, Delete Permanently')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. SUCCESS TOAST NOTIFICATION */}
      {deleteSuccessMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-800 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold border border-emerald-600 animate-in slide-in-from-bottom duration-300">
          <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>{deleteSuccessMsg}</span>
        </div>
      )}

      {/* 9. NOTIFICATIONS & DATA REQUESTS DRAWER */}
      <NotificationDrawer
        isOpen={showNotificationDrawer}
        onClose={() => setShowNotificationDrawer(false)}
        userMobile={userMobile}
        language={language}
        onActionComplete={() => checkUnreadRequests(userMobile)}
      />

      {/* 10. EDIT PATHIVALAR VIVARAM MODAL */}
      {showEditAccountModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setEditAccountError('');
              const trimmed = editAccountUsername.trim();
              if (trimmed.length < 2) {
                setEditAccountError(language === 'TA' ? 'பயனர் பெயர் குறைந்தது 2 எழுத்துக்கள் தேவை' : 'Username must be at least 2 characters');
                return;
              }
              if (editAccountPassword.trim() && editAccountPassword.trim().length < 4) {
                setEditAccountError(language === 'TA' ? 'கடவுச்சொல் குறைந்தது 4 எழுத்துக்கள் தேவை' : 'Password must be at least 4 characters');
                return;
              }
              setIsSavingAccount(true);
              try {
                const effMob = userMobile || thanivivaramUser?.mobile || '';
                const res = await fetch('/api/user/auth', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'update_account',
                    mobile: effMob,
                    oldUsername: thanivivaramUser?.username || '',
                    username: trimmed,
                    ...(editAccountPassword.trim() ? { newPassword: editAccountPassword.trim() } : {}),
                  }),
                });
                const data = await res.json();
                if (!res.ok || !data?.success) {
                  setEditAccountError(data?.error || 'Failed to update account');
                  return;
                }
                const savedName = data?.user?.username || trimmed;
                const savedMob = data?.user?.mobile || effMob;
                localStorage.setItem('namma_thanivivaram_username', savedName);
                localStorage.setItem('namma_user_name', savedName);
                setThanivivaramUser({ username: savedName, mobile: savedMob });
                try { window.dispatchEvent(new Event('namma_auth_changed')); } catch { }
                setShowEditAccountModal(false);
              } catch {
                setEditAccountError(language === 'TA' ? 'சேவையகப் பிழை' : 'Server error');
              } finally {
                setIsSavingAccount(false);
              }
            }}
            className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border-2 border-[#D4AF37]/40 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <h3 className="text-base font-black text-primary font-serif flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#D4AF37]" />
                <span>{language === 'TA' ? 'பதிவாளர் விவரம் திருத்து' : 'Edit Pathivalar Vivaram'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowEditAccountModal(false)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {language === 'TA' ? 'பயனர் பெயர்' : 'Username'}
                </label>
                <input
                  type="text"
                  value={editAccountUsername}
                  onChange={(e) => setEditAccountUsername(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-sm font-medium text-gray-900 focus:border-primary focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {language === 'TA' ? 'புதிய கடவுச்சொல் (தேவைப்பட்டால்)' : 'New Password (Optional)'}
                </label>
                <input
                  type="password"
                  value={editAccountPassword}
                  onChange={(e) => setEditAccountPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-sm font-medium text-gray-900 focus:border-primary focus:outline-none"
                />
              </div>
              {editAccountError && (
                <p className="text-xs font-bold text-rose-600">{editAccountError}</p>
              )}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditAccountModal(false)}
                className="flex-1 py-2.5 rounded-full border border-gray-300 text-gray-700 font-bold text-xs cursor-pointer"
              >
                {language === 'TA' ? 'ரத்து' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSavingAccount}
                className="flex-1 py-2.5 rounded-full bg-primary hover:bg-primary-light text-white font-bold text-xs cursor-pointer disabled:opacity-60"
              >
                {isSavingAccount ? '...' : (language === 'TA' ? 'சேமி' : 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
