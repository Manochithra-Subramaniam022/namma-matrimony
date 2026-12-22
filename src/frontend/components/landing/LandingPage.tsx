'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/frontend/context/LanguageContext';
import { BRANDING } from '@/constants/branding';
import { loadPathivalarDecisions, savePathivalarDecisions } from '@/frontend/utils/pathivalarSession';
import BrandLogo from '../BrandLogo';
import ProfileDrawer from '@/frontend/components/profile/ProfileDrawer';
import AkshayamProfileView from '@/frontend/components/profile/AkshayamProfileView';
import NotificationDrawer from '@/frontend/components/notifications/NotificationDrawer';
import DataRequestModal from '@/frontend/components/profile/DataRequestModal';
import { MatchCardsGridSkeleton, LandingPageSkeleton } from '@/frontend/components/SkeletonLoaders';
import { filterDummyProfiles, DUMMY_PROFILES } from '@/frontend/data/dummyProfiles';
import {
  Sparkles,
  ShieldCheck,
  Heart,
  Search,
  ArrowRight,
  Compass,
  Lock,
  CheckCircle,
  User,
  Users,
  AlertCircle,
  MapPin,
  Building,
  Moon,
  Star,
  Calendar,
  RotateCcw,
  SlidersHorizontal,
  CheckCircle2,
  ExternalLink,
  Loader2,
  X,
  Clock,
  Eye,
  EyeOff,
  ThumbsUp,
  Trash2,
  Bell,
  Layers,
  Briefcase,
  LogIn,
  PlusCircle,
  LogOut,
  UserCheck,
  ChevronDown,
} from 'lucide-react';
import {
  rasiOptions,
  nakshatraByRasi,
  allNakshatras,
  DoshamGroupKey,
  DOSHAM_GROUPS,
  getProfileDoshamCategory,
  getDoshamBadgeInfo,
} from '@/frontend/utils/astrology';

const AGE_OPTIONS = Array.from({ length: 55 - 18 + 1 }, (_, i) => 18 + i);

const getDocumentViewerUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  if (url.startsWith('/api/storage/document')) return url;
  if (url.includes('/storage/v1/object/')) {
    return `/api/storage/document?url=${encodeURIComponent(url)}`;
  }
  return url;
};

export default function LandingPage() {
  const { language, toggleLanguage } = useLanguage();
  const [hasMounted, setHasMounted] = useState(false);
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Data Access Request & Notification state
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [dataRequestTarget, setDataRequestTarget] = useState<any | null>(null);
  const [isDataRequestModalOpen, setIsDataRequestModalOpen] = useState(false);
  const [sentRequestsStatusMap, setSentRequestsStatusMap] = useState<Record<string, string>>({});

  const refreshSentRequestsStatus = () => {
    if (typeof window === 'undefined') return;
    try {
      const saved = JSON.parse(localStorage.getItem('namma_sent_requests') || '[]');
      if (Array.isArray(saved)) {
        const nextMap: Record<string, string> = {};
        saved.forEach((r: any) => {
          if (r?.status) {
            if (r.targetDisplayId) nextMap[String(r.targetDisplayId).toLowerCase()] = r.status;
            if (r.targetProfileId) nextMap[String(r.targetProfileId).toLowerCase()] = r.status;
          }
        });
        setSentRequestsStatusMap(nextMap);
      }
    } catch { }
  };

  // User Authentication & Pathivalar Vivaram Login State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [thanivivaramUser, setThanivivaramUser] = useState<{ username: string; mobile: string } | null>(null);

  const checkLoginState = () => {
    if (typeof window === 'undefined') return false;
    const active = localStorage.getItem('namma_thanivivaram_active') === 'true';
    const mob = localStorage.getItem('namma_user_mobile');
    let uName = localStorage.getItem('namma_thanivivaram_username') || localStorage.getItem('namma_user_name') || mob || '';
    // If username is a system generated ID like nm-0001 or ACC-*, fallback gracefully to real name or user
    if (uName.toLowerCase().startsWith('nm-') || uName.startsWith('ACC-')) {
      const alt = localStorage.getItem('namma_user_name');
      uName = (alt && !alt.toLowerCase().startsWith('nm-')) ? alt : (mob || 'பயனர்');
    }
    const logged = Boolean(active && mob && mob.trim().length >= 10);
    setIsLoggedIn(logged);
    if (logged && mob) {
      setThanivivaramUser({ username: uName, mobile: mob });
    } else {
      setThanivivaramUser(null);
    }
    return logged;
  };

  // Check unread notifications count
  const checkUnreadNotifications = async () => {
    try {
      const mob = typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') : null;
      if (!mob) return;
      const res = await fetch(`/api/requests/data?mobile=${encodeURIComponent(mob)}`);
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return;
      const data = await res.json();
      if (data.success && typeof data.unreadCount === 'number') {
        setUnreadNotificationsCount(data.unreadCount);
      }
    } catch { }
  };

  useEffect(() => {
    checkUnreadNotifications();
    checkLoginState();
    refreshSentRequestsStatus();

    const handleAuthChange = () => {
      checkLoginState();
      setProfileDecisions(loadPathivalarDecisions());
      checkUnreadNotifications();
      refreshSentRequestsStatus();
      handleSearchProfiles(false);
    };

    const handleFocusRefresh = () => {
      if (checkLoginState()) {
        handleSearchProfiles(false);
        checkUnreadNotifications();
        refreshSentRequestsStatus();
      }
    };

    const handleRequestsUpdate = () => {
      checkUnreadNotifications();
      refreshSentRequestsStatus();
    };

    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('namma_auth_changed', handleAuthChange);
    window.addEventListener('namma_requests_updated', handleRequestsUpdate);
    window.addEventListener('focus', handleFocusRefresh);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('namma_auth_changed', handleAuthChange);
      window.removeEventListener('namma_requests_updated', handleRequestsUpdate);
      window.removeEventListener('focus', handleFocusRefresh);
    };
  }, []);

  const [lookingFor, setLookingFor] = useState('ALL');
  const [ageFrom, setAgeFrom] = useState('18');
  const [ageTo, setAgeTo] = useState('65');
  const [castePreference, setCastePreference] = useState('Any');
  const [areaPreference, setAreaPreference] = useState('Any');
  const [financialCapacity, setFinancialCapacity] = useState('Any');
  const [doshamPreference, setDoshamPreference] = useState('Any');
  const [rasiPreference, setRasiPreference] = useState<string[]>([]);
  const [nakshatraPreference, setNakshatraPreference] = useState<string[]>([]);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (lookingFor !== 'ALL') count++;
    if (castePreference !== 'Any') count++;
    if (areaPreference !== 'Any') count++;
    if (financialCapacity !== 'Any') count++;
    if (doshamPreference !== 'Any') count++;
    if (rasiPreference.length > 0) count++;
    if (nakshatraPreference.length > 0) count++;
    if (ageFrom !== '18' || ageTo !== '65') count++;
    return count;
  }, [lookingFor, castePreference, areaPreference, financialCapacity, doshamPreference, rasiPreference, nakshatraPreference, ageFrom, ageTo]);

  // Matching Profiles State
  const [matchingProfiles, setMatchingProfiles] = useState<any[]>(DUMMY_PROFILES);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedProfileForModal, setSelectedProfileForModal] = useState<any | null>(null);

  // Profile Shortlist / Hold / Remove Decisions State
  interface ProfileDecisionRecord {
    status?: 'SHORTLISTED' | 'HOLD' | 'REMOVED';
    seen?: boolean;
    seenAt?: string;
    updatedAt?: string;
  }

  const [profileDecisions, setProfileDecisions] = useState<Record<string, ProfileDecisionRecord>>({});
  const [activeDecisionTab, setActiveDecisionTab] = useState<'NEW' | 'SHORTLISTED' | 'HOLD' | 'SEEN' | 'REMOVED'>('NEW');
  const [showSeenProfiles, setShowSeenProfiles] = useState<boolean>(true);
  const [hideAlreadySeen, setHideAlreadySeen] = useState<boolean>(false);
  const [toastNotification, setToastNotification] = useState<{ message: string; type: 'success' | 'info' | 'warn'; undoKey?: string } | null>(null);
  const [openActionCardId, setOpenActionCardId] = useState<string | null>(null);

  // 5 Dosham Grouping Filter & View Mode
  const [selectedDoshamGroup, setSelectedDoshamGroup] = useState<DoshamGroupKey>('ALL');
  const [isGroupedByDosham, setIsGroupedByDosham] = useState<boolean>(false);

  // Viewer Caste Mode: View My Caste Only vs All Castes (respecting registrant's casteVisibility)
  const [viewerCasteMode, setViewerCasteMode] = useState<'MY_CASTE' | 'ALL_CASTE'>('ALL_CASTE');
  const [viewerCaste, setViewerCaste] = useState<string>('');

  useEffect(() => {
    try {
      const regsStr = localStorage.getItem('namma_registrations');
      if (regsStr) {
        const regs = JSON.parse(regsStr);
        if (Array.isArray(regs) && regs.length > 0 && regs[0]?.caste) {
          setViewerCaste(regs[0].caste);
        }
      }
    } catch { }
  }, [isLoggedIn]);

  // Load Decisions from localStorage on mount
  useEffect(() => {
    try {
      setProfileDecisions(loadPathivalarDecisions());
      const savedHideSeen = localStorage.getItem('namma_hide_already_seen');
      if (savedHideSeen !== null) {
        setHideAlreadySeen(savedHideSeen === 'true');
      }
    } catch (e) {
      console.warn('Failed to load profile decisions from localStorage', e);
    }
  }, []);

  const getProfileKey = (p: any): string => {
    return String(p?.displayId || p?.registrationId || p?.id || p?.profileId || '');
  };

  const showToast = (message: string, type: 'success' | 'info' | 'warn' = 'success', undoKey?: string) => {
    setToastNotification({ message, type, undoKey });
    setTimeout(() => {
      setToastNotification((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleUpdateDecision = (profile: any, status: 'SHORTLISTED' | 'HOLD' | 'REMOVED' | null) => {
    const key = getProfileKey(profile);
    if (!key) return;

    setProfileDecisions((prev) => {
      const updated = { ...prev };
      const prevRecord = prev[key] || {};

      if (status === null) {
        // Restore / Unset status
        updated[key] = {
          seen: true,
          seenAt: prevRecord.seenAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } else {
        updated[key] = {
          status,
          seen: true,
          seenAt: prevRecord.seenAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }

      savePathivalarDecisions(updated);

      return updated;
    });

    const pName = profile.name || profile.fullName || (language === 'TA' ? 'வரன்' : 'Profile');
    if (status === 'SHORTLISTED') {
      showToast(
        language === 'TA'
          ? `"${pName}" விருப்பப்பட்டியலில் சேர்க்கப்பட்டது (Shortlisted).`
          : `"${pName}" added to Shortlisted matches.`
      );
    } else if (status === 'HOLD') {
      showToast(
        language === 'TA'
          ? `"${pName}" பரிசீலனையில் வைக்கப்பட்டது (On Hold).`
          : `"${pName}" moved to On Hold.`
      );
    } else if (status === 'REMOVED') {
      showToast(
        language === 'TA'
          ? `"${pName}" பார்க்கப்பட்டவை பட்டியலில் சேர்க்கப்பட்டது.`
          : `"${pName}" added to Seen / Viewed list.`,
        'info',
        key
      );
    } else {
      showToast(
        language === 'TA'
          ? `"${pName}" மீண்டும் பட்டியலுக்கு கொண்டுவரப்பட்டது.`
          : `"${pName}" restored to active matches.`
      );
    }
  };

  const handleResetToNew = (profile: any) => {
    const key = getProfileKey(profile);
    if (!key) return;
    setProfileDecisions((prev) => {
      const updated = { ...prev };
      delete updated[key];
      savePathivalarDecisions(updated);
      return updated;
    });
    const pName = profile.name || profile.fullName || (language === 'TA' ? 'வரன்' : 'Profile');
    showToast(
      language === 'TA'
        ? `"${pName}" மீண்டும் புதிய வரன்கள் பட்டியலுக்கு மாற்றப்பட்டது.`
        : `"${pName}" moved back to New Matches list.`
    );
  };

  const handleOpenProfileModal = (profile: any) => {
    setSelectedProfileForModal(profile);
    const key = getProfileKey(profile);
    if (!key) return;

    // Mark profile as seen
    setProfileDecisions((prev) => {
      const current = prev[key];
      if (current?.seen) return prev;
      const updated = {
        ...prev,
        [key]: {
          ...current,
          seen: true,
          seenAt: new Date().toISOString(),
          updatedAt: current?.updatedAt || new Date().toISOString(),
        },
      };
      savePathivalarDecisions(updated);
      return updated;
    });
  };

  // Categorize profiles by status
  const { newProfiles, shortlistedProfiles, holdProfiles, seenProfiles } = useMemo(() => {
    const newArr: any[] = [];
    const shortArr: any[] = [];
    const holdArr: any[] = [];
    const seenArr: any[] = [];
    const remArr: any[] = [];

    matchingProfiles.forEach((p) => {
      const key = getProfileKey(p);
      const dec = profileDecisions[key];
      const status = dec?.status;

      if (status === 'SHORTLISTED') {
        shortArr.push(p);
      } else if (status === 'HOLD') {
        holdArr.push(p);
      } else if (status === 'REMOVED' || dec?.seen) {
        // Renamed from "நீக்கப்பட்டவை" to "பார்க்கப்பட்டவை"
        seenArr.push(p);
      } else {
        // Truly new and unseen profile
        newArr.push(p);
      }
    });

    return {
      newProfiles: newArr,
      shortlistedProfiles: shortArr,
      holdProfiles: holdArr,
      seenProfiles: seenArr,
    };
  }, [matchingProfiles, profileDecisions]);

  // Profiles to display based on active tab
  const displayedProfiles = useMemo(() => {
    switch (activeDecisionTab) {
      case 'SHORTLISTED':
        return shortlistedProfiles;
      case 'HOLD':
        return holdProfiles;
      case 'SEEN':
      case 'REMOVED' as any:
        return seenProfiles;
      case 'NEW':
      default:
        return newProfiles;
    }
  }, [activeDecisionTab, newProfiles, shortlistedProfiles, holdProfiles, seenProfiles]);

  // Dynamic count of profiles for each of the 5 dosham groups in active decision tab
  const doshamCounts = useMemo(() => {
    const base = activeDecisionTab === 'SHORTLISTED' ? shortlistedProfiles
      : activeDecisionTab === 'HOLD' ? holdProfiles
        : activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED' ? seenProfiles
          : newProfiles;

    const counts: Record<DoshamGroupKey, number> = {
      ALL: base.length,
      SUTHAM: 0,
      RAGU_KETHU: 0,
      SEVVAI: 0,
      SEVVAI_RAGU_KETHU: 0,
      NAGA: 0,
      OTHER: 0,
    };

    base.forEach((p) => {
      const cat = getProfileDoshamCategory(p);
      counts[cat] = (counts[cat] || 0) + 1;
    });

    return counts;
  }, [newProfiles, shortlistedProfiles, holdProfiles, seenProfiles, activeDecisionTab]);

  // Profiles filtered by the selected 5-dosham group + viewer caste mode (respecting registrant visibility)
  const finalFilteredProfiles = useMemo(() => {
    const castesMatch = (a?: string | null, b?: string | null) => {
      if (!a || !b) return false;
      const ca = a.trim().toLowerCase();
      const cb = b.trim().toLowerCase();
      return ca === cb || ca.includes(cb) || cb.includes(ca);
    };

    const loggedMob = isLoggedIn && thanivivaramUser?.mobile
      ? thanivivaramUser.mobile.replace(/\D/g, '').slice(-10)
      : '';

    return displayedProfiles.filter((p) => {
      if (loggedMob.length >= 10) {
        const pCreated = String(p.profileCreatedBy || '').replace(/\D/g, '').slice(-10);
        const pContact = String(p.userContact?.mobile || '').replace(/\D/g, '').slice(-10);
        if ((pCreated && pCreated === loggedMob) || (pContact && pContact === loggedMob)) {
          return false;
        }
      }
      if (selectedDoshamGroup !== 'ALL' && getProfileDoshamCategory(p) !== selectedDoshamGroup) {
        return false;
      }
      if (isLoggedIn && viewerCaste) {
        const vis = (p.casteVisibility || p.jathagamData?.casteVisibility || 'MY_CASTE').toUpperCase();
        const allowedList: string[] = Array.isArray(p.visibleToCastes)
          ? p.visibleToCastes
          : (Array.isArray(p.jathagamData?.visibleToCastes) ? p.jathagamData.visibleToCastes : []);

        let allowedForViewer = false;
        if (vis === 'ALL_CASTE') allowedForViewer = true;
        else if (vis === 'SELECTIVE_CASTE') {
          allowedForViewer = castesMatch(p.caste, viewerCaste) || allowedList.some((c) => castesMatch(c, viewerCaste));
        } else {
          allowedForViewer = castesMatch(p.caste, viewerCaste);
        }
        if (!allowedForViewer) return false;
        if (viewerCasteMode === 'MY_CASTE') {
          return castesMatch(p.caste, viewerCaste);
        }
      }
      return true;
    });
  }, [displayedProfiles, selectedDoshamGroup, isLoggedIn, thanivivaramUser, viewerCaste, viewerCasteMode]);

  // Profiles grouped by the 5 dosham categories for grouped section view
  const groupedProfilesByDosham = useMemo(() => {
    const groups: {
      group: typeof DOSHAM_GROUPS[number];
      profiles: any[];
    }[] = [];

    DOSHAM_GROUPS.filter((g) => g.key !== 'ALL').forEach((g) => {
      const profs = displayedProfiles.filter((p) => getProfileDoshamCategory(p) === g.key);
      if (profs.length > 0) {
        groups.push({ group: g, profiles: profs });
      }
    });

    return groups;
  }, [displayedProfiles]);

  const handleSearchProfiles = async (shouldScroll = true) => {
    if (isAgeInvalid) return;
    setIsSearching(true);
    setHasSearched(true);

    const logged = checkLoginState();

    if (!logged) {
      // BEFORE LOGIN: Show ONLY static dummy profiles!
      const dummyMatches = filterDummyProfiles({
        lookingFor,
        minAge: parseInt(ageFrom, 10),
        maxAge: parseInt(ageTo, 10),
        caste: castePreference,
        area: areaPreference,
        dosham: doshamPreference,
        rasi: rasiPreference.length > 0 ? rasiPreference.join(',') : 'Any',
        nakshatra: nakshatraPreference.length > 0 ? nakshatraPreference.join(',') : 'Any',
      });
      setMatchingProfiles(dummyMatches);
      setIsSearching(false);
      if (shouldScroll) {
        setTimeout(() => {
          const el = document.getElementById('matching-results');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
      return;
    }

    // AFTER LOGIN: Fetch real registered profiles from database
    try {
      const mob = typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') || '' : '';
      let currentViewerCaste = viewerCaste;
      if (!currentViewerCaste && typeof window !== 'undefined') {
        try {
          const regs = JSON.parse(localStorage.getItem('namma_registrations') || '[]');
          if (Array.isArray(regs) && regs[0]?.caste) {
            currentViewerCaste = regs[0].caste;
            setViewerCaste(currentViewerCaste);
          }
        } catch { }
      }
      const params = new URLSearchParams({
        lookingFor,
        minAge: ageFrom,
        maxAge: ageTo,
        caste: castePreference,
        area: areaPreference,
        dosham: doshamPreference,
        rasi: rasiPreference.length > 0 ? rasiPreference.join(',') : 'Any',
        nakshatra: nakshatraPreference.length > 0 ? nakshatraPreference.join(',') : 'Any',
        limit: '200',
        ...(mob ? { userMobile: mob } : {}),
        ...(currentViewerCaste ? { viewerCaste: currentViewerCaste, viewerCasteMode } : {}),
      });

      const res = await fetch(`/api/profiles?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        setMatchingProfiles([]);
        return;
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.profiles)) {
        setMatchingProfiles(data.profiles);
      } else {
        setMatchingProfiles([]);
      }
    } catch (err: any) {
      console.warn('handleSearchProfiles warning:', err?.message || err);
      setMatchingProfiles([]);
    } finally {
      setIsSearching(false);
      if (shouldScroll) {
        setTimeout(() => {
          const el = document.getElementById('matching-results');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
    }
  };

  // Initial load of profiles
  useEffect(() => {
    handleSearchProfiles(false);
  }, []);

  const availableNakshatras = useMemo(() => {
    if (!rasiPreference || rasiPreference.length === 0) {
      return allNakshatras;
    }
    const combined = rasiPreference.flatMap((r) => nakshatraByRasi[r] || []);
    const seen = new Set<string>();
    return combined.filter((n) => {
      if (seen.has(n.value)) return false;
      seen.add(n.value);
      return true;
    });
  }, [rasiPreference]);

  const toggleFilterRasi = (rasiVal: string) => {
    setRasiPreference((prev) => {
      const nextRasis = prev.includes(rasiVal)
        ? prev.filter((r) => r !== rasiVal)
        : [...prev, rasiVal];
      if (nextRasis.length > 0 && nakshatraPreference.length > 0) {
        const allowed = nextRasis.flatMap((r) => nakshatraByRasi[r] || []);
        const filteredStars = nakshatraPreference.filter((star) =>
          allowed.some((n) => n.value === star || n.ta === star)
        );
        if (filteredStars.length !== nakshatraPreference.length) {
          setNakshatraPreference(filteredStars);
        }
      }
      return nextRasis;
    });
  };

  const toggleFilterNakshatra = (starVal: string) => {
    setNakshatraPreference((prev) =>
      prev.includes(starVal) ? prev.filter((s) => s !== starVal) : [...prev, starVal]
    );
  };

  const handleResetFilters = () => {
    setLookingFor('ALL');
    setAgeFrom('18');
    setAgeTo('65');
    setCastePreference('Any');
    setAreaPreference('Any');
    setFinancialCapacity('Any');
    setDoshamPreference('Any');
    setRasiPreference([]);
    setNakshatraPreference([]);
    setTimeout(() => {
      handleSearchProfiles(false);
    }, 50);
  };

  const numAgeFrom = parseInt(ageFrom, 10);
  const numAgeTo = parseInt(ageTo, 10);
  const isAgeInvalid = !isNaN(numAgeFrom) && !isNaN(numAgeTo) && numAgeTo <= numAgeFrom;

  // Reusable Candidate Profile Card Renderer
  const renderCandidateCard = (p: any) => {
    const pDisplayId = p.displayId || p.registrationId || 'NM-0001';
    const pName = p.name || p.fullName || 'பெயர் வெளியிடப்படவில்லை';
    const pGender = p.gender === 'FEMALE' ? 'மணமகள்' : p.gender === 'TRANSGENDER' ? 'திருநங்கை / திருநம்பி' : 'மணமகன்';
    const pAge = p.age || (p.dob ? Math.abs(new Date(Date.now() - new Date(p.dob).getTime()).getUTCFullYear() - 1970) : null);
    const pHeight = p.height ? `${p.height} cm` : (p.heightCm ? `${p.heightCm} cm` : null);
    const pCaste = p.caste || 'தமிழ் சமூகம்';
    const pKoottam = p.koottam || p.kootam;
    const isBiz = String(p.workNature).toUpperCase().includes('BUSINESS');
    const pRole = p.designation || (isBiz ? (language === 'TA' ? 'சொந்த தொழில்' : 'Business') : '');
    const pComp = p.companyName || p.organisation || '';
    const pWork = pRole ? (pComp ? `${pRole} @ ${pComp}` : pRole) : (pComp || (p.workNature && p.workNature !== 'PRIVATE' ? p.workNature : (language === 'TA' ? 'பணியில் உள்ளார்' : 'Employed')));
    const pCity = p.city || p.workCity || 'தமிழ்நாடு';
    const pRasi = p.rasi;
    const pNakshatra = p.nakshatra || p.nakshatram;
    const pFather = p.fatherName || p.family?.fatherName || p.jathagamData?.fatherName;
    const pMother = p.motherName || p.family?.motherName || p.jathagamData?.motherName;

    const pKey = getProfileKey(p);
    const decRecord = profileDecisions[pKey];
    const catKey = getProfileDoshamCategory(p);
    const grp = getDoshamBadgeInfo(catKey);

    return (
      <div
        key={p.id || pDisplayId}
        className="w-full min-w-0 h-full bg-gradient-to-br from-[#7A001E] via-[#8A0022] to-[#5A0014] rounded-2xl border-2 border-[#D4AF37]/50 shadow-lg hover:shadow-2xl hover:border-[#D4AF37] transition-all overflow-hidden flex flex-col group text-white"
      >
        <div className="flex-1 flex flex-col p-4 sm:p-5 space-y-3">
          {/* Top Bar with ID and Status Badges */}
          <div className="flex items-start justify-between gap-2 border-b border-white/15 pb-2.5">
            <span className="font-mono text-xs font-black text-[#D4AF37] bg-white/10 px-2.5 py-1 rounded-full border border-white/20 whitespace-nowrap shrink-0">
              {pDisplayId}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {decRecord?.status === 'SHORTLISTED' && (
                <span className="text-[10px] font-bold text-emerald-200 bg-emerald-950/70 border border-emerald-400/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Heart className="w-3 h-3 fill-current text-rose-400" />
                  <span>{language === 'TA' ? 'விருப்பம்' : 'Shortlisted'}</span>
                </span>
              )}
              {decRecord?.status === 'HOLD' && (
                <span className="text-[10px] font-bold text-amber-200 bg-amber-950/70 border border-amber-400/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span>Hold</span>
                </span>
              )}
              {decRecord?.seen && !decRecord?.status && (
                <span className="text-[10px] font-bold text-white/90 bg-white/10 border border-white/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Eye className="w-3 h-3 text-gray-300" />
                  <span>{language === 'TA' ? 'பார்த்தவை' : 'Seen'}</span>
                </span>
              )}

              {/* 5-Dosham Group Badge */}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-white/20 bg-white/10 text-amber-100 flex items-center gap-1">
                <span>{grp.icon}</span>
                <span>{language === 'TA' ? grp.shortTa : grp.shortEn}</span>
              </span>

              {p.isDummy ? (
                <span className="text-[10px] font-bold text-amber-200 bg-black/30 border border-amber-400/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                  <span>{language === 'TA' ? 'மாதிரி வரன்' : 'Sample'}</span>
                </span>
              ) : (
                <span className="text-[10px] font-bold text-emerald-200 bg-emerald-950/70 border border-emerald-400/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>100% Verified</span>
                </span>
              )}
            </div>
          </div>

          {/* Photo and Core Info */}
          <div className="flex items-start gap-3.5">
            <div className="w-20 h-24 rounded-xl overflow-hidden border-2 border-[#D4AF37]/60 shrink-0 bg-black/30 relative">
              {p.photoUrl ? (
                <img
                  src={getDocumentViewerUrl(p.photoUrl)}
                  alt={pName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-amber-200/60 p-1 text-center overflow-hidden">
                  <User className="w-7 h-7 text-[#D4AF37] shrink-0" />
                  <span className="text-[8px] font-bold text-gray-300 mt-1 leading-tight break-words w-full">
                    {language === 'TA' ? 'புகைப்படம் மறைப்பு' : 'Photo Protected'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <h4 className="font-serif font-black text-base sm:text-lg text-white truncate group-hover:text-amber-200 transition-colors">
                {pName}
              </h4>
              <p className="text-xs font-bold text-amber-100/90">
                {pAge ? `${pAge} ${language === 'TA' ? 'வயது' : 'yrs'}` : ''} {pHeight ? `• ${pHeight}` : ''}
              </p>
              <p className="text-xs text-amber-200/80 font-semibold truncate">
                {pCaste} {pKoottam ? `• ${pKoottam.includes('Discuss') ? (language === 'TA' ? 'நேரில் பேசிக்கொள்ளலாம்' : 'Discuss') : pKoottam}` : ''}
              </p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="space-y-1.5 text-xs text-amber-50/95 bg-black/25 backdrop-blur-xs rounded-xl p-2.5 border border-white/10">
            <div className="flex items-center gap-1.5 truncate">
              <Briefcase className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span className="truncate font-medium">{pWork}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate font-medium">{pCity}</span>
            </div>
            {(pRasi || pNakshatra) && (
              <div className="flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="truncate font-medium">
                  {pRasi ? `${pRasi} ${language === 'TA' ? 'ராசி' : 'Rasi'}` : ''} {pNakshatra ? `• ${pNakshatra}` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Parents Snippet if available */}
          {(pFather || pMother) && (
            <div className="mt-auto text-[11px] text-amber-100/80 border-t border-white/10 pt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {pFather && (
                <span className="truncate max-w-full">
                  {language === 'TA' ? 'தந்தை:' : 'Father:'} <strong className="text-white">{pFather}</strong>
                </span>
              )}
              {pMother && (
                <span className="truncate max-w-full">
                  {language === 'TA' ? 'தாய்:' : 'Mother:'} <strong className="text-white">{pMother}</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Card Actions Footer */}
        <div className="mt-auto p-3 bg-black/25 border-t border-[#D4AF37]/30 space-y-2">
          <button
            type="button"
            onClick={() => handleOpenProfileModal(p)}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B89628] hover:from-[#E5C158] hover:to-[#D4AF37] text-gray-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-gray-950" />
            <span>{language === 'TA' ? 'முழு பயோடேட்டா காண்க' : 'View Full Biodata'}</span>
            <ArrowRight className="w-3.5 h-3.5 text-gray-950" />
          </button>

          {/* Single Unified Action Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenActionCardId(openActionCardId === pKey ? null : pKey)}
              className="w-full py-2 px-3 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center justify-between transition-all cursor-pointer shadow-xs"
              title={language === 'TA' ? 'நடவடிக்கைகள் & விருப்பங்கள்' : 'Actions & Options'}
            >
              <div className="flex items-center gap-1.5 truncate">
                {decRecord?.status === 'SHORTLISTED' ? (
                  <>
                    <Heart className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400 shrink-0" />
                    <span className="truncate">{language === 'TA' ? 'விருப்பமானது • தேர்வுகள்' : 'Shortlisted • Actions'}</span>
                  </>
                ) : decRecord?.status === 'HOLD' ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="truncate">{language === 'TA' ? 'பரிசீலனையில் (Hold) • தேர்வுகள்' : 'On Hold • Actions'}</span>
                  </>
                ) : decRecord?.seen ? (
                  <>
                    <Eye className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <span className="truncate">{language === 'TA' ? 'பார்த்தவை • தேர்வுகள்' : 'Seen • Actions'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span className="truncate">{language === 'TA' ? 'தொடர்பு & விருப்ப நடவடிக்கைகள்' : 'Contact & Decision Actions'}</span>
                  </>
                )}
              </div>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${openActionCardId === pKey ? 'rotate-180 text-[#D4AF37]' : 'text-gray-300'
                  }`}
              />
            </button>

            {/* Expanded Options Palette */}
            {openActionCardId === pKey && (
              <div className="mt-2 p-2.5 bg-gradient-to-b from-[#FFFDF9] to-white rounded-xl border border-primary/20 shadow-md space-y-2 animate-in fade-in zoom-in-95 duration-150">
                {/* 1. Request Contact / Photo Option */}
                {(() => {
                  const reqSt =
                    sentRequestsStatusMap[String(pDisplayId || '').toLowerCase()] ||
                    sentRequestsStatusMap[String(p.id || '').toLowerCase()] ||
                    '';
                  const isLocked = reqSt === 'PENDING' || reqSt === 'ACCEPTED';
                  return (
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        if (isLocked) return;
                        setOpenActionCardId(null);
                        if (!isLoggedIn) {
                          setIsProfileDrawerOpen(true);
                          showToast(
                            language === 'TA'
                              ? 'உண்மையான வரன்களின் தொடர்பு எண் பெற பதிவாளர் விவரத்தில் உள்நுழையவும்.'
                              : 'Please login to Pathivalar Vivaram to request contact details.',
                            'info'
                          );
                          return;
                        }
                        setDataRequestTarget(p);
                        setIsDataRequestModalOpen(true);
                      }}
                      className={`w-full py-2 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-2xs ${
                        reqSt === 'ACCEPTED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 cursor-not-allowed'
                          : reqSt === 'PENDING'
                            ? 'bg-amber-100 text-amber-900 border-amber-300 cursor-not-allowed opacity-90'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300 cursor-pointer'
                      }`}
                      title={isLocked ? (language === 'TA' ? 'ஏற்கனவே கோரிக்கை அனுப்பப்பட்டது' : 'Already Request Sent') : (language === 'TA' ? 'தொடர்பு எண் மற்றும் புகைப்படத்தை கோரவும்' : 'Request contact number and photo')}
                    >
                      {isLocked ? <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" /> : <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                      <span>
                        {reqSt === 'ACCEPTED'
                          ? (language === 'TA' ? '✓ அனுமதி வழங்கப்பட்டது' : 'Access Granted')
                          : reqSt === 'PENDING'
                            ? (language === 'TA' ? 'ஏற்கனவே கோரிக்கை அனுப்பப்பட்டது' : 'Already Request Sent')
                            : (language === 'TA' ? '📱 தொடர்பு எண் / புகைப்படம் கோரவும்' : 'Request Phone / Photo')}
                      </span>
                    </button>
                  );
                })()}

                {/* 2. Decisions (Shortlist, Hold, Seen) */}
                {(activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') ? (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateDecision(p, decRecord?.status === 'SHORTLISTED' ? null : 'SHORTLISTED');
                          setOpenActionCardId(null);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border ${decRecord?.status === 'SHORTLISTED'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                          }`}
                      >
                        <Heart className={`w-3 h-3 ${decRecord?.status === 'SHORTLISTED' ? 'fill-current text-white' : 'text-emerald-600'}`} />
                        <span className="truncate">{decRecord?.status === 'SHORTLISTED' ? (language === 'TA' ? 'விருப்பமானது' : 'Shortlisted') : (language === 'TA' ? 'விருப்பம்' : 'Shortlist')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateDecision(p, decRecord?.status === 'HOLD' ? null : 'HOLD');
                          setOpenActionCardId(null);
                        }}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border ${decRecord?.status === 'HOLD'
                          ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                      >
                        <Clock className="w-3 h-3 text-amber-600" />
                        <span className="truncate">{decRecord?.status === 'HOLD' ? (language === 'TA' ? 'Hold-ல் உள்ளது' : 'On Hold') : 'Hold'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleResetToNew(p);
                        setOpenActionCardId(null);
                      }}
                      className="w-full py-1.5 px-2 rounded-lg text-[11px] font-bold bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-primary/20"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{language === 'TA' ? 'மீண்டும் புதியதில் சேர்க்க (Restore)' : 'Restore to New Matches'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateDecision(p, decRecord?.status === 'SHORTLISTED' ? null : 'SHORTLISTED');
                        setOpenActionCardId(null);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border ${decRecord?.status === 'SHORTLISTED'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      title={decRecord?.status === 'SHORTLISTED' ? 'Remove from Shortlist' : 'Shortlist'}
                    >
                      <Heart className={`w-3 h-3 ${decRecord?.status === 'SHORTLISTED' ? 'fill-current text-white' : 'text-emerald-600'}`} />
                      <span className="truncate">{decRecord?.status === 'SHORTLISTED' ? (language === 'TA' ? 'விருப்பமானது' : 'Shortlisted') : (language === 'TA' ? 'விருப்பம்' : 'Shortlist')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateDecision(p, decRecord?.status === 'HOLD' ? null : 'HOLD');
                        setOpenActionCardId(null);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer border ${decRecord?.status === 'HOLD'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      title={decRecord?.status === 'HOLD' ? 'Remove Hold' : 'Hold'}
                    >
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span className="truncate">{decRecord?.status === 'HOLD' ? (language === 'TA' ? 'Hold-ல் உள்ளது' : 'On Hold') : 'Hold'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateDecision(p, 'REMOVED');
                        setOpenActionCardId(null);
                      }}
                      className="py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 bg-gray-50 hover:bg-stone-100 text-gray-600 hover:text-gray-900 border border-gray-200 transition-all cursor-pointer"
                      title={language === 'TA' ? 'பார்த்ததாகக் குறித்து பார்க்கப்பட்டவைக்கு மாற்ற' : 'Mark as seen / Move to Seen'}
                    >
                      <Eye className="w-3 h-3 text-gray-500" />
                      <span className="truncate">{language === 'TA' ? 'பார்த்தவை' : 'Seen'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!hasMounted) {
    return <LandingPageSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-gray-900 font-sans selection:bg-primary/20 flex flex-col">
      <div className={selectedProfileForModal ? 'print:hidden flex-1 flex flex-col' : 'flex-1 flex flex-col'}>
        {/* 2. NAVBAR */}
        <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-primary/10 shadow-xs print:hidden">
          <div className="container-fluid px-3 px-sm-4 px-lg-5 h-14 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
            <Link href="/" className="inline-flex items-center gap-1.5 sm:gap-2 group shrink-0">
              <BrandLogo size="md" />
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Language Toggle */}
              <button
                type="button"
                suppressHydrationWarning
                onClick={toggleLanguage}
                className="flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-primary/5 hover:bg-primary/10 border border-primary/20 text-[11px] sm:text-xs font-bold text-primary transition-all cursor-pointer shrink-0 whitespace-nowrap"
                title="Switch Language"
              >
                <span>{language === 'TA' ? 'English' : 'தமிழ்'}</span>
              </button>

              {/* Pathivalar Vivaram / Profile Drawer Trigger - Displays Username when Logged In */}
              {isLoggedIn ? (
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => setIsProfileDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-[11px] sm:text-xs md:text-sm font-bold text-emerald-950 transition-all shrink-0 whitespace-nowrap cursor-pointer hover:shadow-xs"
                  title={
                    language === 'TA'
                      ? `பதிவாளர் விவரம்: ${thanivivaramUser?.username || 'பயனர்'} (+91 ${thanivivaramUser?.mobile || ''})`
                      : `Pathivalar Vivaram: ${thanivivaramUser?.username || 'User'} (+91 ${thanivivaramUser?.mobile || ''})`
                  }
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
                  <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="truncate font-black">
                    {thanivivaramUser?.username || (language === 'TA' ? 'பதிவாளர் விவரம்' : 'My Profile')}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => setIsProfileDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-[11px] sm:text-xs md:text-sm font-bold text-amber-950 transition-all shrink-0 whitespace-nowrap cursor-pointer hover:shadow-xs group"
                  title={
                    language === 'TA'
                      ? 'பதிவாளர் விவரத்தில் உள்நுழையவும் (உள்நுழையவில்லை)'
                      : 'Log in to Pathivalar Vivaram (Not Logged In)'
                  }
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
                  <LogIn className="w-3.5 h-3.5 text-amber-700 shrink-0 group-hover:scale-110 transition-transform" />
                  <span>{language === 'TA' ? 'உள்நுழைக / புதிய பதிவு' : 'Log In / Sign Up'}</span>
                </button>
              )}

              {/* Notification Bell Trigger */}
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setIsNotificationDrawerOpen(true)}
                className="relative p-1.5 sm:p-2 rounded-full bg-primary/5 hover:bg-primary/10 border border-primary/20 text-primary transition-all shrink-0 cursor-pointer"
                title={language === 'TA' ? 'அறிவிப்புகள் மற்றும் கோரிக்கைகள்' : 'Notifications & Requests'}
              >
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-rose-600 text-white text-[9px] sm:text-[10px] font-black flex items-center justify-center animate-pulse shadow-xs">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* 3. HERO SECTION */}
        <section className="relative overflow-hidden pt-5 pb-2 sm:pt-6 sm:pb-2.5 bg-gradient-to-b from-[#FFFDF9] via-[#FAF6F0] to-[#FFFDF9]">
          <div className="container-fluid px-3 px-sm-4 px-lg-5 relative z-10">
            <div className="text-center w-full mx-auto space-y-3 sm:space-y-3.5">
              {/* Auspicious Badge */}
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 rounded-full bg-primary/10 border border-[#D4AF37]/40 text-primary text-[11px] sm:text-xs font-bold shadow-xs leading-snug">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span>
                  {language === 'TA'
                    ? '100% இலவசமான நம்பிக்கையான திருமண வரன் மையம்'
                    : '100% Free & Trusted Matrimonial Platform'}
                </span>
              </div>

              {/* 2-Line Landing Page Quote */}
              <h1 className="text-base sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-primary font-serif tracking-tight leading-snug px-1">
                {language === 'TA' ? (
                  <>
                    உங்கள் இல்லறத்திற்கான <br />
                    <span className="text-[#800020]">சிறந்த வாழ்க்கைத் துணையை இணையுங்கள்</span>
                  </>
                ) : (
                  <>
                    Find Your Ideal Life Partner <br />
                    <span className="text-[#800020]">With Trust &amp; Authenticity</span>
                  </>
                )}
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-gray-700 font-medium leading-snug px-1 mb-0">
                {language === 'TA'
                  ? 'நம்பிக்கையான குடும்ப வரன்களை நேரடியாகவும் பாதுகாப்பாகவும் கண்டறியுங்கள்.'
                  : 'Connect directly with genuine, verified family profiles with complete trust and privacy.'}
              </p>
            </div>

            {/* 2.5 THE FILTER MODAL (Fits all 8 filters inside the action button near poruthamana varan) */}
            {isFilterModalOpen && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
                <div className="bg-gradient-to-b from-white via-[#FFFDF9] to-[#FFFBF2] rounded-3xl max-w-5xl w-full p-4 sm:p-6 md:p-8 shadow-2xl border-2 border-[#D4AF37]/50 max-h-[92vh] overflow-y-auto space-y-4 sm:space-y-6 relative">

                  {/* Header: Title + Premium Badge + Reset Button + Close */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 sm:pb-4 border-b border-primary/15 gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-primary text-[11px] font-black uppercase tracking-wider mb-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]" />
                        <span>{language === 'TA' ? 'பிரீமியம் வரன் வடிகட்டி' : 'Premium Match Filter'}</span>
                      </div>
                      <h3 className="text-lg sm:text-2xl font-black text-primary font-serif tracking-tight flex items-center gap-2">
                        <SlidersHorizontal className="w-5 h-5 text-[#D4AF37] shrink-0" />
                        <span>{language === 'TA' ? 'விரைவு வரன் தேடல் வடிகட்டிகள்' : 'Quick Match Finder Filters'}</span>
                        <span className="text-xs sm:text-sm font-sans font-normal text-gray-500 hidden md:inline">
                          {language === 'TA' ? '(ஜாதகம், சமூகம் & இருப்பிடம்)' : '(Astrology, Community & Location)'}
                        </span>
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {/* Reset Filters CTA */}
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-gray-100 border border-gray-200 text-xs font-bold text-gray-600 hover:text-primary transition-all shadow-2xs group cursor-pointer"
                        title={language === 'TA' ? 'அனைத்து வடிகட்டிகளையும் மீட்டமை' : 'Reset all filter selections'}
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-gray-400 group-hover:rotate-180 transition-all duration-500" />
                        <span>{language === 'TA' ? 'மீட்டமை' : 'Reset Filters'}</span>
                      </button>

                      {/* Close Button */}
                      <button
                        type="button"
                        onClick={() => setIsFilterModalOpen(false)}
                        className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 flex items-center justify-center transition-all cursor-pointer font-bold text-sm"
                        title={language === 'TA' ? 'மூடுக' : 'Close'}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* 8 Premium Filter Cards Grid */}
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">

                    {/* 1. Looking For */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200">
                          <Heart className="w-3.5 h-3.5 fill-rose-600" />
                        </div>
                        <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                          {language === 'TA' ? 'நான் தேடுவது' : 'Looking For'}
                        </label>
                      </div>
                      <select
                        value={lookingFor}
                        onChange={(e) => setLookingFor(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-[#FFFDF9] text-gray-900 font-bold text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="ALL">{language === 'TA' ? 'அனைத்தும் (மணமகள் & மணமகன்)' : 'All (Brides & Grooms)'}</option>
                        <option value="BRIDE">{language === 'TA' ? 'மணமகள் (Bride)' : 'Bride'}</option>
                        <option value="GROOM">{language === 'TA' ? 'மணமகன் (Groom)' : 'Groom'}</option>
                      </select>
                    </div>

                    {/* 2. Age Limit with Real-Time Validation */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                            <Calendar className="w-3.5 h-3.5" />
                          </div>
                          <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                            {language === 'TA' ? 'வயது வரம்பு' : 'Age Limit'}
                          </label>
                        </div>
                        <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${isAgeInvalid ? 'bg-red-100 text-red-700 border border-red-300' : 'bg-primary/5 text-primary border border-primary/20'}`}>
                          {isAgeInvalid ? (language === 'TA' ? 'தவறு' : 'Invalid') : `${ageFrom} - ${ageTo} ${language === 'TA' ? 'வயது' : 'Yrs'}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={ageFrom}
                          onChange={(e) => setAgeFrom(e.target.value)}
                          className={`w-full h-11 px-2.5 rounded-xl border text-gray-900 font-bold text-xs sm:text-sm focus:outline-none transition-all cursor-pointer ${isAgeInvalid
                            ? 'border-red-400 bg-red-50/30 focus:border-red-500'
                            : 'border-gray-200 bg-[#FFFDF9] focus:border-primary focus:bg-white'
                            }`}
                          aria-label={language === 'TA' ? 'குறைந்தபட்ச வயது' : 'Minimum Age'}
                        >
                          {AGE_OPTIONS.map((a) => (
                            <option key={a} value={a}>
                              {a} {language === 'TA' ? 'வயது' : 'Yrs'}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs font-bold text-gray-400 shrink-0">
                          {language === 'TA' ? 'முதல்' : 'to'}
                        </span>
                        <select
                          value={ageTo}
                          onChange={(e) => setAgeTo(e.target.value)}
                          className={`w-full h-11 px-2.5 rounded-xl border text-gray-900 font-bold text-xs sm:text-sm focus:outline-none transition-all cursor-pointer ${isAgeInvalid
                            ? 'border-red-500 bg-red-50/50 text-red-900 focus:border-red-600'
                            : 'border-gray-200 bg-[#FFFDF9] focus:border-primary focus:bg-white'
                            }`}
                          aria-label={language === 'TA' ? 'அதிகபட்ச வயது' : 'Maximum Age'}
                        >
                          {AGE_OPTIONS.map((a) => (
                            <option key={a} value={a}>
                              {a} {language === 'TA' ? 'வயது' : 'Yrs'}
                            </option>
                          ))}
                        </select>
                      </div>
                      {isAgeInvalid && (
                        <p className="text-[10px] font-bold text-red-600 mt-1">
                          {language === 'TA' ? 'அதிகபட்ச வயது > குறைந்தபட்ச வயது' : 'Max age must be > min age'}
                        </p>
                      )}
                    </div>

                    {/* 3. Community / Caste */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                          {language === 'TA' ? 'சமூகம் / சாதி' : 'Community'}
                        </label>
                      </div>
                      <select
                        value={castePreference}
                        onChange={(e) => setCastePreference(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-[#FFFDF9] text-gray-900 font-bold text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Any">{language === 'TA' ? 'அனைத்து சமூகம் (All Tamil)' : 'All Tamil Communities (Any)'}</option>
                        <option value="No Caste">{language === 'TA' ? 'சாதி இல்லை (No Caste)' : 'No Caste'}</option>
                        <option value="Caste No Bar">{language === 'TA' ? 'சாதி தடையில்லை (Caste No Bar)' : 'Caste No Bar'}</option>
                        <option value="Kongu Vellalar Gounder">கொங்கு வேளாளர் கவுண்டர்</option>
                        <option value="Vanniyar">வன்னியர்</option>
                        <option value="Nadar">நாடார்</option>
                        <option value="Chettiar">செட்டியார்</option>
                        <option value="Mudaliar">முதலியார்</option>
                        <option value="Brahmin">பிராமணர்</option>
                        <option value="Pillai">பிள்ளை</option>
                        <option value="Thevar">தேவர் / முக்குலத்தோர்</option>
                        <option value="Naidu">நாயுடு</option>
                        <option value="Reddiar">ரெட்டியார்</option>
                        <option value="Viswakarma">விஸ்வகர்மா</option>
                        <option value="Yadav">யாதவர்</option>
                        <option value="AdiDravidar">ஆதி திராவிடர்</option>
                        <option value="Other">{language === 'TA' ? 'இதர தமிழ் சமூகம்' : 'Other Tamil Communities'}</option>
                      </select>
                    </div>

                    {/* 4. Area / Location Filter */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                          {language === 'TA' ? 'பகுதி / மாவட்டம்' : 'Area / District'}
                        </label>
                      </div>
                      <select
                        value={areaPreference}
                        onChange={(e) => setAreaPreference(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-[#FFFDF9] text-gray-900 font-bold text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Any">{language === 'TA' ? 'அனைத்து பகுதிகள் (All TN / Any)' : 'All Districts / Any'}</option>
                        <option value="Coimbatore">கோயம்புத்தூர் (Coimbatore)</option>
                        <option value="Erode">ஈரோடு (Erode)</option>
                        <option value="Tirupur">திருப்பூர் (Tirupur)</option>
                        <option value="Salem">சேலம் (Salem)</option>
                        <option value="Namakkal">நாமக்கல் (Namakkal)</option>
                        <option value="Karur">கரூர் (Karur)</option>
                        <option value="Dindigul">திண்டுக்கல் (Dindigul)</option>
                        <option value="Madurai">மதுரை (Madurai)</option>
                        <option value="Trichy">திருச்சி (Trichy)</option>
                        <option value="Chennai">சென்னை (Chennai)</option>
                        <option value="Dharmapuri">தர்மபுரி / கிருஷ்ணகிரி</option>
                        <option value="Thanjavur">தஞ்சாவூர் / டெல்டா</option>
                        <option value="Tirunelveli">திருநெல்வேலி / தென் தமிழகம்</option>
                        <option value="Bangalore">பெங்களூர் / கர்நாடகா</option>
                        <option value="Abroad">வெளிநாடு (NRI / Abroad)</option>
                        <option value="Other">இதர பகுதிகள்</option>
                      </select>
                    </div>

                    {/* 5. Financial Capacity in Plans Filter */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
                          <Building className="w-3.5 h-3.5" />
                        </div>
                        <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                          {language === 'TA' ? 'பொருளாதார நிலை' : 'Financial Status'}
                        </label>
                      </div>
                      <select
                        value={financialCapacity}
                        onChange={(e) => setFinancialCapacity(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-[#FFFDF9] text-gray-900 font-bold text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Any">{language === 'TA' ? 'அனைத்து நிலைகள்' : 'Any Status'}</option>
                        <option value="VVIP">VVIP</option>
                        <option value="VIP">VIP</option>
                        <option value="UPPER_MIDDLE">{language === 'TA' ? 'உயர் நடுத்தர குடும்பம்' : 'Upper Middle'}</option>
                        <option value="MIDDLE">{language === 'TA' ? 'நடுத்தர குடும்பம்' : 'Middle'}</option>
                        <option value="LOWER_MIDDLE">{language === 'TA' ? 'கீழ் நடுத்தர குடும்பம்' : 'Lower Middle'}</option>
                        <option value="ASSETS_50L_1CR">{language === 'TA' ? 'சொத்து: ரூ. 50L - 1 கோடி' : 'Assets: ₹50L - ₹1 Cr'}</option>
                        <option value="ASSETS_1CR_3CR">{language === 'TA' ? 'சொத்து: ரூ. 1 - 3 கோடி' : 'Assets: ₹1 - ₹3 Cr'}</option>
                        <option value="ASSETS_3CR_PLUS">{language === 'TA' ? 'சொத்து: ரூ. 3+ கோடி' : 'Assets: ₹3+ Cr'}</option>
                      </select>
                    </div>

                    {/* 6. Sutham or Ragu Kethu / Dosham Filter */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-6 h-6 rounded-lg bg-[#D4AF37]/20 text-primary flex items-center justify-center shrink-0 border border-[#D4AF37]/40">
                          <Compass className="w-3.5 h-3.5 text-[#D4AF37]" />
                        </div>
                        <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                          {language === 'TA' ? 'சுத்தம் / ராகு கேது' : 'Dosham Filter'}
                        </label>
                      </div>
                      <select
                        value={doshamPreference}
                        onChange={(e) => setDoshamPreference(e.target.value)}
                        className="w-full h-11 px-3 rounded-xl border border-gray-200 bg-[#FFFDF9] text-gray-900 font-bold text-xs sm:text-sm focus:border-primary focus:bg-white focus:outline-none transition-all cursor-pointer"
                      >
                        <option value="Any">{language === 'TA' ? 'அனைத்து ஜாதகம் (Any Horoscope)' : 'Any Horoscope'}</option>
                        <option value="SUTHAM">{language === 'TA' ? '🕊️ சுத்த ஜாதகம் (தோஷமில்லை)' : 'Sutham (No Dosham)'}</option>
                        <option value="RAGU_KETHU">{language === 'TA' ? '🪐 ராகு - கேது தோஷம்' : 'Rahu - Ketu Dosham'}</option>
                        <option value="SEVVAI">{language === 'TA' ? '🔴 செவ்வாய் தோஷம் (Manglik)' : 'Sevvai Dosham'}</option>
                        <option value="SEVVAI_RAGU_KETHU">{language === 'TA' ? '⚡ செவ்வாய் & ராகு-கேது இரண்டும்' : 'Sevvai & Rahu-Ketu Both'}</option>
                        <option value="NAGA">{language === 'TA' ? '🐍 நாக தோஷம்' : 'Naga Dosham'}</option>
                        <option value="OTHER">{language === 'TA' ? '🔮 இதர தோஷங்கள்' : 'Other Doshams'}</option>
                      </select>
                    </div>

                    {/* 7. Raasi (Zodiac Sign) Multi-Choice Filter */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between sm:col-span-2 lg:col-span-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 border border-indigo-200">
                            <Moon className="w-3.5 h-3.5" />
                          </div>
                          <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                            {language === 'TA' ? 'ராசி (பல தேர்வுகள் / Multi-Choice)' : 'Raasi (Multi-Choice)'}
                          </label>
                          {rasiPreference.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-black">
                              {rasiPreference.length}
                            </span>
                          )}
                        </div>
                        {rasiPreference.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setRasiPreference([])}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            {language === 'TA' ? 'அனைத்தையும் நீக்கு (Any)' : 'Clear (Any)'}
                          </button>
                        )}
                      </div>
                      <div className="max-h-36 overflow-y-auto p-2 rounded-xl border border-gray-200 bg-[#FFFDF9] flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRasiPreference([])}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${rasiPreference.length === 0
                            ? 'bg-primary text-white border-primary shadow-2xs'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                            }`}
                        >
                          {language === 'TA' ? 'அனைத்து ராசி (Any)' : 'All Zodiac Signs (Any)'}
                        </button>
                        {rasiOptions.map((r) => {
                          const isSelected = rasiPreference.includes(r.value);
                          return (
                            <button
                              key={r.value}
                              type="button"
                              onClick={() => toggleFilterRasi(r.value)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${isSelected
                                ? 'bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                                }`}
                            >
                              {language === 'TA' ? r.ta : r.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 8. Nakshatram (Birth Star) Multi-Choice Filter */}
                    <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-primary/15 hover:border-[#D4AF37] transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between sm:col-span-2 lg:col-span-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-300">
                            <Star className="w-3.5 h-3.5 fill-amber-500/20" />
                          </div>
                          <label className="text-xs font-black text-gray-700 uppercase tracking-wide">
                            {language === 'TA' ? 'நட்சத்திரம் (பல தேர்வுகள் / Multi-Choice)' : 'Nakshatram (Multi-Choice)'}
                          </label>
                          {nakshatraPreference.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-black">
                              {nakshatraPreference.length}
                            </span>
                          )}
                        </div>
                        {nakshatraPreference.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setNakshatraPreference([])}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            {language === 'TA' ? 'அனைத்தையும் நீக்கு (Any)' : 'Clear (Any)'}
                          </button>
                        )}
                      </div>
                      <div className="max-h-36 overflow-y-auto p-2 rounded-xl border border-gray-200 bg-[#FFFDF9] flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNakshatraPreference([])}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${nakshatraPreference.length === 0
                            ? 'bg-primary text-white border-primary shadow-2xs'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                            }`}
                        >
                          {rasiPreference.length > 0
                            ? (language === 'TA' ? `${rasiPreference.join(', ')} - அனைத்தும்` : `All Selected Raasi Stars`)
                            : (language === 'TA' ? 'அனைத்து நட்சத்திரம் (Any)' : 'All Stars (Any)')}
                        </button>
                        {availableNakshatras.map((n, nIdx) => {
                          const isSelected = nakshatraPreference.includes(n.value);
                          return (
                            <button
                              key={`${n.value}-${nIdx}`}
                              type="button"
                              onClick={() => toggleFilterNakshatra(n.value)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${isSelected
                                ? 'bg-[#D4AF37] text-gray-950 border-[#D4AF37] shadow-2xs'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                                }`}
                            >
                              {language === 'TA' ? n.ta : n.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Active Criteria Preview Bar */}
                  <div className="relative z-10 mt-4 sm:mt-5 p-2.5 sm:p-3 rounded-xl bg-white/80 border border-[#D4AF37]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 text-gray-600 flex-wrap font-medium">
                      <span className="font-bold text-primary flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{language === 'TA' ? 'தேர்வு:' : 'Active:'}</span>
                      </span>
                      <span className="bg-primary/5 text-primary px-2 py-0.5 rounded-md font-bold">
                        {lookingFor === 'BRIDE' ? (language === 'TA' ? 'மணமகள்' : 'Bride') : (language === 'TA' ? 'மணமகன்' : 'Groom')}
                      </span>
                      <span>•</span>
                      <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded-md font-bold">
                        {ageFrom} - {ageTo} {language === 'TA' ? 'வயது' : 'Yrs'}
                      </span>
                      {castePreference !== 'Any' && (
                        <>
                          <span>•</span>
                          <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded-md font-bold">{castePreference}</span>
                        </>
                      )}
                      {areaPreference !== 'Any' && (
                        <>
                          <span>•</span>
                          <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-bold">{areaPreference}</span>
                        </>
                      )}
                      {rasiPreference.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-md font-bold">ராசி: {rasiPreference.join(', ')}</span>
                        </>
                      )}
                      {nakshatraPreference.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md font-bold">நட்சத்திரம்: {nakshatraPreference.join(', ')}</span>
                        </>
                      )}
                    </div>

                    <span className="text-[11px] font-bold text-[#800020] uppercase tracking-wider">
                      100% Free Lifetime
                    </span>
                  </div>

                  {/* Search Matches CTA Button inside Filter Modal */}
                  <div className="relative z-10 pt-4 sm:pt-5 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsFilterModalOpen(false)}
                      className="w-full sm:w-auto px-6 h-13 sm:h-14 rounded-2xl border-2 border-gray-300 hover:border-gray-400 bg-white hover:bg-stone-50 text-gray-700 font-bold text-sm transition-all cursor-pointer"
                    >
                      {language === 'TA' ? 'மூடுக (Close)' : 'Close'}
                    </button>
                    {isAgeInvalid ? (
                      <button
                        type="button"
                        disabled
                        className="w-full flex-1 h-13 sm:h-14 bg-gray-200 text-gray-400 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 cursor-not-allowed border border-gray-300 select-none transition-all"
                        title={
                          language === 'TA'
                            ? 'அதிகபட்ச வயது குறைந்தபட்ச வயதை விட அதிகமாக இருக்க வேண்டும்'
                            : 'Max age should be higher than minimum age'
                        }
                      >
                        <Search className="w-4 h-4 text-gray-400" />
                        <span>{language === 'TA' ? 'பொருத்தமான வரன்களைக் காண்க' : 'Search Matching Profiles'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsFilterModalOpen(false);
                          handleSearchProfiles(true);
                        }}
                        disabled={isSearching}
                        className="w-full flex-1 h-13 sm:h-14 bg-gradient-to-r from-primary via-[#950026] to-primary hover:from-primary-light hover:to-primary text-white rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-xl hover:shadow-2xl transition-all hover:scale-[1.01] cursor-pointer border-2 border-[#D4AF37]/50 disabled:opacity-75"
                      >
                        {isSearching ? (
                          <>
                            <Loader2 className="w-5 h-5 text-[#D4AF37] animate-spin" />
                            <span>{language === 'TA' ? 'வரன்கள் தேடப்படுகிறது...' : 'Searching Matching Profiles...'}</span>
                          </>
                        ) : (
                          <>
                            <Search className="w-5 h-5 text-[#D4AF37]" />
                            <span>{language === 'TA' ? 'வடிகட்டிகளை உறுதிசெய்து வரன்களைக் காண்க' : 'Apply Filters & Find Matches'}</span>
                            <ArrowRight className="w-5 h-5 text-white" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3.5 MATCHING PROFILES SECTION (FILTER RESULTS) */}
        <section id="matching-results" className="pt-2 pb-8 sm:pt-3 sm:pb-10 md:pt-4 md:pb-12 bg-[#FFFDF9] border-b border-primary/10">
          <div className="container-fluid px-3 px-sm-4 px-lg-5">

            {/* Section Header */}
            <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center mb-5 sm:mb-6">
              {!isLoggedIn ? (
                <div className="mb-3 sm:mb-4 flex justify-center relative z-10">
                  <button
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setIsProfileDrawerOpen(true)}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3 sm:px-9 sm:py-3.5 rounded-full bg-primary hover:bg-primary-light text-white font-black text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer border-2 border-[#D4AF37]/70"
                  >
                    <LogIn className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37] shrink-0" />
                    <span className="leading-none">{language === 'TA' ? 'உள்நுழைக / புதிய பதிவு' : 'Log In / Sign Up'}</span>
                  </button>
                </div>
              ) : (
                <div className="mb-3 w-full flex flex-col items-center justify-center text-center gap-2.5 relative z-10">
                  <Link
                    href="/register?new=true"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3 sm:px-9 sm:py-3.5 rounded-full bg-primary hover:bg-primary-light text-white font-black text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all cursor-pointer border-2 border-[#D4AF37]/70"
                  >
                    <PlusCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37] shrink-0" />
                    <span className="leading-none">{language === 'TA' ? 'புதிய வரன் பதிவு செய்க' : 'Register New Profile'}</span>
                  </Link>
                  <div className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>{language === 'TA' ? 'நேரடி வரன் பொருத்தம்' : 'Direct Matching Candidates'}</span>
                  </div>
                </div>
              )}
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-primary font-serif leading-tight">
                {!isLoggedIn
                  ? (language === 'TA' ? '🌸 மாதிரி வரன்' : '🌸 Sample Profiles')
                  : (language === 'TA' ? '🌸 பொருத்தமான வரன்கள்' : '🌸 Matching Profiles')}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-1.5 max-w-xl mx-auto">
                {!isLoggedIn ? (
                  language === 'TA'
                    ? 'உள்நுழைவதற்கு முன் மாதிரி வரன்கள் மட்டுமே காட்டப்படும். சரிபார்க்கப்பட்ட உண்மையான வரன்களைக் காண பதிவாளர் விவரத்தில் உள்நுழையவும்.'
                    : 'Only dummy preview profiles are shown before login. Please log in to Pathivalar Vivaram to view real verified profiles.'
                ) : (
                  <>
                    {activeDecisionTab === 'NEW' && (
                      language === 'TA'
                        ? `உங்கள் தேடலுக்கு ஏற்ற ${newProfiles.length} புதிய வரன்கள் கீழே பட்டியலிடப்பட்டுள்ளன.`
                        : `Found ${newProfiles.length} new matching profiles matching your preferences.`
                    )}
                    {activeDecisionTab === 'SHORTLISTED' && (
                      language === 'TA'
                        ? `நீங்கள் விருப்பப்பட்டியலில் (Shortlisted) சேர்த்த ${shortlistedProfiles.length} வரன்கள்.`
                        : `You have shortlisted ${shortlistedProfiles.length} candidate profiles.`
                    )}
                    {activeDecisionTab === 'HOLD' && (
                      language === 'TA'
                        ? `நீங்கள் பரிசீலனையில் (On Hold) வைத்துள்ள ${holdProfiles.length} வரன்கள்.`
                        : `You have kept ${holdProfiles.length} candidate profiles on hold.`
                    )}
                    {(activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') && (
                      language === 'TA'
                        ? `நீங்கள் ஏற்கனவே பார்த்த ${seenProfiles.length} வரன்கள் கீழே பட்டியலிடப்பட்டுள்ளன (மீண்டும் தேவைப்பட்டால் மறுபரிசீலனை செய்யலாம்).`
                        : `Here are ${seenProfiles.length} profiles you have already viewed (can be reviewed anytime).`
                    )}
                  </>
                )}
              </p>
            </div>

            {/* Interactive Decision Filter Tabs & Already-Seen Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-white p-2.5 sm:p-3 rounded-2xl border border-primary/20 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {/* 1. New Matches */}
                <button
                  type="button"
                  onClick={() => setActiveDecisionTab('NEW')}
                  className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeDecisionTab === 'NEW'
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-stone-50 text-gray-700 hover:bg-stone-100 hover:text-primary'
                    }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{language === 'TA' ? 'புதிய வரன்கள்' : 'New Matches'}</span>
                  <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-black">
                    {newProfiles.length}
                  </span>
                </button>

                {/* 2. Shortlisted / Approved */}
                <button
                  type="button"
                  onClick={() => setActiveDecisionTab('SHORTLISTED')}
                  className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeDecisionTab === 'SHORTLISTED'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                >
                  <Heart className="w-3.5 h-3.5 fill-current text-rose-300" />
                  <span>{language === 'TA' ? 'விருப்பமானவை (Shortlist)' : 'Shortlisted'}</span>
                  {shortlistedProfiles.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-black">
                      {shortlistedProfiles.length}
                    </span>
                  )}
                </button>

                {/* 3. On Hold */}
                <button
                  type="button"
                  onClick={() => setActiveDecisionTab('HOLD')}
                  className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeDecisionTab === 'HOLD'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                >
                  <Clock className="w-3.5 h-3.5 text-amber-300" />
                  <span>{language === 'TA' ? 'பரிசீலனையில் (Hold)' : 'On Hold'}</span>
                  {holdProfiles.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-black">
                      {holdProfiles.length}
                    </span>
                  )}
                </button>

                {/* 4. பார்க்கப்பட்டவை (Seen / Reviewed) */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveDecisionTab('SEEN');
                    setShowSeenProfiles(false);
                    setShowSeenProfiles(true);
                  }}
                  className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED'
                    ? 'bg-gray-800 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  title={language === 'TA' ? 'ஏற்கனவே பார்த்த வரன்களை மறுபரிசீலனை செய்ய' : 'Review profiles you have already viewed'}
                >
                  <Eye className="w-3.5 h-3.5 text-gray-400" />
                  <span>{language === 'TA' ? 'பார்க்கப்பட்டவை' : 'Seen / Viewed'}</span>
                  {seenProfiles.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20 font-black">
                      {seenProfiles.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Right: Viewer Caste Visibility Toggle + Filter Action Button */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {isLoggedIn && (
                  <div className="inline-flex rounded-xl bg-primary/5 p-1 border border-primary/15">
                    <button
                      type="button"
                      onClick={() => setViewerCasteMode('MY_CASTE')}
                      className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewerCasteMode === 'MY_CASTE'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-gray-700 hover:text-primary'
                        }`}
                    >
                      {language === 'TA' ? 'என் சாதி மட்டும்' : 'View My Caste Only'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewerCasteMode('ALL_CASTE')}
                      className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewerCasteMode === 'ALL_CASTE'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-gray-700 hover:text-primary'
                        }`}
                    >
                      {language === 'TA' ? 'அனைத்து சாதிகள்' : 'All Castes'}
                    </button>
                  </div>
                )}

                {/* Notification / Request List Bell Button near Filter */}
                <button
                  type="button"
                  onClick={() => setIsNotificationDrawerOpen(true)}
                  className="relative p-2 sm:p-2.5 rounded-full bg-primary/5 hover:bg-primary/10 border border-primary/20 text-primary transition-all shrink-0 cursor-pointer"
                  title={language === 'TA' ? 'அறிவிப்புகள் மற்றும் கோரிக்கைகள்' : 'Notifications & Requests'}
                >
                  <Bell className="w-4 h-4 text-primary" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-rose-600 text-white text-[9px] sm:text-[10px] font-black flex items-center justify-center animate-pulse shadow-xs">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {/* Filter Button inside this box */}
                <button
                  type="button"
                  onClick={() => setIsFilterModalOpen(true)}
                  className={`px-3.5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-1.5 border-2 shadow-2xs hover:shadow-xs ${activeFilterCount > 0
                    ? 'bg-amber-50 text-primary border-[#D4AF37] hover:bg-amber-100'
                    : 'bg-white hover:bg-stone-50 text-gray-800 border-primary/25 hover:border-primary'
                    }`}
                  title={language === 'TA' ? 'வடிகட்டிகளை மாற்ற கிளிக் செய்க' : 'Change search filters'}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D4AF37]" />
                  <span>{language === 'TA' ? 'வடிகட்டி' : 'Filter'}</span>
                  {activeFilterCount > 0 ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-black">
                      {activeFilterCount}
                    </span>
                  ) : (
                    <span className="text-xs text-primary/70 font-semibold">(8)</span>
                  )}
                </button>
              </div>
            </div>

            {/* Loading State */}
            {isSearching && (
              <div className="py-4">
                <MatchCardsGridSkeleton count={6} />
              </div>
            )}

            {/* SEEN TAB: Hidden by Default Toggle */}
            {!isSearching && (activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') && seenProfiles.length > 0 && !showSeenProfiles && (
              <div className="max-w-lg mx-auto bg-white rounded-3xl p-6 sm:p-8 text-center border-2 border-gray-200 shadow-sm space-y-4">
                <div className="w-14 h-14 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center mx-auto">
                  <EyeOff className="w-7 h-7" />
                </div>
                <h4 className="font-serif font-black text-lg text-gray-900">
                  {language === 'TA' ? 'ஏற்கனவே பார்த்த வரன்கள் மறைக்கப்பட்டுள்ளன' : 'Already Seen Profiles Are Hidden'}
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {language === 'TA'
                    ? `பார்க்கப்பட்டவை பட்டியலில் உள்ள ${seenProfiles.length} வரன்கள் இயல்பாக மறைக்கப்பட்டுள்ளன. தேவைப்பட்டால் கீழே உள்ள பட்டனை கிளிக் செய்து காணலாம்.`
                    : `${seenProfiles.length} already seen profiles are hidden by default. Click below if you want to review them.`}
                </p>
                <button
                  type="button"
                  onClick={() => setShowSeenProfiles(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-light text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {language === 'TA'
                      ? `பார்த்த வரன்களைக் காண்க (${seenProfiles.length})`
                      : `Show Seen Profiles (${seenProfiles.length})`}
                  </span>
                </button>
              </div>
            )}

            {!isSearching && (activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') && seenProfiles.length > 0 && showSeenProfiles && (
              <div className="mb-4 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowSeenProfiles(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 text-xs font-bold transition-all cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{language === 'TA' ? 'பார்த்த வரன்களை மறைக்க' : 'Hide Seen Profiles'}</span>
                </button>
              </div>
            )}

            {/* RESULTS: Grouped by Dosham View */}
            {!isSearching && !((activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') && !showSeenProfiles) && isGroupedByDosham && selectedDoshamGroup === 'ALL' && groupedProfilesByDosham.length > 0 && (
              <div className="space-y-8">
                {groupedProfilesByDosham.map(({ group, profiles }) => (
                  <div key={group.key} className="space-y-4 bg-white/70 p-4 sm:p-5 rounded-3xl border border-[#D4AF37]/30 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/80 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{group.icon}</span>
                        <div>
                          <h4 className="font-serif font-black text-base sm:text-lg text-primary flex items-center gap-2">
                            <span>{language === 'TA' ? group.labelTa : group.labelEn}</span>
                            <span className="text-xs font-mono font-black px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                              {profiles.length} {language === 'TA' ? 'வரன்கள்' : 'Matches'}
                            </span>
                          </h4>
                          <p className="text-xs text-gray-500 font-medium">
                            {language === 'TA' ? group.descriptionTa : group.descriptionEn}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="row g-3 g-md-4">
                      {profiles.map((p: any, idx: number) => (
                        <div key={p.id || p.displayId || idx} className="col-12 col-md-6 col-lg-4 col-xxl-3 d-flex min-w-0">
                          <div className="w-100 min-w-0">{renderCandidateCard(p)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* RESULTS: Standard Grid View */}
            {!isSearching && !((activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') && !showSeenProfiles) && (!isGroupedByDosham || selectedDoshamGroup !== 'ALL') && finalFilteredProfiles.length > 0 && (
              <div className="row g-3 g-md-4">
                {finalFilteredProfiles.map((p: any, idx: number) => (
                  <div key={p.id || p.displayId || idx} className="col-12 col-md-6 col-lg-4 col-xxl-3 d-flex min-w-0">
                    <div className="w-100 min-w-0">{renderCandidateCard(p)}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty State for specific Dosham selection */}
            {!isSearching && displayedProfiles.length > 0 && finalFilteredProfiles.length === 0 && (
              <div className="max-w-md mx-auto bg-white rounded-3xl p-6 text-center border border-primary/20 shadow-xs space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto text-xl">
                  {DOSHAM_GROUPS.find((g) => g.key === selectedDoshamGroup)?.icon || '🕊️'}
                </div>
                <h4 className="font-bold text-base text-gray-900">
                  {language === 'TA' ? 'இந்த தோஷப் பிரிவில் வரன்கள் இல்லை' : 'No Profiles in this Dosham Category'}
                </h4>
                <p className="text-xs text-gray-500">
                  {language === 'TA'
                    ? 'தேர்ந்தெடுக்கப்பட்ட தோஷத்தில் வரன்கள் இல்லை. அனைத்து வரன்களையும் காண "அனைத்தும்" என்பதைத் தேர்ந்தெடுக்கவும்.'
                    : 'No matches found under this dosham. Click All Horoscopes to view all candidates.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedDoshamGroup('ALL')}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-light transition-all cursor-pointer"
                >
                  {language === 'TA' ? 'அனைத்து ஜாதகங்களையும் காண்க' : 'View All Horoscopes'}
                </button>
              </div>
            )}

            {/* Empty State */}
            {!isSearching && displayedProfiles.length === 0 && (
              <div className="max-w-lg mx-auto bg-white rounded-3xl p-6 sm:p-8 text-center border-2 border-primary/20 shadow-md space-y-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                  {activeDecisionTab === 'SHORTLISTED' ? (
                    <Heart className="w-7 h-7 text-rose-500" />
                  ) : activeDecisionTab === 'HOLD' ? (
                    <Clock className="w-7 h-7 text-amber-500" />
                  ) : (activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED') ? (
                    <Eye className="w-7 h-7 text-gray-500" />
                  ) : (
                    <Search className="w-7 h-7 text-[#D4AF37]" />
                  )}
                </div>
                <h3 className="font-serif font-black text-lg sm:text-xl text-primary">
                  {activeDecisionTab === 'SHORTLISTED'
                    ? (language === 'TA' ? 'விருப்பப்பட்டியலில் வரன்கள் இல்லை' : 'No Shortlisted Profiles Yet')
                    : activeDecisionTab === 'HOLD'
                      ? (language === 'TA' ? 'பரிசீலனையில் (Hold) வரன்கள் இல்லை' : 'No Profiles On Hold')
                      : (activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED')
                        ? (language === 'TA' ? 'பார்க்கப்பட்ட வரன்கள் எதுவும் இல்லை' : 'No Seen Profiles')
                        : (language === 'TA' ? 'புதிய வரன்கள் எதுவும் கிடைக்கவில்லை' : 'No New Matching Profiles Found')}
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {activeDecisionTab === 'SHORTLISTED'
                    ? (language === 'TA'
                      ? 'வரன் அட்டைகளில் உள்ள "விருப்பம் (Shortlist)" பொத்தானை அழுத்தி உங்களுக்குப் பிடித்த வரன்களை இங்கே சேமிக்கலாம்.'
                      : 'Click the "Shortlist" button on any candidate card to save profiles you like here.')
                    : activeDecisionTab === 'HOLD'
                      ? (language === 'TA'
                        ? 'முடிவெடுக்க கூடுதல் அவகாசம் தேவைப்படும் வரன்களை "Hold" செய்து இங்கே வைக்கலாம்.'
                        : 'Mark profiles as "Hold" to keep them organized here while deciding.')
                      : (activeDecisionTab === 'SEEN' || (activeDecisionTab as any) === 'REMOVED')
                        ? (language === 'TA'
                          ? 'நீங்கள் திறந்து பார்த்த வரன்கள் அனைத்தும் தானாகவே இங்கே சேமிக்கப்படும். தேவைப்படும்போது அவற்றை மறுபரிசீலனை செய்யலாம்.'
                          : 'Profiles you view or mark will appear here. You can review or restore them anytime.')
                        : (language === 'TA'
                          ? (seenProfiles.length > 0
                            ? `ஏற்கனவே பார்த்த ${seenProfiles.length} வரன்கள் "பார்க்கப்பட்டது" பட்டனுக்குள் உள்ளன. அவற்றை மறுபரிசீலனை செய்ய "பார்க்கப்பட்டது" என்பதை கிளிக் செய்யவும்.`
                            : 'நீங்கள் குறிப்பிட்ட வடிகட்டிகளுக்கு தற்போது புதிய வரன்கள் இல்லை. தயவுசெய்து வடிகட்டிகளை தளர்த்தி மீண்டும் தேடவும்.')
                          : (seenProfiles.length > 0
                            ? `${seenProfiles.length} profiles have already been viewed. Click the "Seen" tab above to review them.`
                            : 'No new active profiles match current filters. Please adjust filters.'))}
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  {activeDecisionTab !== 'NEW' ? (
                    <button
                      type="button"
                      onClick={() => setActiveDecisionTab('NEW')}
                      className="px-4 py-2 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-light transition-all cursor-pointer shadow-xs"
                    >
                      {language === 'TA' ? 'புதிய வரன்களுக்குச் செல்க' : 'Go to New Matches'}
                    </button>
                  ) : (
                    <>
                      {seenProfiles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveDecisionTab('SEEN')}
                          className="px-4 py-2 rounded-full bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 transition-all cursor-pointer border border-blue-200 flex items-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>{language === 'TA' ? `பார்த்த வரன்களைக் காண்க (${seenProfiles.length})` : `View Seen Profiles (${seenProfiles.length})`}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition-all cursor-pointer border border-primary/20"
                      >
                        {language === 'TA' ? 'வடிகட்டிகளை மீட்டமைக்க' : 'Reset Filters'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

          </div>
        </section>

        {/* 4. HOW IT WORKS */}
        <section id="how-it-works" className="py-8 sm:py-14 md:py-18 bg-gradient-to-b from-[#FAF6F0] via-white to-[#FAF6F0] border-y border-primary/15">
          <div className="container-fluid px-3 px-sm-4 px-lg-5">
            <div className="text-center w-full mx-auto mb-5 sm:mb-8">
              <h2 className="text-base sm:text-xl md:text-2xl font-extrabold text-primary font-serif">
                {language === 'TA' ? 'எப்படி செயல்படுகிறது நம்ம மேட்ரிமோனி?' : 'How Namma Matrimony Works'}
              </h2>
            </div>

            <div className="row g-3 g-md-4">
              {/* Step 1 */}
              <div className="col-12 col-md-4 d-flex">
                <div className="w-100 bg-gradient-to-br from-[#7A001E] via-[#8A0022] to-[#5A0014] p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/60 hover:border-[#D4AF37] shadow-lg hover:shadow-2xl transition-all text-center space-y-3 sm:space-y-4 group">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-white text-[#7A001E] shadow-md border-2 border-[#D4AF37] flex items-center justify-center font-black text-lg sm:text-xl md:text-2xl mx-auto group-hover:scale-105 transition-transform">
                    1
                  </div>
                  <h3 className="text-base sm:text-lg md:text-xl font-black text-white font-serif">
                    {language === 'TA' ? '1. சுயவிவரப் பதிவு' : '1. Profile Registration'}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed font-medium px-1 sm:px-2">
                    {language === 'TA'
                      ? 'உங்கள் அடிப்படை விவரங்கள், குடும்பம், கல்வி, பணி மற்றும் ஜாதகக் கட்டங்களை 4 எளிய படிகளில் பதிவு செய்யவும்.'
                      : 'Submit your personal details, family, career, and South Indian 12-house horoscope chart in 4 simple steps.'}
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="col-12 col-md-4 d-flex">
                <div className="w-100 bg-gradient-to-br from-[#7A001E] via-[#8A0022] to-[#5A0014] p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/60 hover:border-[#D4AF37] shadow-lg hover:shadow-2xl transition-all text-center space-y-3 sm:space-y-4 group">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-white text-[#7A001E] shadow-md border-2 border-[#D4AF37] flex items-center justify-center font-black text-lg sm:text-xl md:text-2xl mx-auto group-hover:scale-105 transition-transform">
                    2
                  </div>
                  <h3 className="text-base sm:text-lg md:text-xl font-black text-white font-serif">
                    {language === 'TA' ? '2. சரிபார்த்தல் & வரன் பொருத்தம்' : '2. Verify & Match'}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed font-medium px-1 sm:px-2">
                    {language === 'TA'
                      ? 'உண்மையான சுயவிவரங்கள் சரிபார்க்கப்பட்டு, சரியான பொருந்தும் வரன்களை தேர்ந்தெடுக்கலாம்.'
                      : 'Profiles are verified so you can choose the right matching partners.'}
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="col-12 col-md-4 d-flex">
                <div className="w-100 bg-gradient-to-br from-[#7A001E] via-[#8A0022] to-[#5A0014] p-5 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/60 hover:border-[#D4AF37] shadow-lg hover:shadow-2xl transition-all text-center space-y-3 sm:space-y-4 group">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-xl sm:rounded-2xl bg-white text-[#7A001E] shadow-md border-2 border-[#D4AF37] flex items-center justify-center font-black text-lg sm:text-xl md:text-2xl mx-auto group-hover:scale-105 transition-transform">
                    3
                  </div>
                  <h3 className="text-base sm:text-lg md:text-xl font-black text-white font-serif">
                    {language === 'TA' ? '3. குடும்பத்தினர் நேரடி தொடர்பு' : '3. Direct Family Connect'}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed font-medium px-1 sm:px-2">
                    {language === 'TA'
                      ? 'நேரடியாக குடும்பத்தினருடன் பேசி சுபமாக திருமணத்தை முடிவு செய்யலாம்.'
                      : 'Connect directly with prospective families with complete transparency and trust.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. KEY ADVANTAGES */}
        <section id="features" className="py-8 sm:py-14 md:py-18 bg-[#FFFDF9]">
          <div className="container-fluid px-3 px-sm-4 px-lg-5">
            <div className="text-center w-full mx-auto mb-5 sm:mb-8">
              <h2 className="text-base sm:text-xl md:text-2xl font-extrabold text-primary font-serif">
                {language === 'TA' ? 'ஏன் நம்ம மேட்ரிமோனியை தேர்ந்தெடுக்க வேண்டும்?' : 'Why Choose Namma Matrimony'}
              </h2>
            </div>

            <div className="row g-3 g-md-4">
              {BRANDING.features.map((feat, idx) => (
                <div key={idx} className="col-12 col-sm-6 col-md-4 d-flex">
                  <div className="w-100 bg-gradient-to-br from-[#7A001E] via-[#8A0022] to-[#5A0014] p-5 sm:p-6 rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/50 shadow-lg hover:shadow-xl transition-all space-y-2.5 sm:space-y-3 text-white">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-[#D4AF37]">
                      {idx === 0 && <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-300" />}
                      {idx === 1 && <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37]" />}
                      {idx === 2 && <Lock className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37]" />}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white font-serif">
                      {language === 'TA' ? feat.titleTa : feat.titleEn}
                    </h3>
                    <p className="text-xs text-amber-50/90 leading-relaxed font-medium">
                      {language === 'TA' ? feat.descTa : feat.descEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. CLEAN COMMUNITY FOOTER */}
        <footer className="mt-auto bg-white border-t border-primary/10 py-8 sm:py-10">
          <div className="container-fluid px-3 px-sm-4 px-lg-5 text-center space-y-4">
            <div className="flex justify-center">
              <BrandLogo size="md" />
            </div>

            <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed px-2">
              {language === 'TA'
                ? `${BRANDING.taglineTamil} • ${BRANDING.subTaglineTamil}`
                : `${BRANDING.tagline} • ${BRANDING.subTagline}`}
            </p>

            <div className="pt-4 sm:pt-6 border-t border-gray-100 text-xs text-gray-400 px-2 leading-relaxed">
              <p>
                © {new Date().getFullYear()} {BRANDING.brandName}.{' '}
                {language === 'TA'
                  ? 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.'
                  : 'All rights reserved.'}
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Slide-over Profile Drawer from the Right */}
      <ProfileDrawer
        isOpen={isProfileDrawerOpen}
        onClose={() => {
          setIsProfileDrawerOpen(false);
          checkLoginState();
          handleSearchProfiles(false);
        }}
      />

      {/* Full Biodata Modal Overlay */}
      {selectedProfileForModal && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm overflow-y-auto p-2 sm:p-4 flex items-start justify-center print:static print:bg-white print:p-0 print:overflow-visible"
          onClick={() => setSelectedProfileForModal(null)}
        >
          <div
            className="relative max-w-4xl w-full my-4 sm:my-8 bg-white rounded-3xl shadow-2xl overflow-hidden print:my-0 print:shadow-none print:rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            {!isLoggedIn && (
              <div className="bg-amber-50 px-4 py-2.5 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
                <span className="text-amber-900 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#800020] shrink-0" />
                  <span>
                    {language === 'TA'
                      ? 'இது மாதிரி வரன் விவரம் (Demo Profile). சரிபார்க்கப்பட்ட உண்மையான வரன்களைக் காண பதிவாளர் விவரத்தில் உள்நுழையவும்.'
                      : 'This is a sample preview profile. Log in to Pathivalar Vivaram to view real verified profiles.'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProfileForModal(null);
                    setIsProfileDrawerOpen(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-primary hover:bg-primary-light text-white font-bold text-xs cursor-pointer shadow-2xs"
                >
                  {language === 'TA' ? 'உள்நுழைக (Login)' : 'Login'}
                </button>
              </div>
            )}

            <AkshayamProfileView
              profile={selectedProfileForModal}
              language={language}
              onBack={() => setSelectedProfileForModal(null)}
            />
          </div>
        </div>
      )}

      {/* Floating Toast Notification with Undo Action */}
      {toastNotification && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] bg-gray-950/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold border border-[#D4AF37]/60 animate-in fade-in slide-in-from-bottom-5 duration-200 max-w-md w-[92vw] sm:w-auto">
          <span className="flex-1 leading-snug">{toastNotification.message}</span>
          {toastNotification.undoKey && (
            <button
              type="button"
              onClick={() => {
                const target = matchingProfiles.find((x) => getProfileKey(x) === toastNotification.undoKey);
                if (target) {
                  handleUpdateDecision(target, null);
                } else {
                  setProfileDecisions((prev) => {
                    const updated = { ...prev };
                    if (updated[toastNotification.undoKey!]) {
                      delete updated[toastNotification.undoKey!].status;
                      savePathivalarDecisions(updated);
                    }
                    return updated;
                  });
                }
                setToastNotification(null);
              }}
              className="px-3 py-1 rounded-lg bg-[#D4AF37] hover:bg-amber-400 text-gray-950 font-black text-xs transition-all cursor-pointer shrink-0 shadow-xs"
            >
              {language === 'TA' ? 'மீட்டெடு (Undo)' : 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setToastNotification(null)}
            className="text-gray-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 9. DATA ACCESS REQUEST MODAL */}
      {dataRequestTarget && (
        <DataRequestModal
          isOpen={isDataRequestModalOpen}
          onClose={() => {
            setIsDataRequestModalOpen(false);
            setDataRequestTarget(null);
          }}
          targetProfile={dataRequestTarget}
          language={language}
          onRequestSent={() => {
            checkUnreadNotifications();
          }}
        />
      )}

      {/* 10. NOTIFICATION DRAWER (View Received and Sent Requests) */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => {
          setIsNotificationDrawerOpen(false);
          checkUnreadNotifications();
        }}
        userMobile={typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') || undefined : undefined}
        language={language}
        onActionComplete={() => {
          checkUnreadNotifications();
        }}
      />
    </div>
  );
}