'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Eye, EyeOff, CheckCircle2, ShieldCheck, Sparkles, AlertCircle, FileText, ArrowLeft, Phone, Lock, LogIn, UserPlus, LogOut, User } from 'lucide-react';
import { FileUpload } from '../FileUpload';
import { HouseData } from '../JathagamChart';
import { rasiOptions, nakshatraByRasi, allNakshatras } from '@/frontend/utils/astrology';
import { activatePathivalarSession, clearActivePathivalarSession } from '@/frontend/utils/pathivalarSession';
import { formTranslations } from '@/frontend/utils/formTranslations';
import { RELIGION_OPTIONS, CASTE_OPTIONS, SUB_CASTE_OPTIONS, translateTerm, HEIGHT_OPTIONS } from '@/constants/demographics';
import {
  DEFAULT_CASTE_KOOTTAM_MAP,
  getKoottamsForCaste,
  getKoottamFieldLabel,
  formatKoottamLabel,
  CasteKoottamConfig,
} from '@/constants/casteKoottam';

const step1Schema = z.object({
  // Contact & Demographics
  whatsappNumber: z.string().nullish().default(''),
  username: z.string().nullish(),
  secondaryMobile: z.string().nullish(),
  email: z.string().email('Invalid email').nullish().or(z.literal('')),
  password: z.string().nullish(),
  confirmPassword: z.string().nullish(),
  hideMobile: z.boolean().default(false),
  hideAddress: z.boolean().default(false),
  hidePhoto: z.boolean().default(false),

  // Demographics
  profileFor: z.string().default('SON'),
  fullName: z.string().min(2, 'Name is required'),
  gender: z.enum(['MALE', 'FEMALE', 'TRANSGENDER']).default('MALE'),
  dob: z.string().min(1, 'Date of birth is required'),
  birthTime: z.string().nullish(),
  birthPlace: z.string().nullish(),
  country: z.string().default('India'),
  state: z.string().default('Tamil Nadu'),
  city: z.string().min(1, 'City is required'),
  address: z.string().min(1, 'Address is required'),
  locationLandmark: z.string().nullish(),

  // Community
  religion: z.string().default('Hindu'),
  caste: z.string().min(1, 'Caste is required'),
  subCaste: z.string().nullish(),
  koottam: z.string().nullish(),
  customKoottam: z.string().nullish(),

  // Physical Attributes
  heightCm: z.coerce.number().min(100).max(250).default(165),
  weightKg: z.coerce.number().nullish(),
  physicalCondition: z.string().nullish().default('NORMAL'),
  complexion: z.string().nullish().default(''),
  motherTongue: z.string().nullish().default(''),

  // Marital Status
  maritalStatus: z.enum(['NEVER_MARRIED', 'DIVORCED', 'WIDOWED', 'AWAITING_DIVORCE']).default('NEVER_MARRIED'),
  marriageYear: z.string().nullish(),
  divorceYear: z.string().nullish(),
  haveChildren: z.boolean().default(false),
  childrenCount: z.coerce.number().nullish(),
  childrenDependency: z.enum(['DEPENDENT', 'NOT_DEPENDENT']).nullish().default('DEPENDENT'),
  childrenDetails: z.string().nullish(),

  // Habits
  familyStatus: z.string().nullish().default(''),
  foodHabit: z.string().nullish().default(''),
  smokingHabit: z.string().nullish().default(''),
  drinkingHabit: z.string().nullish().default(''),

  // Astrology
  rasi: z.string().nullish(),
  nakshatram: z.string().nullish(),
  poruthaNakshatram: z.array(z.string()).default([]),
  doshams: z.array(z.string()).default([]),
  dasaPlanet: z.string().nullish(),
  dasaYears: z.coerce.number().nullish(),
  dasaMonths: z.coerce.number().nullish(),
  dasaDays: z.coerce.number().nullish(),

  // Dynamic Education
  educationList: z.array(
    z.object({
      level: z.string().min(1, 'Level required'),
      degree: z.string().min(1, 'Degree required'),
      institution: z.string().nullish(),
    })
  ).default([{ level: 'UG', degree: 'B.E / B.Tech', institution: '' }]),

  // Documents
  photoUrl: z.string().nullish(),
  horoscopeUrl: z.string().nullish(),
  idProofUrl: z.string().nullish(),
  casteCertificateUrl: z.string().nullish(),
}).refine((data) => {
  if (data.password && data.confirmPassword && data.password !== data.confirmPassword) {
    return false;
  }
  return true;
}, {
  message: 'கடவுச்சொல் பொருந்தவில்லை (Passwords do not match)',
  path: ['confirmPassword'],
});

type Step1FormValues = z.infer<typeof step1Schema>;

export function Step1PersonalInfo({
  onNext,
  language = 'TA',
  initialData,
  onGenderChange,
  onDraftChange,
}: {
  onNext: (data: Step1FormValues) => void;
  language?: 'TA' | 'EN';
  initialData?: any;
  onGenderChange?: (gender: string) => void;
  onDraftChange?: (data: any) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [selectedRasi, setSelectedRasi] = useState<string>(initialData?.rasi || '');
  const [isExtractingOcr, setIsExtractingOcr] = useState(false);
  const [rasiHouses, setRasiHouses] = useState<HouseData[]>([]);
  const [amsamHouses, setAmsamHouses] = useState<HouseData[]>([]);

  // Pathivalar Vivaram Authentication State (User must be logged in to register a varan)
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

  // Login form state
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup form state
  const [signupMobile, setSignupMobile] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');

  // Dynamic Caste-Koottam Configuration (synced with admin settings)
  const [casteKoottamConfig, setCasteKoottamConfig] = useState<CasteKoottamConfig>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('namma_caste_koottam_config');
        if (cached) {
          return { ...DEFAULT_CASTE_KOOTTAM_MAP, ...JSON.parse(cached) };
        }
      } catch (e) {
        // ignore
      }
    }
    return DEFAULT_CASTE_KOOTTAM_MAP;
  });

  useEffect(() => {
    let isMounted = true;
    async function fetchAdminCasteKoottams() {
      try {
        const res = await fetch('/api/admin/caste-koottam');
        const data = await res.json();
        if (data.success && data.config && isMounted) {
          setCasteKoottamConfig(data.config);
          try {
            localStorage.setItem('namma_caste_koottam_config', JSON.stringify(data.config));
          } catch (e) {
            // ignore
          }
        }
      } catch (err) {
        console.warn('Could not load remote caste-koottam list, using defaults', err);
      }
    }
    fetchAdminCasteKoottams();
    return () => {
      isMounted = false;
    };
  }, []);

  const t = formTranslations[language];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    control,
    formState: { errors },
    reset,
  } = useForm<Step1FormValues>({
    resolver: zodResolver(step1Schema) as any,
    defaultValues: {
      whatsappNumber: initialData?.whatsappNumber || (typeof window !== 'undefined' ? localStorage.getItem('namma_user_mobile') || '' : ''),
      username: initialData?.username || (typeof window !== 'undefined' ? localStorage.getItem('namma_thanivivaram_username') || localStorage.getItem('namma_user_name') || '' : ''),
      secondaryMobile: initialData?.secondaryMobile || '',
      email: initialData?.email || '',
      password: initialData?.password || '',
      confirmPassword: initialData?.confirmPassword || '',
      hideMobile: initialData?.hideMobile ?? false,
      hideAddress: initialData?.hideAddress ?? false,
      hidePhoto: initialData?.hidePhoto ?? false,

      profileFor: initialData?.profileFor || 'SON',
      fullName: initialData?.fullName || '',
      gender: initialData?.gender || 'MALE',
      dob: initialData?.dob || '',
      birthTime: initialData?.birthTime || '',
      birthPlace: initialData?.birthPlace || '',
      country: initialData?.country || 'India',
      state: initialData?.state || 'Tamil Nadu',
      city: initialData?.city || '',
      address: initialData?.address || '',
      locationLandmark: initialData?.locationLandmark || '',

      religion: initialData?.religion || 'Hindu',
      caste: initialData?.caste || '',
      subCaste: initialData?.subCaste || '',
      koottam: initialData?.koottam || '',
      customKoottam: initialData?.customKoottam || '',

      heightCm: initialData?.heightCm || 168,
      weightKg: initialData?.weightKg || '',
      physicalCondition: initialData?.physicalCondition || 'NORMAL',
      complexion: initialData?.complexion || '',
      motherTongue: initialData?.motherTongue || '',

      maritalStatus: initialData?.maritalStatus || 'NEVER_MARRIED',
      marriageYear: initialData?.marriageYear || '',
      divorceYear: initialData?.divorceYear || '',
      haveChildren: initialData?.haveChildren || false,
      childrenCount: initialData?.childrenCount || 0,
      childrenDependency: initialData?.childrenDependency || 'DEPENDENT',
      childrenDetails: initialData?.childrenDetails || '',

      familyStatus: initialData?.familyStatus || '',
      foodHabit: initialData?.foodHabit || '',
      smokingHabit: initialData?.smokingHabit || '',
      drinkingHabit: initialData?.drinkingHabit || '',

      rasi: initialData?.rasi || '',
      nakshatram: initialData?.nakshatram || '',
      poruthaNakshatram: initialData?.poruthaNakshatram || [],
      doshams: initialData?.doshams || [],
      dasaPlanet: initialData?.dasaPlanet || 'Sun',
      dasaYears: initialData?.dasaYears || 0,
      dasaMonths: initialData?.dasaMonths || 0,
      dasaDays: initialData?.dasaDays || 0,

      educationList: initialData?.educationList?.length
        ? initialData.educationList
        : [{ level: 'UG', degree: 'B.E / B.Tech', institution: '' }],

      photoUrl: initialData?.photoUrl || '',
      horoscopeUrl: initialData?.horoscopeUrl || '',
      idProofUrl: initialData?.idProofUrl || '',
      casteCertificateUrl: initialData?.casteCertificateUrl || '',
    },
  });

  const { fields: educationFields, append: appendEducation, remove: removeEducation } = useFieldArray({
    control,
    name: 'educationList',
  });

  const watchGender = watch('gender');
  const watchProfileFor = watch('profileFor');
  const watchMaritalStatus = watch('maritalStatus');
  const watchReligion = watch('religion');
  const watchCaste = watch('caste');
  const watchKoottam = watch('koottam');
  const watchDoshams = watch('doshams');
  const watchPorutham = watch('poruthaNakshatram');
  const watchDob = watch('dob');
  const watchMobile = watch('whatsappNumber') || '';
  const cleanMobileDigits = watchMobile.replace(/\D/g, '').slice(0, 10);
  const isMobileValid = cleanMobileDigits.length === 10 && /^[6-9]/.test(cleanMobileDigits);

  // Re-sync form values when initialData loads asynchronously (e.g. Edit mode fetch)
  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      reset({
        gender: initialData?.gender || 'MALE',
        profileFor: initialData?.profileFor || 'SELF',
        fullName: initialData?.fullName || initialData?.name || '',
        dob: initialData?.dob ? String(initialData.dob).slice(0, 10) : '',
        birthTime: initialData?.birthTime || initialData?.tob || '',
        birthPlace: initialData?.birthPlace || initialData?.lob || '',
        whatsappNumber: initialData?.whatsappNumber || initialData?.mobileNumber || initialData?.profileCreatedBy || '',
        country: initialData?.country || initialData?.livingCountry || '',
        state: initialData?.state || '',
        city: initialData?.city || '',
        address: initialData?.address || initialData?.houseAddress || '',
        locationLandmark: initialData?.locationLandmark || initialData?.houseLocation || '',
        hideMobile: initialData?.hideMobile ?? initialData?.hideMobileNo ?? true,
        hideAddress: initialData?.hideAddress ?? initialData?.hideHouseAddress ?? true,
        hidePhoto: initialData?.hidePhoto ?? false,

        religion: initialData?.religion || 'Hindu',
        caste: initialData?.caste || '',
        subCaste: initialData?.subCaste || '',
        koottam: initialData?.koottam || initialData?.kootam || '',
        customKoottam: initialData?.customKoottam || '',

        heightCm: Number(initialData?.heightCm || initialData?.height) || 168,
        weightKg: initialData?.weightKg ?? initialData?.weight ?? '',
        physicalCondition: initialData?.physicalCondition || 'NORMAL',
        complexion: initialData?.complexion || initialData?.skinColour || '',
        motherTongue: initialData?.motherTongue || '',

        maritalStatus: initialData?.maritalStatus || 'NEVER_MARRIED',
        marriageYear: initialData?.marriageYear || '',
        divorceYear: initialData?.divorceYear || '',
        haveChildren: Boolean(initialData?.haveChildren),
        childrenCount: Number(initialData?.childrenCount) || 0,
        childrenDependency: initialData?.childrenDependency || 'DEPENDENT',
        childrenDetails: initialData?.childrenDetails || '',

        familyStatus: initialData?.familyStatus || '',
        foodHabit: initialData?.foodHabit || initialData?.foodHabits || '',
        smokingHabit: initialData?.smokingHabit || initialData?.smokingHabits || '',
        drinkingHabit: initialData?.drinkingHabit || initialData?.drinkingHabits || '',

        rasi: initialData?.rasi || '',
        nakshatram: initialData?.nakshatram || initialData?.nakshatra || '',
        poruthaNakshatram: Array.isArray(initialData?.poruthaNakshatram) ? initialData.poruthaNakshatram : [],
        doshams: Array.isArray(initialData?.doshams) ? initialData.doshams : [],
        dasaPlanet: initialData?.dasaPlanet || 'Sun',
        dasaYears: Number(initialData?.dasaYears) || 0,
        dasaMonths: Number(initialData?.dasaMonths) || 0,
        dasaDays: Number(initialData?.dasaDays) || 0,

        educationList: initialData?.educationList?.length
          ? initialData.educationList
          : [{ level: 'UG', degree: 'B.E / B.Tech', institution: '' }],

        photoUrl: initialData?.photoUrl || '',
        horoscopeUrl: initialData?.horoscopeUrl || initialData?.jathakamUrl || '',
        idProofUrl: initialData?.idProofUrl || '',
        casteCertificateUrl: initialData?.casteCertificateUrl || '',
      });
      if (initialData?.rasi) setSelectedRasi(initialData.rasi);
    }
  }, [initialData, reset]);

  // Dynamically derive caste-based koottams and labels
  const availableKoottams = useMemo(() => {
    return getKoottamsForCaste(watchCaste, casteKoottamConfig);
  }, [watchCaste, casteKoottamConfig]);

  const koottamFieldMeta = useMemo(() => {
    return getKoottamFieldLabel(watchCaste, language);
  }, [watchCaste, language]);

  // When caste changes, if the previously selected koottam is not valid for this caste, reset it
  useEffect(() => {
    if (
      watchKoottam &&
      watchKoottam !== 'Other / Not Listed' &&
      !watchKoottam.includes('Discuss') &&
      !availableKoottams.includes(watchKoottam)
    ) {
      setValue('koottam', '');
    }
  }, [watchCaste, availableKoottams, watchKoottam, setValue]);

  useEffect(() => {
    onGenderChange?.(watchGender);
  }, [watchGender, onGenderChange]);

  // Calculate age from DOB
  const calculateAge = (dobString: string) => {
    if (!dobString) return null;
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return null;
    const diff = Date.now() - birthDate.getTime();
    const ageDate = new Date(diff);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };
  const currentAge = calculateAge(watchDob);

  const handleRasiChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedRasi(val);
    setValue('rasi', val);
    setValue('nakshatram', ''); // reset nakshatram when rasi changes
  };

  const toggleDosham = (doshamName: string) => {
    const current = watchDoshams || [];
    if (doshamName === 'NONE') {
      setValue('doshams', ['NONE']);
      return;
    }
    const filtered = current.filter((d) => d !== 'NONE');
    if (filtered.includes(doshamName)) {
      setValue('doshams', filtered.filter((d) => d !== doshamName));
    } else {
      setValue('doshams', [...filtered, doshamName]);
    }
  };

  const togglePoruthaNakshatra = (nak: string) => {
    const current = watchPorutham || [];
    if (current.includes(nak)) {
      setValue('poruthaNakshatram', current.filter((n) => n !== nak));
    } else {
      setValue('poruthaNakshatram', [...current, nak]);
    }
  };

  const handleOcrSimulate = () => {
    setIsExtractingOcr(true);
    setTimeout(() => {
      setValue('rasi', 'Simmam');
      setSelectedRasi('Simmam');
      setValue('nakshatram', 'Magam');
      setValue('doshams', ['NONE']);
      setValue('dasaPlanet', 'Ketu');
      setValue('dasaYears', 4);
      setValue('dasaMonths', 2);
      setValue('dasaDays', 15);
      setIsExtractingOcr(false);
    }, 1500);
  };

  // Sync Pathivalar Vivaram session on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const active = localStorage.getItem('namma_thanivivaram_active') === 'true';
      const mob = localStorage.getItem('namma_user_mobile') || '';
      const user = localStorage.getItem('namma_thanivivaram_username') || localStorage.getItem('namma_user_name') || mob;
      if (active && mob) {
        setIsLoggedIn(true);
        setThanivivaramUser({ username: user, mobile: mob });
        setValue('whatsappNumber', mob, { shouldValidate: true });
        if (user) setValue('username', user, { shouldValidate: true });
      }
    }
  }, [setValue]);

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
        profiles: Array.isArray(data.profiles) ? data.profiles : undefined,
      });

      setIsLoggedIn(true);
      setThanivivaramUser({ mobile: user.mobile, username: user.username });
      setValue('whatsappNumber', user.mobile, { shouldValidate: true });
      setValue('username', user.username, { shouldValidate: true });

      setAuthSuccessMsg(language === 'TA' ? 'பதிவாளர் விவரத்தில் வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்! வரன் விவரங்களை நிரப்பலாம்.' : 'Successfully logged in! You can now fill candidate details.');
      setAuthPassword('');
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
        profiles: [],
      });

      setIsLoggedIn(true);
      setThanivivaramUser({ mobile: user.mobile, username: user.username });
      setValue('whatsappNumber', user.mobile, { shouldValidate: true });
      setValue('username', user.username, { shouldValidate: true });

      setAuthSuccessMsg(language === 'TA' ? 'புதிய பதிவாளர் விவரம் உருவாக்கப்பட்டது! வரன் விவரங்களை நிரப்பலாம்.' : 'Pathivalar Vivaram created successfully! You can now fill candidate details.');
      setSignupPassword('');
      setSignupConfirmPassword('');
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
    setValue('whatsappNumber', '');
    setValue('username', '');
    setAuthSuccessMsg('');
    setAuthError('');
  };

  useEffect(() => {
    if (!onDraftChange) return;
    const subscription = watch((values) => {
      onDraftChange({ ...values, rasiHouses, amsamHouses });
    });
    return () => {
      subscription.unsubscribe();
      onDraftChange({ ...getValues(), rasiHouses, amsamHouses });
    };
  }, [watch, getValues, onDraftChange, rasiHouses, amsamHouses]);

  const onFormSubmit = (data: Step1FormValues) => {
    if (!isLoggedIn) {
      setAuthError(language === 'TA' ? 'வரன் பதிவு செய்ய முதலில் பதிவாளர் விவரத்தில் உள்நுழையவும்' : 'Please log in or sign up to Pathivalar Vivaram first');
      return;
    }

    // Persist Pathivalar Vivaram credentials locally
    if (typeof window !== 'undefined') {
      try {
        if (data.username) {
          localStorage.setItem('namma_thanivivaram_username', data.username);
          localStorage.setItem('namma_user_name', data.username);
        }
        if (data.whatsappNumber) {
          const clean = data.whatsappNumber.replace(/\D/g, '').slice(-10);
          localStorage.setItem('namma_user_mobile', clean);
        }
        localStorage.setItem('namma_thanivivaram_active', 'true');
      } catch (e) {
        // ignore
      }
    }

    // Attach astrology houses to data payload
    const fullData = {
      ...data,
      rasiHouses,
      amsamHouses,
    };
    onNext(fullData);
  };

  const availableNakshatras = selectedRasi ? nakshatraByRasi[selectedRasi] || [] : allNakshatras;

  const onFormInvalid = (formErrors: any) => {
    console.warn('Step1 validation errors:', formErrors);
    const firstKey = Object.keys(formErrors || {})[0];
    if (firstKey) {
      const el = document.querySelector(`[name="${firstKey}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus?.();
      }
      const msg = formErrors[firstKey]?.message || (language === 'TA' ? 'தயவுசெய்து தேவையான விவரங்களைச் சரிபார்க்கவும்.' : 'Please check required fields.');
      alert(`${msg} (${firstKey})`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit, onFormInvalid)} className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">

      {/* 1. CANDIDATE / VARAN DETAILS */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary font-black text-sm">
              1
            </span>
            <h3 className="text-base sm:text-xl font-black text-primary font-serif">
              {language === 'TA' ? 'வரன் விவரங்கள் (Varan / Candidate Details)' : '1. Varan / Candidate Details'}
            </h3>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {language === 'TA' ? 'திருமணம் செய்யவிருக்கும் வரனின் தனிநபர் விவரங்களை இங்கே உள்ளிடவும்.' : 'Enter the personal demographics of the candidate bride/groom.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          {/* Profile For / Relationship */}
          <div className="sm:col-span-2 md:col-span-3 bg-[#FFFDF9] border border-primary/20 p-3 sm:p-4 rounded-xl sm:rounded-2xl">
            <label className="block text-xs font-bold text-primary uppercase mb-2">
              {language === 'TA' ? 'பதிவு யாருக்காக செய்யப்படுகிறது? (Profile Registering For)' : 'Who is this candidate profile for?'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {[
                { id: 'SON', ta: 'மகன் (Son)', en: 'Son', g: 'MALE' },
                { id: 'DAUGHTER', ta: 'மகள் (Daughter)', en: 'Daughter', g: 'FEMALE' },
                { id: 'SELF', ta: 'சுயவிவரம் (Self)', en: 'Self', g: null },
                { id: 'BROTHER', ta: 'சகோதரர் (Brother)', en: 'Brother', g: 'MALE' },
                { id: 'SISTER', ta: 'சகோதரி (Sister)', en: 'Sister', g: 'FEMALE' },
                { id: 'RELATIVE', ta: 'உறவினர் (Relative)', en: 'Relative', g: null },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setValue('profileFor', opt.id);
                    if (opt.g) setValue('gender', opt.g as any);
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${watchProfileFor === opt.id
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-primary/40'
                    }`}
                >
                  {language === 'TA' ? opt.ta : opt.en}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 md:col-span-1">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'முழுப்பெயர்' : 'Full Name'}
            </label>
            <input
              type="text"
              {...register('fullName')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
            {errors.fullName && <p className="text-xs text-red-600 font-semibold mt-1">{errors.fullName.message}</p>}
          </div>

          <div className="sm:col-span-2 md:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'பாலினம்' : 'Gender'}
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setValue('gender', 'MALE')}
                className={`flex-1 min-w-[88px] min-h-[44px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer flex items-center justify-center ${watchGender === 'MALE'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {language === 'TA' ? 'ஆண்' : 'Male'}
              </button>
              <button
                type="button"
                onClick={() => setValue('gender', 'FEMALE')}
                className={`flex-1 min-w-[88px] min-h-[44px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer flex items-center justify-center ${watchGender === 'FEMALE'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {language === 'TA' ? 'பெண்' : 'Female'}
              </button>
              <button
                type="button"
                onClick={() => setValue('gender', 'TRANSGENDER')}
                className={`flex-1 min-w-[130px] min-h-[44px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all border cursor-pointer flex items-center justify-center whitespace-nowrap ${watchGender === 'TRANSGENDER'
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {language === 'TA' ? 'திருநங்கை/நம்பி' : 'Transgender'}
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-gray-700 uppercase after:content-['*'] after:ml-1 after:text-primary">
                {language === 'TA' ? 'பிறந்த தேதி (DOB)' : 'Date of Birth'}
              </label>
              {currentAge !== null && (
                <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {currentAge} {language === 'TA' ? 'வயது' : 'Years'}
                </span>
              )}
            </div>
            <input
              type="date"
              {...register('dob')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
            {errors.dob && <p className="text-xs text-red-600 font-semibold mt-1">{errors.dob.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'பிறந்த நேரம் (Birth Time - 12h AM/PM)' : 'Birth Time (12h AM/PM)'}
            </label>
            <input
              type="text"
              {...register('birthTime')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'பிறந்த இடம் (Place of Birth)' : 'Place of Birth'}
            </label>
            <input
              type="text"
              {...register('birthPlace')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'உயரம் (Height)' : 'Height'}
            </label>
            <select
              {...register('heightCm', { valueAsNumber: true })}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              {HEIGHT_OPTIONS.map((opt) => (
                <option key={opt.cm} value={opt.cm}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'எடை (Weight in kg)' : 'Weight (kg)'}
            </label>
            <input
              type="number"
              {...register('weightKg', { valueAsNumber: true })}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'நிறம் (Complexion)' : 'Complexion'}
            </label>
            <select
              {...register('complexion')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- நிறம் (விருப்பத்தேர்வு) --' : '-- Select Complexion (Optional) --'}</option>
              <option value="FAIR">{language === 'TA' ? 'சிகப்பு (Fair)' : 'Fair'}</option>
              <option value="VERY_FAIR">{language === 'TA' ? 'மிகவும் சிகப்பு (Very Fair)' : 'Very Fair'}</option>
              <option value="WHEATISH">{language === 'TA' ? 'மாநிறம் (Wheatish)' : 'Wheatish'}</option>
              <option value="DUSKY">{language === 'TA' ? 'கருப்பு / மாநிறம் (Dusky)' : 'Dusky'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'உடல் நிலை (Physical Condition)' : 'Physical Condition'}
            </label>
            <select
              {...register('physicalCondition')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- உடல் நிலை (விருப்பத்தேர்வு) --' : '-- Select Physical Condition (Optional) --'}</option>
              <option value="NORMAL">{language === 'TA' ? 'சாதாரண உடல்நிலை (Normal)' : 'Normal'}</option>
              <option value="DIFFERENTLY_ABLED">{language === 'TA' ? 'மாற்றுத்திறனாளி (Differently Abled)' : 'Differently Abled'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'தாய்மொழி (Mother Tongue)' : 'Mother Tongue'}
            </label>
            <select
              {...register('motherTongue')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- தாய்மொழி (விருப்பத்தேர்வு) --' : '-- Select Mother Tongue (Optional) --'}</option>
              <option value="தமிழ்">தமிழ் (Tamil)</option>
              <option value="தெலுங்கு">தெலுங்கு (Telugu)</option>
              <option value="கன்னடம்">கன்னடம் (Kannada)</option>
              <option value="மலையாளம்">மலையாளம் (Malayalam)</option>
              <option value="இந்தி">இந்தி (Hindi)</option>
              <option value="ஆங்கிலம்">ஆங்கிலம் (English)</option>
              <option value="பிற">பிற (Other)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'உணவுப் பழக்கம் (Food Habit)' : 'Food Habit'}
            </label>
            <select
              {...register('foodHabit')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- உணவுப் பழக்கம் (விருப்பத்தேர்வு) --' : '-- Select Food Habit (Optional) --'}</option>
              <option value="VEGETARIAN">{language === 'TA' ? 'சைவம் (Vegetarian)' : 'Vegetarian'}</option>
              <option value="NON_VEGETARIAN">{language === 'TA' ? 'அசைவம் (Non-Vegetarian)' : 'Non-Vegetarian'}</option>
              <option value="EGGETARIAN">{language === 'TA' ? 'முட்டை மட்டும் (Eggetarian)' : 'Eggetarian'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'பழக்கவழக்கம் (Habits)' : 'Habits'}
            </label>
            <select
              {...register('smokingHabit')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- பழக்கவழக்கம் (விருப்பத்தேர்வு) --' : '-- Select Habits (Optional) --'}</option>
              <option value="NO">{language === 'TA' ? 'தீய பழக்கங்கள் இல்லை (No Bad Habits)' : 'No Bad Habits'}</option>
              <option value="OCCASIONALLY">{language === 'TA' ? 'எப்போதாவது (Occasionally)' : 'Occasionally'}</option>
              <option value="YES">{language === 'TA' ? 'உண்டு (Yes)' : 'Yes'}</option>
            </select>
          </div>
        </div>

        {/* Community & Koottam Section */}
        <div className="pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'மதம் (Religion)' : 'Religion'}
            </label>
            <select
              {...register('religion')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              {RELIGION_OPTIONS.map((rel) => (
                <option key={rel.value} value={rel.value}>
                  {language === 'TA' ? rel.labelTa : rel.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'சாதி (Caste)' : 'Caste'}
            </label>
            <select
              {...register('caste')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{language === 'TA' ? '-- சாதியைத் தேர்ந்தெடுக்கவும் --' : '-- Select Community --'}</option>
              {CASTE_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {language === 'TA' ? c.labelTa : c.labelEn}
                </option>
              ))}
            </select>
            {errors.caste && <p className="text-xs text-red-600 font-semibold mt-1">{errors.caste.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'உட்பிரிவு (Sub-Caste)' : 'Sub-Caste'}
            </label>
            <input
              type="text"
              {...register('subCaste')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase">
                {koottamFieldMeta.title}
              </label>
              {watchCaste && availableKoottams.length > 1 && (
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {availableKoottams.length - 1} {language === 'TA' ? 'பிரிவுகள் உள்ளன' : 'options'}
                </span>
              )}
            </div>
            <select
              {...register('koottam')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              <option value="">{koottamFieldMeta.placeholder}</option>
              <option value="Discuss (நேரில் பேசிக்கொள்ளலாம்)" className="font-bold text-emerald-800 bg-emerald-50">
                {language === 'TA' ? '🤝 நேரில் பேசிக்கொள்ளலாம்' : '🤝 Discuss'}
              </option>
              {availableKoottams
                .filter((k) => !k.includes('Discuss'))
                .map((k) => (
                  <option key={k} value={k}>{formatKoottamLabel(k, language)}</option>
                ))}
              <option value="Other / Not Listed" className="text-gray-600">
                {language === 'TA' ? 'மற்றவை / பட்டியலில் இல்லை' : 'Other / Not Listed'}
              </option>
            </select>
            {watchKoottam === 'Other / Not Listed' && (
              <input
                type="text"
                {...register('customKoottam')}
                className="w-full h-11 mt-2 px-3.5 rounded-xl border border-gray-300 bg-white text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'வசிக்கும் ஊர் / நகரம் (City)' : 'City / Town'}
            </label>
            <input
              type="text"
              {...register('city')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
            {errors.city && <p className="text-xs text-red-600 font-semibold mt-1">{errors.city.message}</p>}
          </div>

          <div className="sm:col-span-2 md:col-span-3">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 after:content-['*'] after:ml-1 after:text-primary">
              {language === 'TA' ? 'வீட்டு முகவரி & அடையாளம் (Detailed House Address)' : 'Full House Address & Landmark'}
            </label>
            <textarea
              rows={2}
              {...register('address')}
              className="w-full p-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            />
            {errors.address && <p className="text-xs text-red-600 font-semibold mt-1">{errors.address.message}</p>}
          </div>
        </div>

        {/* Privacy Controls */}
        <div className="pt-4 border-t border-gray-100">
          <div className="bg-amber-50/60 border border-amber-300/80 rounded-2xl p-4 sm:p-5">
            <h4 className="text-xs font-bold text-gray-700 uppercase mb-2.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{language === 'TA' ? 'தனியுரிமை விருப்பங்கள் (Privacy Options)' : 'Privacy Options'}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('hideMobile')}
                  className="w-4 h-4 rounded text-primary border-gray-300 accent-primary"
                />
                <span className="text-xs text-gray-700 font-medium">
                  {language === 'TA' ? 'மொபைல் எண்ணை மறைக்கவும்' : 'Hide Mobile Number'}
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('hideAddress')}
                  className="w-4 h-4 rounded text-primary border-gray-300 accent-primary"
                />
                <span className="text-xs text-gray-700 font-medium">
                  {language === 'TA' ? 'வீட்டு முகவரியை மறைக்கவும்' : 'Hide House Address'}
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('hidePhoto')}
                  className="w-4 h-4 rounded text-primary border-gray-300 accent-primary"
                />
                <span className="text-xs text-gray-700 font-medium">
                  {language === 'TA' ? 'புகைப்படத்தை மறைக்கவும்' : 'Hide Photo from Public'}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Marital Status & Conditional Children Logic */}
        <div className="pt-4 border-t border-gray-100">
          <label className="block text-xs font-bold text-gray-700 uppercase mb-2">
            {language === 'TA' ? 'திருமண நிலை (Marital Status)' : 'Marital Status'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'NEVER_MARRIED', nameEn: 'Never Married', nameTa: 'முதல் திருமணம்' },
              { id: 'DIVORCED', nameEn: 'Divorced', nameTa: 'விவாகரத்து ஆனவர்' },
              { id: 'WIDOWED', nameEn: 'Widowed', nameTa: 'துணை இழந்தவர்' },
              { id: 'AWAITING_DIVORCE', nameEn: 'Awaiting Divorce', nameTa: 'விவாகரத்து கோரியவர்' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setValue('maritalStatus', st.id as any)}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center text-center cursor-pointer ${watchMaritalStatus === st.id
                  ? 'bg-primary text-white border-primary shadow-xs'
                  : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {language === 'TA' ? st.nameTa : st.nameEn}
              </button>
            ))}
          </div>

          {watchMaritalStatus !== 'NEVER_MARRIED' && (
            <div className="mt-4 p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                  {language === 'TA' ? 'திருமண வருடம் (Year of Marriage)' : 'Year of Marriage'}
                </label>
                <input
                  type="text"
                  {...register('marriageYear')}
                  className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                  {language === 'TA' ? 'விவாகரத்து வருடம் (Year of Divorce)' : 'Year of Divorce'}
                </label>
                <input
                  type="text"
                  {...register('divorceYear')}
                  className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                  {language === 'TA' ? 'குழந்தைகள் உள்ளதா?' : 'Have Children?'}
                </label>
                <select
                  {...register('haveChildren', {
                    setValueAs: (v) => v === 'true' || v === true,
                  })}
                  className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                >
                  <option value="false">{language === 'TA' ? 'இல்லை (No)' : 'No'}</option>
                  <option value="true">{language === 'TA' ? 'ஆம் (Yes)' : 'Yes'}</option>
                </select>
              </div>

              {Boolean(watch('haveChildren')) && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                      {language === 'TA' ? 'குழந்தைகள் எண்ணிக்கை (Count)' : 'No. of Children'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      {...register('childrenCount', { valueAsNumber: true })}
                      className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                      {language === 'TA' ? 'குழந்தைகள் நிலை (Dependency)' : 'Children Dependency'}
                    </label>
                    <select
                      {...register('childrenDependency')}
                      className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                    >
                      <option value="DEPENDENT">
                        {language === 'TA' ? 'சார்ந்துள்ளார்கள் (Dependent)' : 'Dependent'}
                      </option>
                      <option value="NOT_DEPENDENT">
                        {language === 'TA' ? 'சார்ந்திருக்கவில்லை (Not Dependent)' : 'Not Dependent'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-amber-900 uppercase mb-1">
                      {language === 'TA' ? 'குழந்தைகள் விவரம் / வயது' : 'Children Details / Age'}
                    </label>
                    <input
                      type="text"
                      {...register('childrenDetails')}
                      className="w-full h-10 px-3 rounded-lg border border-amber-300 bg-white text-gray-900 text-xs font-medium"
                    />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. ASTROLOGY & HOROSCOPE SECTION */}
      {watchReligion === 'Hindu' && (
        <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
          <div className="border-b border-primary/10 pb-3 sm:pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-xl font-black text-primary font-serif flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D4AF37] shrink-0" />
                {language === 'TA' ? '3. ஜாதகம் & ஜோதிட விவரங்கள்' : '3. Astrology & Horoscope Information'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {language === 'TA' ? 'துல்லியமான 10 பொருத்தங்கள் மற்றும் தோஷ கணிப்பு' : 'Comprehensive horoscope matching & dosham analysis'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOcrSimulate}
              disabled={isExtractingOcr}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-[#D4AF37]/15 hover:bg-[#D4AF37]/30 text-primary border border-[#D4AF37]/50 transition-all self-start sm:self-auto cursor-pointer"
            >
              <Sparkles className={`w-4 h-4 text-[#D4AF37] ${isExtractingOcr ? 'animate-spin' : ''}`} />
              {isExtractingOcr ? 'Reading Horoscope...' : (language === 'TA' ? 'ஜாதகத்திலிருந்து தானாக நிரப்ப' : 'Auto-fill from Horoscope OCR')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                {language === 'TA' ? 'ராசி (Rasi - விருப்பத்தேர்வு)' : 'Rasi (Optional)'}
              </label>
              <select
                value={selectedRasi}
                onChange={handleRasiChange}
                className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
              >
                <option value="">-- {language === 'TA' ? 'ராசியைத் தேர்வு செய்யவும் (விருப்பத்தேர்வு)' : 'Select Rasi (Optional)'} --</option>
                {rasiOptions.map((r) => (
                  <option key={r.value} value={r.value}>
                    {language === 'TA' ? r.ta : r.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                {language === 'TA' ? 'நட்சத்திரம் (Nakshatram - விருப்பத்தேர்வு)' : 'Nakshatram (Optional)'}
              </label>
              <select
                {...register('nakshatram')}
                className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
              >
                <option value="">-- {language === 'TA' ? 'நட்சத்திரத்தைத் தேர்வு செய்யவும் (விருப்பத்தேர்வு)' : 'Select Nakshatram (Optional)'} --</option>
                {availableNakshatras.map((n) => (
                  <option key={n.value} value={n.value}>
                    {language === 'TA' ? n.ta : n.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dosham Checkboxes */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">
              {language === 'TA' ? 'தோஷ அமைப்புகள் (Dosham Details - விருப்பத்தேர்வு)' : 'Dosham Configuration (Optional)'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
              {[
                { id: 'NONE', nameEn: 'Suddha Jathagam (No Dosham)', nameTa: '🕊️ சுத்த ஜாதகம் (தோஷமில்லை)' },
                { id: 'RAHU_KETHU', nameEn: 'Rahu - Ketu Dosham', nameTa: '🪐 ராகு - கேது தோஷம்' },
                { id: 'SEVVAI', nameEn: 'Sevvai / Manglik Dosham', nameTa: '🔴 செவ்வாய் தோஷம்' },
                { id: 'SEVVAI_RAHU_KETHU', nameEn: 'Sevvai & Rahu-Ketu Both', nameTa: '⚡ செவ்வாய் & ராகு-கேது இரண்டும்' },
                { id: 'NAGA', nameEn: 'Naga Dosham', nameTa: '🐍 நாக தோஷம்' },
                { id: 'OTHER', nameEn: 'Other Doshams', nameTa: '🔮 இதர தோஷங்கள்' },
              ].map((d) => {
                const isChecked = d.id === 'SEVVAI_RAHU_KETHU'
                  ? watchDoshams?.includes('SEVVAI_RAHU_KETHU') || (watchDoshams?.includes('SEVVAI') && watchDoshams?.includes('RAHU_KETHU'))
                  : watchDoshams?.includes(d.id);
                return (
                  <div
                    key={d.id}
                    onClick={() => {
                      if (d.id === 'SEVVAI_RAHU_KETHU') {
                        const cur = watchDoshams || [];
                        const hasBoth = cur.includes('SEVVAI') && cur.includes('RAHU_KETHU');
                        if (hasBoth) {
                          setValue('doshams', cur.filter((x) => x !== 'SEVVAI' && x !== 'RAHU_KETHU' && x !== 'SEVVAI_RAHU_KETHU'));
                        } else {
                          const withoutNone = cur.filter((x) => x !== 'NONE');
                          setValue('doshams', Array.from(new Set([...withoutNone, 'SEVVAI', 'RAHU_KETHU', 'SEVVAI_RAHU_KETHU'])));
                        }
                      } else {
                        toggleDosham(d.id);
                      }
                    }}
                    className={`p-3 rounded-xl border text-xs font-bold cursor-pointer transition-all flex items-center gap-2 select-none ${isChecked
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:border-primary/40'
                      }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isChecked ? 'bg-white text-primary border-white' : 'border-gray-400'}`}>
                      {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <span>{language === 'TA' ? d.nameTa : d.nameEn}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. DYNAMIC EDUCATION HISTORY */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4 flex justify-between items-center gap-2">
          <div>
            <h3 className="text-base sm:text-xl font-black text-primary font-serif">
              {language === 'TA' ? '4. கல்வி விவரங்கள் (Education Details)' : '4. Education Qualifications'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {language === 'TA' ? 'படித்த பட்டங்கள் மற்றும் கல்வி நிலையங்கள்' : 'Add multiple degrees or diplomas'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => appendEducation({ level: 'PG', degree: '', institution: '' })}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold bg-primary text-white hover:bg-primary-light transition-all shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {language === 'TA' ? 'கல்வி சேர்க்க' : 'Add Degree'}
          </button>
        </div>

        <div className="space-y-3">
          {educationFields.map((field, index) => (
            <div key={field.id} className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#FFFDF9] border border-gray-200 flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center">
              <div className="w-full sm:w-1/4">
                <select
                  {...register(`educationList.${index}.level`)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-xs font-bold"
                >
                  <option value="Diploma">Diploma / ITI</option>
                  <option value="UG">Undergraduate (UG / Bachelor)</option>
                  <option value="PG">Postgraduate (PG / Master)</option>
                  <option value="Doctorate">Doctorate / Ph.D</option>
                  <option value="School">School / Higher Secondary</option>
                </select>
              </div>
              <div className="w-full sm:w-2/5">
                <input
                  type="text"
                  {...register(`educationList.${index}.degree`)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-xs font-medium"
                />
              </div>
              <div className="w-full sm:w-1/3">
                <input
                  type="text"
                  {...register(`educationList.${index}.institution`)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-xs font-medium"
                />
              </div>
              {educationFields.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeEducation(index)}
                  className="self-end sm:self-center p-2 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. DOCUMENT & PHOTO UPLOADS */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <h3 className="text-base sm:text-xl font-black text-primary font-serif">
            {language === 'TA' ? '5. ஆவணங்கள் & புகைப்படப் பதிவேற்றம்' : '5. Document & Photo Uploads'}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {language === 'TA'
              ? 'வரனின் புகைப்படம் மற்றும் ஜாதக நகலை இங்கே பதிவேற்றலாம்'
              : 'Upload profile photograph and horoscope copy here.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <FileUpload
            label={language === 'TA' ? 'வரனின் புகைப்படம் (Profile Photo)' : 'Profile Photograph'}
            accept="image/*"
            required={true}
            maxSizeMB={10}
            bucket="profile photo"
            watermarkText="NAMMA MATRIMONY"
            initialUrl={watch('photoUrl') || undefined}
            onUploadSuccess={(url) => setValue('photoUrl', url)}
          />

          <FileUpload
            label={language === 'TA' ? 'ஜாதக நகல் (Horoscope PDF / Photo)' : 'Jathagam Copy (PDF / Image)'}
            accept="image/*,application/pdf"
            maxSizeMB={10}
            bucket="horoscope"
            initialUrl={watch('horoscopeUrl') || undefined}
            onUploadSuccess={(url) => setValue('horoscopeUrl', url)}
          />

          <FileUpload
            label={language === 'TA' ? 'அரசு அடையாள அட்டை (Govt ID Proof - Optional)' : 'Govt ID Proof (Aadhaar / Voter ID)'}
            accept="image/*,application/pdf"
            maxSizeMB={50}
            bucket="Govt id, Community Certificate"
            initialUrl={watch('idProofUrl') || undefined}
            onUploadSuccess={(url) => setValue('idProofUrl', url)}
          />

          <FileUpload
            label={language === 'TA' ? 'சாதிச் சான்றிதழ் (Caste Certificate - Optional)' : 'Caste Certificate (Optional)'}
            accept="image/*,application/pdf"
            maxSizeMB={50}
            bucket="Govt id, Community Certificate"
            initialUrl={watch('casteCertificateUrl') || undefined}
            onUploadSuccess={(url) => setValue('casteCertificateUrl', url)}
          />
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-0 justify-between items-center pt-3 sm:pt-4">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              window.history.back();
            } else {
              window.location.href = '/';
            }
          }}
          className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 sm:px-8 py-3.5 rounded-full font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{language === 'TA' ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}</span>
        </button>

        <button
          type="submit"
          className="w-full sm:w-auto bg-primary hover:bg-primary-light text-white px-8 sm:px-10 py-3.5 rounded-full font-extrabold text-sm sm:text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{language === 'TA' ? 'அடுத்த படிக்குச் செல்க →' : 'Continue to Step 2 →'}</span>
        </button>
      </div>
    </form>
  );
}
