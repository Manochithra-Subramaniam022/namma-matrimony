'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Heart, MapPin, Briefcase, CheckCircle2, ArrowLeft, ArrowRight, Sparkles, Building, Compass, Users, ShieldCheck, DollarSign } from 'lucide-react';
import { formTranslations } from '@/frontend/utils/formTranslations';
import { HEIGHT_OPTIONS, CASTE_OPTIONS } from '@/constants/demographics';
import { allNakshatras } from '@/frontend/utils/astrology';
import {
  DEFAULT_CASTE_KOOTTAM_MAP,
  getKoottamsForCaste,
  getKoottamFieldLabel,
  formatKoottamLabel,
  CasteKoottamConfig,
} from '@/constants/casteKoottam';

const AGE_GAP_OPTIONS = [
  { value: 0, labelEn: 'Same Age (0 Yrs)', labelTa: 'ஒரே வயது' },
  { value: 1, labelEn: 'Up to 1 Year', labelTa: '1 வருடம் வரை' },
  { value: 2, labelEn: 'Up to 2 Years', labelTa: '2 வருடங்கள் வரை' },
  { value: 3, labelEn: 'Up to 3 Years', labelTa: '3 வருடங்கள் வரை' },
  { value: 4, labelEn: 'Up to 4 Years', labelTa: '4 வருடங்கள் வரை' },
  { value: 5, labelEn: 'Up to 5 Years', labelTa: '5 வருடங்கள் வரை' },
  { value: 6, labelEn: 'Up to 6 Years', labelTa: '6 வருடங்கள் வரை' },
  { value: 7, labelEn: 'Up to 7 Years', labelTa: '7 வருடங்கள் வரை' },
  { value: 8, labelEn: 'Up to 8 Years', labelTa: '8 வருடங்கள் வரை' },
  { value: 9, labelEn: 'Up to 9 Years', labelTa: '9 வருடங்கள் வரை' },
  { value: 10, labelEn: 'Up to 10 Years', labelTa: '10 வருடங்கள் வரை' },
  { value: 12, labelEn: 'Up to 12 Years', labelTa: '12 வருடங்கள் வரை' },
  { value: 15, labelEn: 'Up to 15 Years', labelTa: '15 வருடங்கள் வரை' },
];

const DISTANCE_OPTIONS = [
  { value: 25, labelEn: 'Within 25 km', labelTa: '25 கி.மீ க்குள்' },
  { value: 50, labelEn: 'Within 50 km', labelTa: '50 கி.மீ க்குள்' },
  { value: 75, labelEn: 'Within 75 km', labelTa: '75 கி.மீ க்குள்' },
  { value: 100, labelEn: 'Within 100 km (Recommended)', labelTa: '100 கி.மீ க்குள் (பரிந்துரை)' },
  { value: 150, labelEn: 'Within 150 km', labelTa: '150 கி.மீ க்குள்' },
  { value: 200, labelEn: 'Within 200 km', labelTa: '200 கி.மீ க்குள்' },
  { value: 300, labelEn: 'Within 300 km', labelTa: '300 கி.மீ க்குள்' },
  { value: 500, labelEn: 'Anywhere in Tamil Nadu / India (500+ km)', labelTa: 'எந்த தூரமும் (500+ கி.மீ)' },
];

const EMPLOYMENT_SECTORS = [
  { id: 'IT_SOFTWARE', nameEn: 'IT / Software', nameTa: 'ஐடி / சாப்ட்வேர்' },
  { id: 'BANKING_FINANCE', nameEn: 'Banking & Finance', nameTa: 'வங்கி & நிதித் துறை' },
  { id: 'GOVT_CIVIL', nameEn: 'Govt & Civil Services', nameTa: 'அரசுப் பணி' },
  { id: 'CORE_ENGINEERING', nameEn: 'Core Engineering / Mech / Auto', nameTa: 'பொறியியல் துறை' },
  { id: 'GARMENTS_TEXTILE', nameEn: 'Garments & Textile Export', nameTa: 'ஆடை & ஏற்றுமதி' },
  { id: 'AGRICULTURE_FARMER', nameEn: 'Agriculture & Farm Business', nameTa: 'விவசாயம் & பண்ணை' },
  { id: 'MEDICAL_HEALTHCARE', nameEn: 'Doctor / Healthcare', nameTa: 'மருத்துவம் / மருத்துவர்' },
  { id: 'TEACHING_PROFESSOR', nameEn: 'Professor / Teacher', nameTa: 'பேராசிரியர் / ஆசிரியர்' },
];

const step3Schema = z.object({
  // Partner Demographics
  expectedAgeGap: z.number().min(0).max(15).default(4),
  expectedMinHeightCm: z.number().min(130).max(210).default(155),
  expectedMaxHeightCm: z.number().min(140).max(220).default(180),
  complexionPreference: z.string().default('ANY'),
  maritalStatusAcceptance: z.array(z.string()).default(['NEVER_MARRIED']),

  // Career Expectations
  careerTypePreference: z.enum(['JOB', 'BUSINESS', 'BOTH', 'NO_PREFERENCE']).default('BOTH'),
  preferredSectors: z.array(z.string()).default([]),
  expectedMinMonthlyIncome: z.string().optional(),

  // Asset, Kulam & Caste Visibility Expectations
  casteVisibility: z.enum(['MY_CASTE', 'SELECTIVE_CASTE', 'ALL_CASTE']).default('MY_CASTE'),
  visibleToCastes: z.array(z.string()).default([]),
  expectsRentalIncome: z.boolean().default(false),
  expectsThottamLand: z.boolean().default(false),
  expectsVacantLand: z.boolean().default(false),
  openToRemarriage: z.boolean().default(false),
  excludeSelfKulam: z.boolean().default(true),
  preferredKulams: z.array(z.string()).default([]),
  poruthaNakshatram: z.array(z.string()).default([]),

  // Location Preferences
  distanceRadiusKm: z.number().min(10).max(500).default(100),
  preferredCity1: z.string().optional(),
  preferredCity2: z.string().optional(),
  preferredCity3: z.string().optional(),
  livingAreaType: z.enum(['METRO', 'SEMI_URBAN', 'VILLAGE', 'ANY']).default('ANY'),

  // References & Notes
  referredBy: z.string().optional(),
  partnerExpectationsNotes: z.string().optional(),

  // Seer / Dowry Expectations
  goldPavun: z.string().optional(),
  seerCash: z.string().optional(),
  seerVehicle: z.string().optional(),
});

type Step3FormValues = z.infer<typeof step3Schema>;

export function Step3Expectations({
  onNext,
  onPrev,
  language = 'TA',
  initialData,
  gender = 'MALE',
  onDraftChange,
}: {
  onNext: (data: Step3FormValues) => void;
  onPrev: () => void;
  language?: 'TA' | 'EN';
  initialData?: any;
  gender?: string;
  onDraftChange?: (data: any) => void;
}) {
  const t = formTranslations[language];

  const [casteKoottamConfig, setCasteKoottamConfig] = useState<CasteKoottamConfig>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('namma_caste_koottam_config');
        if (stored) return JSON.parse(stored);
      } catch { }
    }
    return DEFAULT_CASTE_KOOTTAM_MAP;
  });

  useEffect(() => {
    fetch('/api/admin/caste-koottam')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.config) {
          setCasteKoottamConfig(data.config);
        }
      })
      .catch(() => { });
  }, []);

  const selfCaste = initialData?.caste || '';
  const selfKulam = useMemo(() => {
    const k = initialData?.koottam === 'Other / Not Listed'
      ? (initialData?.customKoottam || '')
      : (initialData?.koottam || '');
    return k && !k.includes('Discuss') ? k : '';
  }, [initialData?.koottam, initialData?.customKoottam]);

  const availableKulams = useMemo(() => {
    return getKoottamsForCaste(selfCaste, casteKoottamConfig).filter((k) => !k.includes('Discuss'));
  }, [selfCaste, casteKoottamConfig]);

  const koottamFieldMeta = useMemo(() => {
    return getKoottamFieldLabel(selfCaste, language);
  }, [selfCaste, language]);

  const defaultKulams = useMemo(() => {
    if (Array.isArray(initialData?.preferredKulams) && initialData.preferredKulams.length > 0) {
      return initialData.preferredKulams;
    }
    const shouldExclude = initialData?.excludeSelfKulam ?? true;
    return shouldExclude && selfKulam
      ? availableKulams.filter((k) => k !== selfKulam)
      : availableKulams;
  }, [initialData?.preferredKulams, initialData?.excludeSelfKulam, availableKulams, selfKulam]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<Step3FormValues>({
    resolver: zodResolver(step3Schema) as any,
    defaultValues: {
      expectedAgeGap: initialData?.expectedAgeGap || 4,
      expectedMinHeightCm: initialData?.expectedMinHeightCm || (gender === 'MALE' ? 152 : 165),
      expectedMaxHeightCm: initialData?.expectedMaxHeightCm || (gender === 'MALE' ? 168 : 185),
      complexionPreference: initialData?.complexionPreference || 'ANY',
      maritalStatusAcceptance: initialData?.maritalStatusAcceptance || ['NEVER_MARRIED'],

      careerTypePreference: initialData?.careerTypePreference || 'BOTH',
      preferredSectors: initialData?.preferredSectors || ['IT_SOFTWARE', 'GOVT_CIVIL'],
      expectedMinMonthlyIncome: initialData?.expectedMinMonthlyIncome || '',

      casteVisibility: initialData?.casteVisibility || 'MY_CASTE',
      visibleToCastes: Array.isArray(initialData?.visibleToCastes) ? initialData.visibleToCastes : [],
      expectsRentalIncome: initialData?.expectsRentalIncome || false,
      expectsThottamLand: initialData?.expectsThottamLand || false,
      expectsVacantLand: initialData?.expectsVacantLand || false,
      openToRemarriage: initialData?.openToRemarriage || false,
      excludeSelfKulam: initialData?.excludeSelfKulam ?? true,
      preferredKulams: defaultKulams,
      poruthaNakshatram: initialData?.poruthaNakshatram || [],

      distanceRadiusKm: initialData?.distanceRadiusKm || 100,
      preferredCity1: initialData?.preferredCity1 || '',
      preferredCity2: initialData?.preferredCity2 || '',
      preferredCity3: initialData?.preferredCity3 || '',
      livingAreaType: initialData?.livingAreaType || 'ANY',

      referredBy: initialData?.referredBy || '',
      partnerExpectationsNotes: initialData?.partnerExpectationsNotes || '',

      goldPavun: initialData?.goldPavun || initialData?.jathagamData?.goldPavun || '',
      seerCash: initialData?.seerCash || initialData?.jathagamData?.seerCash || '',
      seerVehicle: initialData?.seerVehicle || initialData?.jathagamData?.seerVehicle || '',
    },
  });

  useEffect(() => {
    if (!onDraftChange) return;
    const subscription = watch((values) => {
      onDraftChange(values);
    });
    return () => {
      subscription.unsubscribe();
      onDraftChange(getValues());
    };
  }, [watch, getValues, onDraftChange]);

  const watchCareerType = watch('careerTypePreference');
  const watchPreferredSectors = watch('preferredSectors');
  const watchLivingArea = watch('livingAreaType');
  const watchExcludeSelfKulam = watch('excludeSelfKulam');
  const watchPreferredKulams = watch('preferredKulams');
  const watchPorutham = watch('poruthaNakshatram');
  const watchCasteVisibility = watch('casteVisibility');
  const watchVisibleToCastes = watch('visibleToCastes');

  const toggleVisibleCaste = (casteVal: string) => {
    const current = watchVisibleToCastes || [];
    if (current.includes(casteVal)) {
      setValue('visibleToCastes', current.filter((c) => c !== casteVal));
    } else {
      setValue('visibleToCastes', [...current, casteVal]);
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

  useEffect(() => {
    if (!initialData?.preferredKulams?.length && availableKulams.length > 0 && (!watchPreferredKulams || watchPreferredKulams.length === 0)) {
      setValue(
        'preferredKulams',
        watchExcludeSelfKulam && selfKulam
          ? availableKulams.filter((k) => k !== selfKulam)
          : availableKulams
      );
    }
  }, [availableKulams, selfKulam]);

  const toggleKulam = (kulam: string) => {
    if (watchExcludeSelfKulam && kulam === selfKulam) return;
    const current = watchPreferredKulams || [];
    if (current.includes(kulam)) {
      setValue('preferredKulams', current.filter((k) => k !== kulam));
    } else {
      setValue('preferredKulams', [...current, kulam]);
    }
  };

  const handleToggleExcludeSelfKulam = (checked: boolean) => {
    setValue('excludeSelfKulam', checked);
    const current = watchPreferredKulams || [];
    if (checked && selfKulam) {
      setValue('preferredKulams', current.filter((k) => k !== selfKulam));
    }
  };

  const toggleSector = (sectorId: string) => {
    const current = watchPreferredSectors || [];
    if (current.includes(sectorId)) {
      setValue('preferredSectors', current.filter((s) => s !== sectorId));
    } else {
      setValue('preferredSectors', [...current, sectorId]);
    }
  };

  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">

      {/* 1. PHYSICAL & AGE PREFERENCES */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <h3 className="text-base sm:text-xl font-black text-primary font-serif flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#D4AF37] shrink-0" />
            {language === 'TA' ? '1. துணையின் தோற்றம் & வயது எதிர்பார்ப்புகள்' : '1. Physical & Age Preferences'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'அதிகபட்ச வயது வித்தியாசம்' : 'Max Age Gap Limit'}
            </label>
            <select
              {...register('expectedAgeGap', { valueAsNumber: true })}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              {AGE_GAP_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {language === 'TA' ? opt.labelTa : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'எதிர்பார்க்கும் உயரம் (குறைந்தபட்சம்)' : 'Min Height'}
            </label>
            <select
              {...register('expectedMinHeightCm', { valueAsNumber: true })}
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
              {language === 'TA' ? 'எதிர்பார்க்கும் உயரம் (அதிகபட்சம்)' : 'Max Height'}
            </label>
            <select
              {...register('expectedMaxHeightCm', { valueAsNumber: true })}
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
              {language === 'TA' ? 'நிற விருப்பம்' : 'Complexion Preference'}
            </label>
            <select
              {...register('complexionPreference')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
            >
              <option value="ANY">{language === 'TA' ? 'எந்த நிறமும் சம்மதம்' : 'Any Complexion'}</option>
              <option value="FAIR">{language === 'TA' ? 'சிகப்பு' : 'Fair'}</option>
              <option value="VERY_FAIR">{language === 'TA' ? 'மிகவும் சிகப்பு' : 'Very Fair'}</option>
              <option value="WHEATISH">{language === 'TA' ? 'மாநிறம்' : 'Wheatish'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. CAREER & INCOME EXPECTATIONS */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <h3 className="text-base sm:text-xl font-black text-primary font-serif flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#D4AF37] shrink-0" />
            {language === 'TA' ? '2. தொழில் & வேலை எதிர்பார்ப்புகள்' : '2. Career & Income Expectations'}
          </h3>
        </div>

        <div className="space-y-4">
          {watchCareerType === 'NO_PREFERENCE' ? (
            <div className="p-3.5 bg-amber-50/70 border border-amber-300/80 rounded-2xl text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {language === 'TA'
                    ? 'தொழில் மற்றும் வேலை எதிர்பார்ப்பு இல்லை'
                    : 'No Career Preference'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setValue('careerTypePreference', 'BOTH')}
                className="px-3 py-1 rounded-full bg-white hover:bg-amber-100 border border-amber-300 text-xs font-bold text-primary transition-all cursor-pointer"
              >
                {language === 'TA' ? 'மாற்ற' : 'Change'}
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-2">
                  {language === 'TA' ? 'பணி வகை முன்னுரிமை' : 'Career Type Preference'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 max-w-2xl">
                  {[
                    { id: 'JOB', nameEn: 'Job Only', nameTa: 'மாத சம்பள வேலை' },
                    { id: 'BUSINESS', nameEn: 'Business Only', nameTa: 'சொந்த தொழில்' },
                    { id: 'BOTH', nameEn: 'Job or Business', nameTa: 'வேலை அல்லது தொழில்' },
                    { id: 'NO_PREFERENCE', nameEn: 'No Career Preference', nameTa: 'தொழில் மற்றும் வேலை எதிர்பார்ப்பு இல்லை' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setValue('careerTypePreference', c.id as any);
                        if (c.id === 'NO_PREFERENCE') {
                          setValue('preferredSectors', []);
                          setValue('expectedMinMonthlyIncome', '');
                        }
                      }}
                      className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-bold transition-all border flex items-center justify-center text-center cursor-pointer ${watchCareerType === c.id
                        ? 'bg-primary text-white border-primary shadow-xs'
                        : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                        }`}
                    >
                      {language === 'TA' ? c.nameTa : c.nameEn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-2">
                  {language === 'TA' ? 'விருப்பமான பணித் துறைகள்' : 'Preferred Employment Sectors'}
                </label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {EMPLOYMENT_SECTORS.map((sector) => {
                    const isSelected = watchPreferredSectors?.includes(sector.id);
                    return (
                      <button
                        key={sector.id}
                        type="button"
                        onClick={() => toggleSector(sector.id)}
                        className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${isSelected
                          ? 'bg-primary text-white border-primary shadow-xs ring-2 ring-[#D4AF37]/50'
                          : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:border-primary/40'
                          }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                        <span>{language === 'TA' ? sector.nameTa : sector.nameEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="max-w-md pt-2">
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  {language === 'TA' ? 'எதிர்பார்க்கும் குறைந்தபட்ச மாத வருமானம்' : 'Expected Minimum Monthly Income (₹)'}
                </label>
                <input
                  type="text"
                  {...register('expectedMinMonthlyIncome')}
                  className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. ASSET & BACKGROUND EXPECTATIONS */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <h3 className="text-base sm:text-xl font-black text-primary font-serif flex items-center gap-2">
            <Building className="w-5 h-5 text-[#D4AF37] shrink-0" />
            {language === 'TA' ? '3. சொத்து & குடும்ப எதிர்பார்ப்புகள்' : '3. Asset & Background Expectations'}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="p-4 rounded-2xl bg-[#FFFDF9] border border-gray-200 hover:border-primary/40 flex items-start gap-3 cursor-pointer select-none transition-all">
            <input
              type="checkbox"
              {...register('expectsRentalIncome')}
              className="w-4 h-4 rounded text-primary focus:ring-primary border-gray-300 accent-primary mt-0.5"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {language === 'TA' ? 'மாதாந்திர வாடகை வருமானம் உள்ள வரன் தேவை' : 'Expects Monthly Rental Income'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Commercial or residential rental properties</p>
            </div>
          </label>

          <label className="p-4 rounded-2xl bg-[#FFFDF9] border border-gray-200 hover:border-primary/40 flex items-start gap-3 cursor-pointer select-none transition-all">
            <input
              type="checkbox"
              {...register('expectsThottamLand')}
              className="w-4 h-4 rounded text-primary focus:ring-primary border-gray-300 accent-primary mt-0.5"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {language === 'TA' ? 'விவசாய நிலம் / தோட்டம் உள்ள வரன் தேவை' : 'Expects Agricultural Land / Thottam'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Agricultural background preferred</p>
            </div>
          </label>

          <label className="p-4 rounded-2xl bg-[#FFFDF9] border border-gray-200 hover:border-primary/40 flex items-start gap-3 cursor-pointer select-none transition-all">
            <input
              type="checkbox"
              {...register('expectsVacantLand')}
              className="w-4 h-4 rounded text-primary focus:ring-primary border-gray-300 accent-primary mt-0.5"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {language === 'TA' ? 'காலி மனை / அடுக்குமாடி குடியிருப்பு' : 'Expects Commercial / Vacant Land'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Plots or urban residential properties</p>
            </div>
          </label>

          <label className="p-4 rounded-2xl bg-[#FFFDF9] border border-gray-200 hover:border-primary/40 flex items-start gap-3 cursor-pointer select-none transition-all">
            <input
              type="checkbox"
              {...register('openToRemarriage')}
              className="w-4 h-4 rounded text-primary focus:ring-primary border-gray-300 accent-primary mt-0.5"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {language === 'TA' ? 'மறுமணம் / விவாகரத்து வரன்கள் சம்மதம்' : 'Open to Divorced / Remarriage Profiles'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">Willing to consider divorced or widowed alliances</p>
            </div>
          </label>
        </div>

        {/* Kulam / Koottam Expectations */}
        <div className="pt-4 border-t border-gray-100 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-black text-primary uppercase flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#D4AF37]" />
              <span>{language === 'TA' ? 'குலம் / கூட்டம் எதிர்பார்ப்புகள்' : 'Kulam / Koottam Preferences'}</span>
            </h4>
            {selfKulam && (
              <span className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                {language === 'TA' ? `உங்கள் குலம்: ${selfKulam}` : `Your Kulam: ${selfKulam}`}
              </span>
            )}
          </div>

          {availableKulams.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-700">
                  {language === 'TA'
                    ? `விருப்பமான ${koottamFieldMeta.title.split('(')[0].trim()} (${(watchPreferredKulams || []).length} / ${availableKulams.length} தேர்ந்தெடுக்கப்பட்டது):`
                    : `Preferred ${koottamFieldMeta.title} (${(watchPreferredKulams || []).length} / ${availableKulams.length} selected):`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = watchExcludeSelfKulam && selfKulam
                        ? availableKulams.filter((k) => k !== selfKulam)
                        : availableKulams;
                      setValue('preferredKulams', next);
                    }}
                    className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    {language === 'TA'
                      ? (watchExcludeSelfKulam ? 'அனைத்தையும் தேர்ந்தெடு (சொந்த குலம் தவிர)' : 'அனைத்தையும் தேர்ந்தெடு')
                      : (watchExcludeSelfKulam ? 'Select All (Except Self)' : 'Select All')}
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => setValue('preferredKulams', [])}
                    className="text-[11px] font-bold text-gray-500 hover:text-rose-600 hover:underline cursor-pointer"
                  >
                    {language === 'TA' ? 'அனைத்தையும் நீக்கு' : 'Clear All'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 sm:gap-2 max-h-52 overflow-y-auto p-3 rounded-2xl bg-[#FFFDF9] border border-primary/15">
                {availableKulams.map((kulam) => {
                  const isSelf = Boolean(selfKulam && kulam === selfKulam);
                  const isDisabled = Boolean(watchExcludeSelfKulam && isSelf);
                  const isSelected = !isDisabled && (watchPreferredKulams || []).includes(kulam);
                  return (
                    <button
                      key={kulam}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => toggleKulam(kulam)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border ${isDisabled
                        ? 'bg-rose-50 text-rose-400 border-rose-200 line-through cursor-not-allowed opacity-70'
                        : isSelected
                          ? 'bg-primary text-white border-primary shadow-2xs cursor-pointer'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40 cursor-pointer'
                        }`}
                      title={isDisabled ? (language === 'TA' ? 'சொந்த குலம் (தவிர்க்கப்பட்டது)' : 'Self Kulam (Excluded)') : formatKoottamLabel(kulam, language)}
                    >
                      {formatKoottamLabel(kulam, language)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Profile Caste Visibility Preference */}
          <div className="pt-4 border-t border-primary/10 space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase">
                {language === 'TA' ? 'உங்கள் சுயவிவரத்தை யாருக்குக் காண்பிக்க வேண்டும்?' : 'Who Can View Your Profile? (Caste Visibility)'}
              </label>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {language === 'TA'
                  ? 'இயல்பாக உங்கள் சொந்த சாதிக்கு மட்டுமே காண்பிக்கப்படும். தேவைப்பட்டால் தேர்ந்தெடுக்கப்பட்ட சாதிகள் அல்லது அனைத்து சாதிகளுக்கும் மாற்றலாம்.'
                  : 'By default, your profile is shown only to your own caste. You can optionally allow selective castes or all castes.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  id: 'MY_CASTE',
                  labelTa: 'என் சாதிக்கு மட்டும் காண்பி',
                  labelEn: 'Show to My Caste Only',
                },
                {
                  id: 'SELECTIVE_CASTE',
                  labelTa: 'தேர்ந்தெடுக்கப்பட்ட சாதிகளுக்கு மட்டும்',
                  labelEn: 'Show to Selective Castes',
                },
                {
                  id: 'ALL_CASTE',
                  labelTa: 'அனைத்து சாதிகளுக்கும் காண்பி',
                  labelEn: 'Show to All Castes',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setValue('casteVisibility', opt.id as any)}
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center text-center cursor-pointer ${
                    watchCasteVisibility === opt.id
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {language === 'TA' ? opt.labelTa : opt.labelEn}
                </button>
              ))}
            </div>

            {watchCasteVisibility === 'SELECTIVE_CASTE' && (
              <div className="space-y-2 p-3 rounded-2xl bg-[#FFFDF9] border border-primary/15">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-gray-700">
                    {language === 'TA'
                      ? `அனுமதிக்கப்பட்ட சாதிகளைத் தேர்ந்தெடுக்கவும் (${(watchVisibleToCastes || []).length})`
                      : `Select Allowed Castes (${(watchVisibleToCastes || []).length})`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setValue('visibleToCastes', CASTE_OPTIONS.map((c) => c.value))}
                      className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      {language === 'TA' ? 'அனைத்தையும் தேர்ந்தெடு' : 'Select All'}
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setValue('visibleToCastes', [])}
                      className="text-[11px] font-bold text-gray-500 hover:text-rose-600 hover:underline cursor-pointer"
                    >
                      {language === 'TA' ? 'நீக்கு' : 'Clear'}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
                  {CASTE_OPTIONS.filter((c) => !['No Caste', 'Inter-Caste', 'Caste No Bar', 'Other'].includes(c.value)).map((c) => {
                    const isSelected = (watchVisibleToCastes || []).includes(c.value);
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => toggleVisibleCaste(c.value)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-2xs'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                        }`}
                      >
                        {language === 'TA' ? c.labelTa : c.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Compatible Porutham Nakshatras (Partner Star Expectations) */}
          <div className="pt-4 border-t border-gray-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs sm:text-sm font-black text-primary uppercase flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span>{language === 'TA' ? 'பொருத்தமான நட்சத்திர எதிர்பார்ப்புகள்' : 'Compatible Porutham Nakshatras'}</span>
              </label>
              {(watchPorutham || []).length > 0 && (
                <button
                  type="button"
                  onClick={() => setValue('poruthaNakshatram', [])}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  {language === 'TA' ? 'அனைத்தையும் நீக்கு' : 'Clear All'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-3 rounded-2xl border border-primary/15 bg-[#FFFDF9]">
              {allNakshatras.map((nak) => {
                const isSelected = watchPorutham?.includes(nak.value);
                return (
                  <button
                    key={nak.value}
                    type="button"
                    onClick={() => togglePoruthaNakshatra(nak.value)}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all border cursor-pointer ${isSelected
                      ? 'bg-[#D4AF37] text-gray-950 border-[#D4AF37] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-primary/40'
                      }`}
                  >
                    {language === 'TA' ? nak.ta : nak.en}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. LOCATION PREFERENCES & NOTES */}
      <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-primary/15 shadow-sm space-y-4 sm:space-y-6">
        <div className="border-b border-primary/10 pb-3 sm:pb-4">
          <h3 className="text-base sm:text-xl font-black text-primary font-serif flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#D4AF37] shrink-0" />
            {language === 'TA' ? '4. இருப்பிட விருப்பம் & பரிந்துரை விவரங்கள்' : '4. Location Preferences & Reference'}
          </h3>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'வரன் தேடும் தூர எல்லை' : 'Search Distance Radius Limit'}
            </label>
            <select
              {...register('distanceRadiusKm', { valueAsNumber: true })}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:bg-white focus:outline-none transition-all"
            >
              {DISTANCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {language === 'TA' ? opt.labelTa : opt.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-2">
              {language === 'TA' ? 'விருப்பமான பகுதியின் தன்மை' : 'Preferred Living Environment'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {[
                { id: 'METRO', nameEn: 'Metro / Tier-1 City', nameTa: 'பெருநகரம்' },
                { id: 'SEMI_URBAN', nameEn: 'Town / Semi-Urban', nameTa: 'நகரம் / பேரூர்' },
                { id: 'VILLAGE', nameEn: 'Village / Rural', nameTa: 'கிராமப்புறம்' },
                { id: 'ANY', nameEn: 'Any Location', nameTa: 'எந்த இடமும்' },
              ].map((la) => (
                <button
                  key={la.id}
                  type="button"
                  onClick={() => setValue('livingAreaType', la.id as any)}
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center text-center cursor-pointer ${watchLivingArea === la.id
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-[#FFFDF9] text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                >
                  {language === 'TA' ? la.nameTa : la.nameEn}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                {language === 'TA' ? 'விருப்பமான நகரம் 1' : 'Top Preferred City 1'}
              </label>
              <input
                type="text"
                {...register('preferredCity1')}
                className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                {language === 'TA' ? 'விருப்பமான நகரம் 2' : 'Top Preferred City 2'}
              </label>
              <input
                type="text"
                {...register('preferredCity2')}
                className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                {language === 'TA' ? 'விருப்பமான நகரம் 3' : 'Top Preferred City 3'}
              </label>
              <input
                type="text"
                {...register('preferredCity3')}
                className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'அறிமுகம் / பரிந்துரை செய்தவர்' : 'Referred By / Contact Reference'}
            </label>
            <input
              type="text"
              {...register('referredBy')}
              className="w-full h-11 px-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
              {language === 'TA' ? 'பிற எதிர்பார்ப்புகள் & குறிப்புகள்' : 'Open Expectations & Family Notes'}
            </label>
            <textarea
              rows={3}
              {...register('partnerExpectationsNotes')}
              className="w-full p-3.5 rounded-xl border border-gray-300 bg-[#FFFDF9] text-gray-900 font-medium text-sm focus:border-primary focus:outline-none transition-all"
            />
          </div>

          {/* Expected Seer / Dowry Details */}
          <div className="pt-4 border-t border-primary/10">
            <h4 className="text-xs font-bold text-primary uppercase mb-3 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-[#D4AF37]" />
              {gender === 'FEMALE'
                ? (language === 'TA' ? 'வழங்கும் சீர்வரிசை விவரங்கள்' : 'Seer / Dowry Expected to Provide')
                : (language === 'TA' ? 'எதிர்பார்க்கும் சீர்வரிசை / அன்பளிப்பு விவரங்கள்' : 'Expected Seer / Dowry Overview')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">
                  {language === 'TA' ? 'தங்கம் / பவுன்' : 'Gold (in Pavun)'}
                </label>
                <input
                  type="text"
                  {...register('goldPavun')}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-xs font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">
                  {language === 'TA' ? 'ரொக்கம் / பணம்' : 'Cash / Deposit'}
                </label>
                <input
                  type="text"
                  {...register('seerCash')}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-xs font-medium"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">
                  {language === 'TA' ? 'வாகனம்' : 'Vehicle (Car / Two Wheeler)'}
                </label>
                <input
                  type="text"
                  {...register('seerVehicle')}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-[#FFFDF9] text-xs font-medium"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-0 justify-between items-center pt-3 sm:pt-4">
        <button
          type="button"
          onClick={onPrev}
          className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 sm:px-8 py-3.5 rounded-full font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{language === 'TA' ? 'முந்தைய படி' : 'Back to Step 2'}</span>
        </button>

        <button
          type="submit"
          className="w-full sm:w-auto bg-primary hover:bg-primary-light text-white px-8 sm:px-10 py-3.5 rounded-full font-extrabold text-sm sm:text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{language === 'TA' ? 'நிறைவு செய்ய →' : 'Continue to Complete →'}</span>
        </button>
      </div>
    </form>
  );
}
