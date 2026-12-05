'use client';

import React, { useState, useEffect } from 'react';
import { Step1PersonalInfo } from './Step1PersonalInfo';
import { Step2FamilyDetails } from './Step2FamilyDetails';
import { Step3Expectations } from './Step3Expectations';
import { Step4Payment } from './Step4Payment';
import AkshayamProfileView from '@/frontend/components/profile/AkshayamProfileView';
import { useLanguage } from '@/frontend/context/LanguageContext';
import { BRANDING } from '@/constants/branding';
import BrandLogo from '../BrandLogo';
import { ShieldCheck, Sparkles, CheckCircle2, Heart, ArrowLeft, Eye, Lock, Check, User, Users } from 'lucide-react';

interface ProfileWizardProps {
  language?: 'TA' | 'EN';
  hideHeader?: boolean;
  initialData?: any;
}

const STORAGE_KEY = 'namma_matrimony_draft';
const COMPLETED_STEPS_KEY = 'namma_matrimony_completed_steps';

export const STEP_THEMES = [
  {
    step: 0,
    titleEn: 'Basic Details',
    titleTa: 'அடிப்படை விவரம்',
    shortTa: 'அடிப்படை விவரம்',
    shortEn: 'Basic Details',
    tagTa: 'படி 1 • அடிப்படை',
    tagEn: 'Step 1 • Basic',
    // Theme: Royal Burgundy / Wine Blush
    colorName: 'Step 1',
    primary: '#800020',
    gradient: 'from-rose-950 via-[#800020] to-rose-800',
    formBgGradient: 'bg-gradient-to-b from-[#FFEBEF] via-[#FFF6F8] to-[#FFEBEF]',
    ambientGlow: 'bg-rose-400',
    cardBg: 'bg-gradient-to-b from-[#FFEBEF] via-[#FFF6F8] to-[#FFEBEF]',
    bgCardBorder: 'border-rose-300',
    tabActive: 'bg-[#800020] text-white shadow-md ring-2 ring-rose-500/30 border-[#800020]',
    tabInactive: 'bg-white/80 text-rose-900 border-rose-200 hover:bg-rose-50',
    tabCompleted: 'bg-rose-100/90 text-rose-900 border-rose-300',
    badge: 'bg-rose-100 text-rose-950 border-rose-300',
    dotColor: 'bg-[#800020]',
    accentText: 'text-[#800020]',
    chipNumber: 'bg-[#800020] text-white',
  },
  {
    step: 1,
    titleEn: 'Family & Career',
    titleTa: 'குடும்பம் & பணி',
    shortTa: 'குடும்பம் & பணி',
    shortEn: 'Family & Career',
    tagTa: 'படி 2 • குடும்பம்',
    tagEn: 'Step 2 • Family',
    // Theme: Warm Golden Amber / Saffron Cream
    colorName: 'Step 2',
    primary: '#D97706',
    gradient: 'from-amber-600 via-[#D97706] to-[#F59E0B]',
    formBgGradient: 'bg-gradient-to-b from-[#FFF2D6] via-[#FFFBF0] to-[#FFF2D6]',
    ambientGlow: 'bg-amber-400',
    cardBg: 'bg-gradient-to-b from-[#FFF2D6] via-[#FFFBF0] to-[#FFF2D6]',
    bgCardBorder: 'border-amber-300',
    tabActive: 'bg-[#D97706] text-white shadow-md ring-2 ring-amber-500/30 border-[#D97706]',
    tabInactive: 'bg-white/80 text-amber-950 border-amber-200 hover:bg-amber-50',
    tabCompleted: 'bg-amber-100/90 text-amber-950 border-amber-300',
    badge: 'bg-amber-100 text-amber-950 border-amber-300',
    dotColor: 'bg-[#D97706]',
    accentText: 'text-[#B45309]',
    chipNumber: 'bg-[#D97706] text-white',
  },
  {
    step: 2,
    titleEn: 'Preferences',
    titleTa: 'எதிர்பார்ப்புகள்',
    shortTa: 'எதிர்பார்ப்புகள்',
    shortEn: 'Preferences',
    tagTa: 'படி 3 • எதிர்பார்ப்பு',
    tagEn: 'Step 3 • Preferences',
    // Theme: Deep Ocean Teal / Emerald Mint
    colorName: 'Step 3',
    primary: '#0D9488',
    gradient: 'from-teal-800 via-[#0D9488] to-emerald-600',
    formBgGradient: 'bg-gradient-to-b from-[#E0F6F1] via-[#F2FBF8] to-[#E0F6F1]',
    ambientGlow: 'bg-teal-400',
    cardBg: 'bg-gradient-to-b from-[#E0F6F1] via-[#F2FBF8] to-[#E0F6F1]',
    bgCardBorder: 'border-teal-300',
    tabActive: 'bg-[#0D9488] text-white shadow-md ring-2 ring-teal-500/30 border-[#0D9488]',
    tabInactive: 'bg-white/80 text-teal-950 border-teal-200 hover:bg-teal-50',
    tabCompleted: 'bg-teal-100/90 text-teal-950 border-teal-300',
    badge: 'bg-teal-100 text-teal-950 border-teal-300',
    dotColor: 'bg-[#0D9488]',
    accentText: 'text-[#0D9488]',
    chipNumber: 'bg-[#0D9488] text-white',
  },
  {
    step: 3,
    titleEn: 'Review',
    titleTa: 'சரிபார்த்தல்',
    shortTa: 'சரிபார்த்தல்',
    shortEn: 'Review',
    tagTa: 'படி 4 • சரிபார்த்தல்',
    tagEn: 'Step 4 • Review',
    // Theme: Royal Indigo / Lavender Sapphire
    colorName: 'Step 4',
    primary: '#4F46E5',
    gradient: 'from-indigo-800 via-[#4F46E5] to-purple-600',
    formBgGradient: 'bg-gradient-to-b from-[#E2E6FB] via-[#F4F6FE] to-[#E2E6FB]',
    ambientGlow: 'bg-indigo-400',
    cardBg: 'bg-gradient-to-b from-[#E2E6FB] via-[#F4F6FE] to-[#E2E6FB]',
    bgCardBorder: 'border-indigo-300',
    tabActive: 'bg-[#4F46E5] text-white shadow-md ring-2 ring-indigo-500/30 border-[#4F46E5]',
    tabInactive: 'bg-white/80 text-indigo-950 border-indigo-200 hover:bg-indigo-50',
    tabCompleted: 'bg-indigo-100/90 text-indigo-950 border-indigo-300',
    badge: 'bg-indigo-100 text-indigo-950 border-indigo-300',
    dotColor: 'bg-[#4F46E5]',
    accentText: 'text-[#4F46E5]',
    chipNumber: 'bg-[#4F46E5] text-white',
  },
];

export default function ProfileWizard({
  language: propLang,
  hideHeader = false,
  initialData,
}: ProfileWizardProps) {
  const { language: contextLang, toggleLanguage } = useLanguage();
  const language = propLang || contextLang || 'TA';

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<any>(initialData || {});
  const [gender, setGender] = useState<string>(initialData?.gender || 'MALE');
  const [completedProfile, setCompletedProfile] = useState<any | null>(null);

  // Track completion status of steps to enforce sequential completion
  const [completedSteps, setCompletedSteps] = useState<{ [step: number]: boolean }>({
    0: false,
    1: false,
    2: false,
  });

  // Restore draft or check for completed profile view
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('new') === 'true') {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(COMPLETED_STEPS_KEY);
        const userMobile = localStorage.getItem('namma_user_mobile');
        setFormData(userMobile ? { whatsappNumber: userMobile } : {});
        setCompletedSteps({ 0: false, 1: false, 2: false });
        setCurrentStep(0);
        return;
      }

      if (urlParams.get('view') === 'profile') {
        const savedProf = localStorage.getItem('namma_matrimony_profile');
        if (savedProf) {
          setCompletedProfile(JSON.parse(savedProf));
          return;
        }
      }

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setFormData(parsed);
        if (parsed.gender) setGender(parsed.gender);
      } else if (urlParams.get('lookingFor')) {
        const lookingForParam = urlParams.get('lookingFor');
        const candidateGender = lookingForParam === 'BRIDE' ? 'MALE' : 'FEMALE';
        const casteParam = urlParams.get('caste');
        const areaParam = urlParams.get('area');
        const doshamParam = urlParams.get('dosham');
        const financialParam = urlParams.get('financial');
        const rasiParam = urlParams.get('rasi');
        const nakshatraParam = urlParams.get('nakshatra');

        setGender(candidateGender);
        setFormData({
          gender: candidateGender,
          caste: casteParam && casteParam !== 'Any' ? casteParam : '',
          city: areaParam && areaParam !== 'Any' ? areaParam : '',
          doshams: doshamParam && doshamParam !== 'Any' ? [doshamParam] : [],
          familyStatus: financialParam && financialParam !== 'Any' ? financialParam : 'MIDDLE_CLASS',
          rasi: rasiParam && rasiParam !== 'Any' ? rasiParam : '',
          nakshatra: nakshatraParam && nakshatraParam !== 'Any' ? nakshatraParam : '',
        });
      }

      const savedSteps = localStorage.getItem(COMPLETED_STEPS_KEY);
      if (savedSteps) {
        try {
          const parsedSteps = JSON.parse(savedSteps);
          if (parsedSteps && typeof parsedSteps === 'object') {
            setCompletedSteps(parsedSteps);
          }
        } catch { }
      }
    } catch (e) {
      console.error('Failed to restore draft', e);
    }
  }, []);

  // Auto-scroll to top smoothly when step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  const updateFormData = (stepData: any) => {
    const updated = { ...formData, ...stepData };
    setFormData(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save draft', e);
    }
  };

  const handleStep1Next = (data: any) => {
    updateFormData(data);
    if (data.whatsappNumber) {
      const clean = data.whatsappNumber.replace(/\D/g, '').slice(-10);
      if (clean.length === 10) {
        localStorage.setItem('namma_user_mobile', clean);
      }
    }
    if (data.username) {
      localStorage.setItem('namma_thanivivaram_username', data.username);
      localStorage.setItem('namma_user_name', data.username);
      localStorage.setItem('namma_thanivivaram_active', 'true');
    }
    if (data.gender) setGender(data.gender);
    setCompletedSteps((prev) => {
      const updated = { ...prev, 0: true };
      try {
        localStorage.setItem(COMPLETED_STEPS_KEY, JSON.stringify(updated));
      } catch { }
      return updated;
    });
    setCurrentStep(1);
  };

  const handleStep2Next = (data: any) => {
    updateFormData(data);
    setCompletedSteps((prev) => {
      const updated = { ...prev, 1: true };
      try {
        localStorage.setItem(COMPLETED_STEPS_KEY, JSON.stringify(updated));
      } catch { }
      return updated;
    });
    setCurrentStep(2);
  };

  const handleStep3Next = (data: any) => {
    updateFormData(data);
    setCompletedSteps((prev) => {
      const updated = { ...prev, 2: true };
      try {
        localStorage.setItem(COMPLETED_STEPS_KEY, JSON.stringify(updated));
      } catch { }
      return updated;
    });
    setCurrentStep(3);
  };

  // Determine completion of steps based on validated state or persistent keys
  const isStep1Completed = Boolean(
    completedSteps[0] ||
    (formData?.fullName && formData?.whatsappNumber && formData?.dob && formData?.caste && formData?.city)
  );

  const isStep2Completed = Boolean(
    completedSteps[1] ||
    (isStep1Completed && formData?.fatherName && formData?.motherName)
  );

  const isStep3Completed = Boolean(
    completedSteps[2] ||
    (isStep2Completed && (formData?.expectedAgeGap !== undefined || formData?.careerTypePreference || formData?.preferredSectors))
  );

  // Check if a step is locked for filling
  const isStepLocked = (stepIndex: number): boolean => {
    if (stepIndex === 0) return false;
    if (stepIndex === 1) return !isStep1Completed;
    if (stepIndex === 2) return !isStep1Completed || !isStep2Completed;
    if (stepIndex === 3) return !isStep1Completed || !isStep2Completed || !isStep3Completed;
    return false;
  };

  // Check if step is done
  const isStepDone = (stepIndex: number): boolean => {
    if (stepIndex === 0) return isStep1Completed;
    if (stepIndex === 1) return isStep2Completed;
    if (stepIndex === 2) return isStep3Completed;
    return false;
  };

  const isCurrentStepLocked = isStepLocked(currentStep);
  const currentTheme = STEP_THEMES[currentStep] || STEP_THEMES[0];

  if (completedProfile) {
    return (
      <AkshayamProfileView
        profile={completedProfile}
        language={language}
        onEdit={() => {
          setCompletedProfile(null);
          setCurrentStep(0);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] py-3 sm:py-8 px-2 sm:px-6 lg:px-8 font-sans selection:bg-primary/20 relative">
      <div className={`max-w-4xl mx-auto ${currentTheme.formBgGradient} rounded-2xl sm:rounded-3xl shadow-xl sm:shadow-2xl border-2 ${currentTheme.bgCardBorder} overflow-hidden relative transition-all duration-500 z-10`}>
        {/* Subtle Ambient Background Glow strictly inside the form container */}
        <div className={`absolute top-0 -left-12 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-40 transition-all duration-700 ${currentTheme.ambientGlow}`}></div>
        <div className={`absolute bottom-0 -right-12 w-64 h-64 rounded-full blur-3xl pointer-events-none opacity-35 transition-all duration-700 ${currentTheme.ambientGlow}`}></div>

        {/* Dynamic Top Stripe in each step's distinct color theme */}
        <div className={`h-2.5 sm:h-3.5 w-full bg-gradient-to-r ${currentTheme.gradient} transition-all duration-500`}></div>

        <div className="p-3.5 sm:p-8 md:p-10 relative z-10">

          {/* Header Bar */}
          {!hideHeader && (
            <div className="flex justify-between items-center mb-6 sm:mb-8 border-b border-primary/10 pb-3 sm:pb-4 gap-2">
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (currentStep > 0) {
                      setCurrentStep(currentStep - 1);
                    } else if (typeof window !== 'undefined' && window.history.length > 1) {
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

                <a href="/" className="inline-flex items-center gap-2 shrink-0">
                  <BrandLogo size="md" />
                </a>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {/* Bilingual Switcher */}
                <div
                  className="flex items-center gap-1.5 sm:gap-2 cursor-pointer bg-primary/5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border border-primary/15 select-none"
                  onClick={toggleLanguage}
                  title="Translate English / தமிழ்"
                >
                  <span className={`text-[11px] sm:text-xs font-bold ${language !== 'TA' ? 'text-primary' : 'text-gray-400'}`}>
                    Eng
                  </span>
                  <div className="relative inline-flex h-4.5 w-8 sm:h-5 sm:w-9 shrink-0 items-center rounded-full bg-primary transition-colors shadow-inner">
                    <span
                      className={`inline-block h-3 w-3 sm:h-3.5 sm:w-3.5 transform rounded-full bg-white transition-transform shadow-xs ${language === 'TA' ? 'translate-x-[18px] sm:translate-x-[20px]' : 'translate-x-0.5 sm:translate-x-1'
                        }`}
                    />
                  </div>
                  <span className={`text-[11px] sm:text-xs font-bold ${language === 'TA' ? 'text-primary' : 'text-gray-400'}`}>
                    தமிழ்
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Heading Banner with Distinct Page Color Tag */}
          <div className="mb-6 sm:mb-8 text-center">
            {/* Step Color Indicator Badge */}
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full ${currentTheme.badge} text-xs font-black shadow-2xs mb-2.5 border transition-all duration-300`}>
              <span className={`w-2.5 h-2.5 rounded-full ${currentTheme.dotColor} animate-pulse`}></span>
              <span>{language === 'TA' ? currentTheme.tagTa : currentTheme.tagEn}</span>
              <span className="text-gray-300">•</span>
              <span>{language === 'TA' ? currentTheme.titleTa : currentTheme.titleEn}</span>
              {isCurrentStepLocked && (
                <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold ml-1">
                  <Eye className="w-3 h-3" />
                  {language === 'TA' ? 'பார்வை மட்டும்' : 'View Only'}
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-primary font-serif tracking-tight">
              {language === 'TA' ? 'வரன் பதிவு' : 'Profile Registration'}
            </h1>
            <p className="text-gray-600 text-xs sm:text-sm md:text-base font-medium mt-1 sm:mt-1.5 max-w-xl mx-auto px-1">
              {language === 'TA'
                ? 'படி 1-ஐ பூர்த்தி செய்து, அனைத்து விவரங்களையும் எளிதாக பதிவு செய்யவும்.'
                : 'Complete Step 1 and easily register all profile details.'}
            </p>
          </div>

          {/* 4-Step Interactive Navigation Bar (With Distinct Colors & Preview Access) */}
          <div className="mb-6 sm:mb-8 relative z-10">
            {/* Desktop & Tablet Navigation Stepper */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              {STEP_THEMES.map((theme, idx) => {
                const isActive = idx === currentStep;
                const isCompleted = isStepDone(idx);
                const isLocked = isStepLocked(idx);

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentStep(idx)}
                    className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border text-left transition-all duration-300 flex flex-col justify-between cursor-pointer relative group ${isActive
                      ? theme.tabActive
                      : isCompleted
                        ? `${theme.tabCompleted} hover:shadow-xs`
                        : `${theme.tabInactive} hover:shadow-xs`
                      }`}
                    title={
                      isLocked
                        ? (language === 'TA' ? 'முன்னோட்டப் பார்வை (கேள்விகளைப் பார்க்க கிளிக் செய்க)' : 'Preview Mode (Click to inspect questions)')
                        : (language === 'TA' ? 'இந்தப் பக்கத்திற்குச் செல்க' : 'Switch to this step')
                    }
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-black transition-colors ${isActive
                            ? 'bg-white text-gray-900 shadow-xs'
                            : isCompleted
                              ? `${theme.chipNumber}`
                              : 'bg-white/80 border border-gray-300 text-gray-700'
                            }`}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider ${isActive ? 'text-white/90' : 'text-gray-600'}`}>
                          {language === 'TA' ? `படி ${idx + 1}` : `Step ${idx + 1}`}
                        </span>
                      </div>

                      {/* Status indicator: Completed / Active / Preview */}
                      {isCompleted ? (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${isActive ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{language === 'TA' ? 'முடிந்தது' : 'Done'}</span>
                        </span>
                      ) : isLocked ? (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>
                          <Eye className="w-3 h-3 text-amber-600" />
                          <span>{language === 'TA' ? 'பார்வை' : 'Preview'}</span>
                        </span>
                      ) : (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'}`}>
                          {isActive ? (language === 'TA' ? 'நிரப்புகிறீர்கள்' : 'Active') : (language === 'TA' ? 'தயார்' : 'Ready')}
                        </span>
                      )}
                    </div>

                    <div className="pt-0.5">
                      <p className={`text-xs sm:text-sm font-extrabold truncate ${isActive ? 'text-white' : 'text-gray-900'}`}>
                        {language === 'TA' ? theme.shortTa : theme.shortEn}
                      </p>
                    </div>

                    {/* Bottom Progress Underline */}
                    <div
                      className={`h-1.5 w-full rounded-full mt-2 transition-all duration-300 ${isActive
                        ? 'bg-white'
                        : isCompleted
                          ? theme.dotColor
                          : 'bg-gray-200'
                        }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Quick helper note about previewing pages */}
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-gray-500 px-1">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{language === 'TA' ? 'எந்த பக்கத்தின் மீதும் கிளிக் செய்து கேட்கப்படும் தகவல்களை முன்கூட்டியே பார்வையிடலாம்.' : 'Click on any step card above to preview all questions in advance.'}</span>
              </span>
              <span className="font-bold text-gray-600">
                {language === 'TA' ? `படி ${currentStep + 1} / 4` : `Step ${currentStep + 1} of 4`}
              </span>
            </div>
          </div>

          {/* Step Views (Protected with fieldset disabled during preview mode) */}
          <div className="relative">
            <fieldset disabled={isCurrentStepLocked} className={`border-0 p-0 m-0 min-w-0 ${isCurrentStepLocked ? 'pointer-events-none opacity-85 select-none' : ''}`}>
              {currentStep === 0 && (
                <Step1PersonalInfo
                  onNext={handleStep1Next}
                  language={language}
                  initialData={formData}
                  onGenderChange={setGender}
                />
              )}

              {currentStep === 1 && (
                <Step2FamilyDetails
                  onNext={handleStep2Next}
                  onPrev={() => setCurrentStep(0)}
                  language={language}
                  initialData={formData}
                  gender={gender}
                />
              )}

              {currentStep === 2 && (
                <Step3Expectations
                  onNext={handleStep3Next}
                  onPrev={() => setCurrentStep(1)}
                  language={language}
                  initialData={formData}
                  gender={gender}
                />
              )}

              {currentStep === 3 && (
                <Step4Payment
                  onComplete={(profileData) => {
                    if (profileData) {
                      setCompletedProfile(profileData);
                    } else {
                      window.location.href = '/';
                    }
                  }}
                  onPrev={() => setCurrentStep(2)}
                  language={language}
                  initialData={formData}
                />
              )}
            </fieldset>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="mt-8 sm:mt-12 border-t border-primary/10 py-8 sm:py-10 max-w-4xl mx-auto px-2 sm:px-4 text-center relative z-10">
        <div className="flex flex-col items-center justify-center space-y-3 sm:space-y-4">
          <BrandLogo size="md" />
          <p className="text-gray-600 text-xs sm:text-sm max-w-lg leading-relaxed px-2 break-words">
            {language === 'TA' ? BRANDING.subTaglineTamil : BRANDING.subTagline}
          </p>
          <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-primary/5 text-primary text-[11px] sm:text-xs font-semibold px-3 sm:px-4 py-1.5 rounded-full border border-primary/15">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span>
              {language === 'TA'
                ? '100% இலவசமான நம்பிக்கையான திருமண வரன் மையம்'
                : '100% Free & Trusted Matrimonial Platform'}
            </span>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 pt-4 border-t border-gray-200/60 text-center text-xs text-gray-400 px-2 leading-relaxed break-words">
          © {new Date().getFullYear()} {BRANDING.brandName}. {language === 'TA' ? 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.' : 'All rights reserved.'}
        </div>
      </footer>
    </div>
  );
}
