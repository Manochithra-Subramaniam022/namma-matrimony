export interface DummyProfile {
  id: string;
  displayId: string;
  registrationId: string;
  name: string;
  fullName: string;
  gender: 'FEMALE' | 'MALE';
  age: number;
  dob: string;
  height: number;
  heightCm: number;
  weight?: string;
  bloodGroup?: string;
  maritalStatus: string;
  motherTongue: string;
  caste: string;
  subCaste?: string;
  koottam?: string;
  gothram?: string;
  education: string;
  educationDetails?: string;
  workNature: 'PRIVATE' | 'GOVERNMENT' | 'BUSINESS' | 'PROFESSIONAL';
  designation: string;
  companyName: string;
  annualIncome: string;
  monthlyIncome: string;
  city: string;
  workCity: string;
  nativePlace: string;
  rasi: string;
  nakshatra: string;
  lagnam: string;
  dosham: string;
  sevvaiDosham?: string;
  raguKethuDosham?: string;
  dasaRemaining?: string;
  photoUrl?: string | null;
  fatherName: string;
  fatherOccupation: string;
  motherName: string;
  motherOccupation: string;
  brothersCount?: number;
  sistersCount?: number;
  familyStatus?: string;
  familyType?: string;
  aboutMe?: string;
  expectation?: string;
  jathakamUrl?: string;
  horoscopeUrl?: string;
  isDummy: boolean;
  isSample: boolean;
  family?: {
    fatherName: string;
    fatherOccupation: string;
    motherName: string;
    motherOccupation: string;
    brothersCount: number;
    sistersCount: number;
    familyStatus: string;
    familyType: string;
    nativePlace: string;
    currentResidence: string;
    siblings?: Array<{ name: string; relation: string; status: string }>;
  };
  expectations?: {
    expectedEducation: string;
    expectedProfession: string;
    expectedCaste: string;
    expectedLocation: string;
    ageDifference: string;
  };
  jathagamData?: {
    rasi: string;
    nakshatram: string;
    lagnam: string;
    dosham: string;
    fatherName: string;
    motherName: string;
  };
}

export const DUMMY_PROFILES: DummyProfile[] = [
  // --- 1. BRIDE 1 (Kongu Vellalar, Software Engineer, Coimbatore) ---
  {
    id: 'dummy-101',
    displayId: 'NM-DEMO-101',
    registrationId: 'NM-DEMO-101',
    jathakamUrl: '/demo-jathagam/NM-DEMO-101.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-101.svg',
    name: 'க. பிரியதர்ஷினி',
    fullName: 'க. பிரியதர்ஷினி (Priyadarshini K)',
    gender: 'FEMALE',
    age: 24,
    dob: '2001-05-14',
    height: 162,
    heightCm: 162,
    weight: '54 kg',
    bloodGroup: 'B+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'கொங்கு வேளாளர்',
    subCaste: 'கொங்கு வெள்ளாள கவுண்டர்',
    koottam: 'பொருளந்தை',
    education: 'B.E (Computer Science & Engineering)',
    educationDetails: 'PSG College of Technology, Coimbatore',
    workNature: 'PRIVATE',
    designation: 'Senior Software Engineer',
    companyName: 'Cognizant Technology Solutions, Coimbatore',
    annualIncome: '₹9,60,000 / year',
    monthlyIncome: '₹80,000 / month',
    city: 'கோயம்புத்தூர்',
    workCity: 'கோயம்புத்தூர்',
    nativePlace: 'ஈரோடு',
    rasi: 'ரிஷபம்',
    nakshatra: 'ரோகிணி',
    lagnam: 'சிம்மம்',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'சந்திர தசை இருப்பு 4 ஆண்டுகள் 2 மாதங்கள்',
    photoUrl: null,
    fatherName: 'க. சிவக்குமார்',
    fatherOccupation: 'ஜவுளி மொத்த வியாபாரம் (Textile Business)',
    motherName: 'சி. வசந்தா',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 1,
    sistersCount: 0,
    familyStatus: 'உயர் நடுத்தர குடும்பம் (Upper Middle Class)',
    familyType: 'அணு குடும்பம் (Nuclear Family)',
    aboutMe: 'அமைதியான நற்குணமும் பாரம்பரிய கலாச்சார மதிப்பும் கொண்டவர். குடும்பத்துடன் நல்ல பிணைப்புடன் வாழ்பவர்.',
    expectation: 'B.E / B.Tech / MBA படித்த நல்ல குடும்பப் பின்னணி உள்ள வரன் எதிர்பார்க்கப்படுகிறது.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'க. சிவக்குமார்',
      fatherOccupation: 'ஜவுளி மொத்த வியாபாரம் (Textile Business)',
      motherName: 'சி. வசந்தா',
      motherOccupation: 'இல்லத்தரசி (Homemaker)',
      brothersCount: 1,
      sistersCount: 0,
      familyStatus: 'உயர் நடுத்தர குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'ஈரோடு',
      currentResidence: 'கோயம்புத்தூர்',
      siblings: [{ name: 'கார்த்திக்', relation: 'ELDER_BROTHER', status: 'திருமணமானவர் (B.E, TCS)' }],
    },
    expectations: {
      expectedEducation: 'B.E / B.Tech / MBA / MS',
      expectedProfession: 'மென்பொருள் துறை அல்லது சொந்த தொழில்',
      expectedCaste: 'கொங்கு வேளாளர்',
      expectedLocation: 'கோயம்புத்தூர் / திருப்பூர் / ஈரோடு / சென்னை',
      ageDifference: '1 முதல் 4 வருடங்கள் வரை',
    },
    jathagamData: {
      rasi: 'ரிஷபம்',
      nakshatram: 'ரோகிணி',
      lagnam: 'சிம்மம்',
      dosham: 'சுத்தம்',
      fatherName: 'க. சிவக்குமார்',
      motherName: 'சி. வசந்தா',
    },
  },

  // --- 2. BRIDE 2 (Nadar, Doctor / MBBS, Chennai) ---
  {
    id: 'dummy-102',
    displayId: 'NM-DEMO-102',
    registrationId: 'NM-DEMO-102',
    jathakamUrl: '/demo-jathagam/NM-DEMO-102.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-102.svg',
    name: 'சி. காயத்ரி',
    fullName: 'டாக்டர் சி. காயத்ரி (Dr. S. Gayathri MBBS, DNB)',
    gender: 'FEMALE',
    age: 26,
    dob: '1999-08-22',
    height: 158,
    heightCm: 158,
    weight: '52 kg',
    bloodGroup: 'O+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'நாடார்',
    subCaste: 'கிராமணி நாடார்',
    koottam: 'Discuss',
    education: 'MBBS, DNB (General Medicine)',
    educationDetails: 'Madras Medical College (MMC), Chennai',
    workNature: 'PROFESSIONAL',
    designation: 'Duty Medical Officer',
    companyName: 'Apollo Hospitals, Greams Road, Chennai',
    annualIncome: '₹14,40,000 / year',
    monthlyIncome: '₹1,20,000 / month',
    city: 'சென்னை',
    workCity: 'சென்னை',
    nativePlace: 'விருதுநகர்',
    rasi: 'துலாம்',
    nakshatra: 'சுவாதி',
    lagnam: 'தனுசு',
    dosham: 'செவ்வாய் தோஷம்',
    sevvaiDosham: 'செவ்வாய் தோஷம் உள்ளது',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'ராகு தசை இருப்பு 6 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'எஸ். சண்முகசுந்தரம்',
    fatherOccupation: 'மளிகை மொத்த வணிகம் (Wholesale Business)',
    motherName: 'சா. கமலாம்பாள்',
    motherOccupation: 'அரசு பள்ளி ஆசிரியை (Govt School Teacher)',
    brothersCount: 0,
    sistersCount: 1,
    familyStatus: 'மேல் நடுத்தர வர்க்கம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'மருத்துவ சேவை செய்து வரும் அன்பான பெண். ஆன்மீக நாட்டம் மற்றும் சமையல் கலை ஆர்வம் உள்ளவர்.',
    expectation: 'மருத்துவர் அல்லது பொறியியல் / தொழில்முனைவோர் வரன்கள் வரவேற்கப்படுகின்றன.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'எஸ். சண்முகசுந்தரம்',
      fatherOccupation: 'மளிகை மொத்த வணிகம்',
      motherName: 'சா. கமலாம்பாள்',
      motherOccupation: 'அரசு பள்ளி ஆசிரியை',
      brothersCount: 0,
      sistersCount: 1,
      familyStatus: 'மேல் நடுத்தர வர்க்கம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'விருதுநகர்',
      currentResidence: 'அண்ணா நகர், சென்னை',
      siblings: [{ name: 'சௌமியா', relation: 'YOUNGER_SISTER', status: 'திருமணமாகாதவர் (B.Tech படித்து வருகிறார்)' }],
    },
    expectations: {
      expectedEducation: 'MBBS / MD / B.Tech / MBA / IAS/IPS',
      expectedProfession: 'மருத்துவர் அல்லது பொறியாளர் அல்லது அரசுப்பணி',
      expectedCaste: 'நாடார்',
      expectedLocation: 'சென்னை / மதுரை / வெளிநாடு சம்மதம்',
      ageDifference: '1 முதல் 4 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'துலாம்',
      nakshatram: 'சுவாதி',
      lagnam: 'தனுசு',
      dosham: 'செவ்வாய் தோஷம்',
      fatherName: 'எஸ். சண்முகசுந்தரம்',
      motherName: 'சா. கமலாம்பாள்',
    },
  },

  // --- 3. BRIDE 3 (Chettiar, Chartered Accountant, Chennai) ---
  {
    id: 'dummy-103',
    displayId: 'NM-DEMO-103',
    registrationId: 'NM-DEMO-103',
    jathakamUrl: '/demo-jathagam/NM-DEMO-103.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-103.svg',
    name: 'சு. திவ்யபாரதி',
    fullName: 'சு. திவ்யபாரதி (Divyabharathi S, CA)',
    gender: 'FEMALE',
    age: 25,
    dob: '2000-11-09',
    height: 165,
    heightCm: 165,
    weight: '56 kg',
    bloodGroup: 'A+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'செட்டியார்',
    subCaste: 'நாட்டுக்கோட்டை நகரத்தார்',
    koottam: 'இளையாற்றங்குடி கோவில்',
    education: 'B.Com, Chartered Accountant (CA)',
    educationDetails: 'The Institute of Chartered Accountants of India',
    workNature: 'PRIVATE',
    designation: 'Assistant Finance Manager',
    companyName: 'Deloitte India, Chennai',
    annualIncome: '₹13,20,000 / year',
    monthlyIncome: '₹1,10,000 / month',
    city: 'சென்னை',
    workCity: 'சென்னை',
    nativePlace: 'காரைக்குடி',
    rasi: 'கன்னி',
    nakshatra: 'அஸ்தம்',
    lagnam: 'மகரம்',
    dosham: 'ராகு கேது தோஷம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'ராகு-கேது தோஷம் உள்ளது',
    dasaRemaining: 'சூரிய தசை இருப்பு 2 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'சு. பழனியப்பன்',
    fatherOccupation: 'வரி ஆலோசகர் மற்றும் ஆடிட்டர் (Tax Consultant)',
    motherName: 'ப. மீனாட்சி',
    motherOccupation: 'வங்கி அதிகாரி (Bank Officer, Indian Bank)',
    brothersCount: 0,
    sistersCount: 0,
    familyStatus: 'பாரம்பரிய வசதியான குடும்பம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'நேர்த்தியான குணமும் பணிவான சுபாவமும் கொண்ட பெண். பாரம்பரிய குடும்ப சூழலில் வளர்ந்தவர்.',
    expectation: 'CA / MBA / MS படித்த, மது புகை பழக்கம் இல்லாத நற்குணமுள்ள வரன் தேவை.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'சு. பழனியப்பன்',
      fatherOccupation: 'வரி ஆலோசகர்',
      motherName: 'ப. மீனாட்சி',
      motherOccupation: 'வங்கி அதிகாரி',
      brothersCount: 0,
      sistersCount: 0,
      familyStatus: 'பாரம்பரிய வசதியான குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'காரைக்குடி',
      currentResidence: 'அடையாறு, சென்னை',
    },
    expectations: {
      expectedEducation: 'CA / MBA / BE / MS',
      expectedProfession: 'நிதி அல்லது கார்ப்பரேட் மேலாண்மை / ஐடி',
      expectedCaste: 'செட்டியார்',
      expectedLocation: 'சென்னை / பெங்களூரு / சிங்கப்பூர்',
      ageDifference: '1 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'கன்னி',
      nakshatram: 'அஸ்தம்',
      lagnam: 'மகரம்',
      dosham: 'ராகு கேது தோஷம்',
      fatherName: 'சு. பழனியப்பன்',
      motherName: 'ப. மீனாட்சி',
    },
  },

  // --- 4. BRIDE 4 (Mudaliar, Govt Teacher, Kanchipuram) ---
  {
    id: 'dummy-104',
    displayId: 'NM-DEMO-104',
    registrationId: 'NM-DEMO-104',
    jathakamUrl: '/demo-jathagam/NM-DEMO-104.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-104.svg',
    name: 'ரா. சௌமியா',
    fullName: 'ரா. சௌமியா (Sowmya R, M.Sc B.Ed)',
    gender: 'FEMALE',
    age: 27,
    dob: '1998-03-18',
    height: 160,
    heightCm: 160,
    weight: '55 kg',
    bloodGroup: 'O+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'முதலியார்',
    subCaste: 'சைவ வெள்ளாளர் முதலியார்',
    education: 'M.Sc (Mathematics), B.Ed',
    educationDetails: 'Loyola College & University of Madras',
    workNature: 'GOVERNMENT',
    designation: 'முதுகலை கணித ஆசிரியை (PGT Teacher)',
    companyName: 'அரசு மேல்நிலைப் பள்ளி, காஞ்சிபுரம்',
    annualIncome: '₹7,50,000 / year',
    monthlyIncome: '₹62,000 / month',
    city: 'காஞ்சிபுரம்',
    workCity: 'காஞ்சிபுரம்',
    nativePlace: 'வேலூர்',
    rasi: 'விருச்சிகம்',
    nakshatra: 'அனுஷம்',
    lagnam: 'ரிஷபம்',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'புதன் தசை இருப்பு 5 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'ரா. கிருஷ்ணமூர்த்தி',
    fatherOccupation: 'ஓய்வுபெற்ற வட்டாட்சியர் (Retd Tahsildar)',
    motherName: 'கே. இந்திரா',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 1,
    sistersCount: 0,
    familyStatus: 'நடுத்தர குடும்பம்',
    familyType: 'கூட்டுக் குடும்ப பின்னணி',
    aboutMe: 'அரசுப் பணியில் உள்ள நேர்மையான, பொறுப்புணர்வு மிக்க பெண். கர்நாடக சங்கீதத்தில் பயிற்சி பெற்றவர்.',
    expectation: 'அரசு ஊழியர் அல்லது வங்கியில் பணிபுரியும் அல்லது தனியார் நிறுவனத்தில் பணிபுரியும் நற்குண வரன்.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'ரா. கிருஷ்ணமூர்த்தி',
      fatherOccupation: 'ஓய்வுபெற்ற வட்டாட்சியர்',
      motherName: 'கே. இந்திரா',
      motherOccupation: 'இல்லத்தரசி',
      brothersCount: 1,
      sistersCount: 0,
      familyStatus: 'நடுத்தர குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'வேலூர்',
      currentResidence: 'காஞ்சிபுரம்',
      siblings: [{ name: 'வினோத்', relation: 'ELDER_BROTHER', status: 'திருமணமானவர் (Software Engineer)' }],
    },
    expectations: {
      expectedEducation: 'Graduate / Post Graduate / B.E',
      expectedProfession: 'அரசு பணி / வங்கி பணி / மென்பொருள் பணி',
      expectedCaste: 'முதலியார் / பிள்ளை',
      expectedLocation: 'சென்னை / காஞ்சிபுரம் / வேலூர் / செங்கல்பட்டு',
      ageDifference: '1 முதல் 4 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'விருச்சிகம்',
      nakshatram: 'அனுஷம்',
      lagnam: 'ரிஷபம்',
      dosham: 'சுத்தம்',
      fatherName: 'ரா. கிருஷ்ணமூர்த்தி',
      motherName: 'கே. இந்திரா',
    },
  },

  // --- 5. BRIDE 5 (Brahmin, UI/UX Designer, Chennai) ---
  {
    id: 'dummy-105',
    displayId: 'NM-DEMO-105',
    registrationId: 'NM-DEMO-105',
    jathakamUrl: '/demo-jathagam/NM-DEMO-105.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-105.svg',
    name: 'ம. தீபிகா',
    fullName: 'ம. தீபிகா (Deepika M, B.Tech)',
    gender: 'FEMALE',
    age: 23,
    dob: '2002-09-05',
    height: 163,
    heightCm: 163,
    weight: '50 kg',
    bloodGroup: 'AB+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'பிராமணர்',
    subCaste: 'ஐயர் (வடமாள்)',
    gothram: 'ஸ்ரீவத்ஸ கோத்ரம்',
    education: 'B.Tech (Information Technology)',
    educationDetails: 'Amrita Vishwa Vidyapeetham, Coimbatore',
    workNature: 'PRIVATE',
    designation: 'UI/UX Product Designer',
    companyName: 'Zoho Corporation, Chennai',
    annualIncome: '₹8,50,000 / year',
    monthlyIncome: '₹70,000 / month',
    city: 'சென்னை',
    workCity: 'சென்னை',
    nativePlace: 'தஞ்சாவூர்',
    rasi: 'சிம்மம்',
    nakshatra: 'மகம்',
    lagnam: 'மேஷம்',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'சுக்கிர தசை இருப்பு 8 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'ம. வெங்கட்ராமன்',
    fatherOccupation: 'முதன்மை பொது மேலாளர் (Retd GM BSNL)',
    motherName: 'வி. ராஜலட்சுமி',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 1,
    sistersCount: 0,
    familyStatus: 'உயர் நடுத்தர குடும்பம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'கலை உணர்வும் ஆன்மீக பண்பும் கொண்ட நவீன சிந்தனை உடைய பெண். பாரதநாட்டியம் பயின்றவர்.',
    expectation: 'B.Tech / MS / MBA படித்த சைவ உணவுப் பழக்கமுள்ள பிராமண வரன் தேவை.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'ம. வெங்கட்ராமன்',
      fatherOccupation: 'ஓய்வுபெற்ற பிஎஸ்என்எல் அதிகாரி',
      motherName: 'வி. ராஜலட்சுமி',
      motherOccupation: 'இல்லத்தரசி',
      brothersCount: 1,
      sistersCount: 0,
      familyStatus: 'உயர் நடுத்தர குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'தஞ்சாவூர்',
      currentResidence: 'மயிலாப்பூர், சென்னை',
    },
    expectations: {
      expectedEducation: 'B.E / B.Tech / MS / MBA / CA',
      expectedProfession: 'மென்பொருள் / மேலாண்மை / தொழில்',
      expectedCaste: 'பிராமணர் (ஐயர் / ஐயங்கார்)',
      expectedLocation: 'சென்னை / பெங்களூரு / அமெரிக்கா',
      ageDifference: '2 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'சிம்மம்',
      nakshatram: 'மகம்',
      lagnam: 'மேஷம்',
      dosham: 'சுத்தம்',
      fatherName: 'ம. வெங்கட்ராமன்',
      motherName: 'வி. ராஜலட்சுமி',
    },
  },

  // --- 6. GROOM 1 (Kongu Vellalar, Industrialist / MD, Coimbatore) ---
  {
    id: 'dummy-201',
    displayId: 'NM-DEMO-201',
    registrationId: 'NM-DEMO-201',
    jathakamUrl: '/demo-jathagam/NM-DEMO-201.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-201.svg',
    name: 'ம. கார்த்திகேயன்',
    fullName: 'ம. கார்த்திகேயன் (M. Karthikeyan, B.E, MBA)',
    gender: 'MALE',
    age: 27,
    dob: '1998-06-25',
    height: 178,
    heightCm: 178,
    weight: '72 kg',
    bloodGroup: 'O+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'கொங்கு வேளாளர்',
    subCaste: 'கொங்கு வெள்ளாள கவுண்டர்',
    koottam: 'செம்பூத்தான்',
    education: 'B.E (Mechanical), MBA (Operations)',
    educationDetails: 'PSG Tech, Coimbatore & IIM Trichy',
    workNature: 'BUSINESS',
    designation: 'மேலாண்மை இயக்குனர் (Managing Director)',
    companyName: 'ஸ்ரீ சக்தி ஆட்டோமொபைல் இண்டஸ்ட்ரீஸ், கோயம்புத்தூர்',
    annualIncome: '₹28,00,000 / year',
    monthlyIncome: '₹2,35,000 / month',
    city: 'கோயம்புத்தூர்',
    workCity: 'கோயம்புத்தூர்',
    nativePlace: 'திருப்பூர்',
    rasi: 'மிதுனம்',
    nakshatra: 'திருவாதிரை',
    lagnam: 'கன்னி',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'குரு தசை இருப்பு 7 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'ம. முத்துக்குமாரசாமி',
    fatherOccupation: 'தொழிலதிபர் (Industrialist & Land Owner)',
    motherName: 'மு. பார்வதி',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 0,
    sistersCount: 1,
    familyStatus: 'உயர் அந்தஸ்து வசதியான குடும்பம்',
    familyType: 'கூட்டுக் குடும்பம்',
    aboutMe: 'தொழிலில் முனைப்பும், சமூக அக்கறையும் உள்ள நற்பண்பாளர். மது, புகை போன்ற தீய பழக்கங்கள் இல்லாதவர்.',
    expectation: 'பட்டதாரி, பண்பான குடும்பப் பாங்குள்ள மணமகள் எதிர்பார்க்கப்படுகிறது.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'ம. முத்துக்குமாரசாமி',
      fatherOccupation: 'தொழிலதிபர்',
      motherName: 'மு. பார்வதி',
      motherOccupation: 'இல்லத்தரசி',
      brothersCount: 0,
      sistersCount: 1,
      familyStatus: 'உயர் அந்தஸ்து வசதியான குடும்பம்',
      familyType: 'கூட்டுக் குடும்பம்',
      nativePlace: 'திருப்பூர்',
      currentResidence: 'ஆர்.எஸ்.புரம், கோயம்புத்தூர்',
      siblings: [{ name: 'கவிதா', relation: 'ELDER_SISTER', status: 'திருமணமானவர் (Coimbatore Settled)' }],
    },
    expectations: {
      expectedEducation: 'Any Degree / B.E / B.Tech / MBA',
      expectedProfession: 'பணியில் இருந்தாலும் அல்லது குடும்பத்தை கவனித்தாலும் சம்மதம்',
      expectedCaste: 'கொங்கு வேளாளர்',
      expectedLocation: 'கோவை / திருப்பூர் / ஈரோடு / சேலம்',
      ageDifference: '2 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'மிதுனம்',
      nakshatram: 'திருவாதிரை',
      lagnam: 'கன்னி',
      dosham: 'சுத்தம்',
      fatherName: 'ம. முத்துக்குமாரசாமி',
      motherName: 'மு. பார்வதி',
    },
  },

  // --- 7. GROOM 2 (Nadar, Lead AI Engineer, Chennai) ---
  {
    id: 'dummy-202',
    displayId: 'NM-DEMO-202',
    registrationId: 'NM-DEMO-202',
    jathakamUrl: '/demo-jathagam/NM-DEMO-202.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-202.svg',
    name: 'வி. அஸ்வின் குமார்',
    fullName: 'வி. அஸ்வின் குமார் (Ashwin Kumar V, M.S)',
    gender: 'MALE',
    age: 29,
    dob: '1996-12-10',
    height: 175,
    heightCm: 175,
    weight: '68 kg',
    bloodGroup: 'B+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'நாடார்',
    subCaste: 'நாடார்',
    koottam: 'Discuss',
    education: 'B.Tech, M.S in Data Science & Artificial Intelligence',
    educationDetails: 'College of Engineering Guindy (Anna University)',
    workNature: 'PRIVATE',
    designation: 'முதன்மை ஏஐ பொறியாளர் (Lead AI Engineer)',
    companyName: 'Amazon Development Centre, OMR Chennai',
    annualIncome: '₹24,00,000 / year',
    monthlyIncome: '₹2,00,000 / month',
    city: 'சென்னை',
    workCity: 'சென்னை',
    nativePlace: 'மதுரை',
    rasi: 'தனுசு',
    nakshatra: 'மூலம்',
    lagnam: 'சிம்மம்',
    dosham: 'ராகு கேது தோஷம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'ராகு கேது தோஷம் உள்ளது',
    dasaRemaining: 'சனி தசை இருப்பு 4 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'வி. வேல்முருகன்',
    fatherOccupation: 'அரசுப் பிரிவு அலுவலர் (Section Officer, TN Govt)',
    motherName: 'வே. பொன்மலர்',
    motherOccupation: 'அரசு பள்ளி தலைமை ஆசிரியை (Headmistress)',
    brothersCount: 1,
    sistersCount: 0,
    familyStatus: 'மேல் நடுத்தர வர்க்கம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'அமைதியான, முற்போக்கு சிந்தனை உள்ள மென்பொருள் பொறியாளர். விளையாட்டு மற்றும் வாசிப்பில் ஆர்வம்.',
    expectation: 'பட்டதாரி அல்லது தொழில்முறை பட்டம் பெற்ற உழைக்கும்/குடும்பப் பாங்குள்ள நாடார் மணமகள் தேவை.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'வி. வேல்முருகன்',
      fatherOccupation: 'அரசுப் பிரிவு அலுவலர்',
      motherName: 'வே. பொன்மலர்',
      motherOccupation: 'அரசு பள்ளி தலைமை ஆசிரியை',
      brothersCount: 1,
      sistersCount: 0,
      familyStatus: 'மேல் நடுத்தர வர்க்கம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'மதுரை',
      currentResidence: 'வேளச்சேரி, சென்னை',
      siblings: [{ name: 'டாக்டர் அருண் குமார்', relation: 'YOUNGER_BROTHER', status: 'திருமணமாகாதவர் (MD Medicine)' }],
    },
    expectations: {
      expectedEducation: 'B.E / B.Tech / MBBS / CA / Master Degree',
      expectedProfession: 'பணியில் உள்ளவர் விரும்பத்தக்கது',
      expectedCaste: 'நாடார்',
      expectedLocation: 'சென்னை / மதுரை / திருச்சி',
      ageDifference: '2 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'தனுசு',
      nakshatram: 'மூலம்',
      lagnam: 'சிம்மம்',
      dosham: 'ராகு கேது தோஷம்',
      fatherName: 'வி. வேல்முருகன்',
      motherName: 'வே. பொன்மலர்',
    },
  },

  // --- 8. GROOM 3 (Mudaliar, Surgeon / Doctor, Madurai) ---
  {
    id: 'dummy-203',
    displayId: 'NM-DEMO-203',
    registrationId: 'NM-DEMO-203',
    jathakamUrl: '/demo-jathagam/NM-DEMO-203.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-203.svg',
    name: 'செ. அரவிந்த்',
    fullName: 'டாக்டர் செ. அரவிந்த் (Dr. S. Aravind MBBS, MS)',
    gender: 'MALE',
    age: 28,
    dob: '1997-04-12',
    height: 173,
    heightCm: 173,
    weight: '67 kg',
    bloodGroup: 'A+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'முதலியார்',
    subCaste: 'துளுவ வெள்ளாளர் முதலியார்',
    education: 'MBBS, MS (General Surgery)',
    educationDetails: 'Madurai Medical College',
    workNature: 'PROFESSIONAL',
    designation: 'உதவி அறுவை சிகிச்சை பேராசிரியர் (Asst Surgeon)',
    companyName: 'அரசு ராஜாஜி மருத்துவமனை & தனியார் கிளினிக், மதுரை',
    annualIncome: '₹16,50,000 / year',
    monthlyIncome: '₹1,35,000 / month',
    city: 'மதுரை',
    workCity: 'மதுரை',
    nativePlace: 'திண்டுக்கல்',
    rasi: 'மேஷம்',
    nakshatra: 'அஸ்வினி',
    lagnam: 'விருச்சிகம்',
    dosham: 'செவ்வாய் தோஷம்',
    sevvaiDosham: 'செவ்வாய் தோஷம் உள்ளது',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'கேது தசை இருப்பு 3 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'செ. சுந்தரவடிவேல்',
    fatherOccupation: 'வழக்கறிஞர் (Senior Advocate, High Court Bench Madurai)',
    motherName: 'சு. கற்பகம்',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 0,
    sistersCount: 1,
    familyStatus: 'மரியாதைக்குரிய கௌரவ குடும்பம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'அன்பும் தாராள குணமும் கொண்ட மருத்துவர். நோயாளிகள் சேவையில் அர்ப்பணிப்புடன் உழைப்பவர்.',
    expectation: 'MBBS / BDS / Professional டிகிரி முடித்த அன்பான பண்புடைய மணமகள் தேவை.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'செ. சுந்தரவடிவேல்',
      fatherOccupation: 'வழக்கறிஞர்',
      motherName: 'சு. கற்பகம்',
      motherOccupation: 'இல்லத்தரசி',
      brothersCount: 0,
      sistersCount: 1,
      familyStatus: 'மரியாதைக்குரிய கௌரவ குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'திண்டுக்கல்',
      currentResidence: 'கே.கே நகர், மதுரை',
      siblings: [{ name: 'சுவேதா', relation: 'YOUNGER_SISTER', status: 'திருமணமாகாதவர் (B.Arch)' }],
    },
    expectations: {
      expectedEducation: 'MBBS / BDS / B.Tech / PG',
      expectedProfession: 'மருத்துவர் அல்லது பொறியாளர்',
      expectedCaste: 'முதலியார் / பிள்ளை',
      expectedLocation: 'மதுரை / திருச்சி / திண்டுக்கல் / சென்னை',
      ageDifference: '2 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'மேஷம்',
      nakshatram: 'அஸ்வினி',
      lagnam: 'விருச்சிகம்',
      dosham: 'செவ்வாய் தோஷம்',
      fatherName: 'செ. சுந்தரவடிவேல்',
      motherName: 'சு. கற்பகம்',
    },
  },

  // --- 9. GROOM 4 (Thevar / Mukkulathor, Govt Assistant Engineer PWD, Trichy) ---
  {
    id: 'dummy-204',
    displayId: 'NM-DEMO-204',
    registrationId: 'NM-DEMO-204',
    jathakamUrl: '/demo-jathagam/NM-DEMO-204.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-204.svg',
    name: 'பா. பிரவீன் குமார்',
    fullName: 'பா. பிரவீன் குமார் (Praveen Kumar P, M.E)',
    gender: 'MALE',
    age: 26,
    dob: '1999-01-30',
    height: 180,
    heightCm: 180,
    weight: '75 kg',
    bloodGroup: 'O+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'தேவர் / முக்குலத்தோர்',
    subCaste: 'கள்ளர்',
    education: 'B.E (Civil Engineering), M.E (Structural Engineering)',
    educationDetails: 'Coimbatore Institute of Technology (CIT)',
    workNature: 'GOVERNMENT',
    designation: 'உதவி பொறியாளர் (Assistant Engineer)',
    companyName: 'பொதுப்பணித்துறை (Public Works Department - PWD), திருச்சி',
    annualIncome: '₹8,80,000 / year',
    monthlyIncome: '₹73,000 / month',
    city: 'திருச்சி',
    workCity: 'திருச்சி',
    nativePlace: 'தஞ்சாவூர்',
    rasi: 'கடகம்',
    nakshatra: 'பூசம்',
    lagnam: 'துலாம்',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'சனி தசை இருப்பு 5 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'பா. பாலசுப்பிரமணியன்',
    fatherOccupation: 'விவசாயம் மற்றும் நில உரிமையாளர் (Land Owner & Ex-Panchayat President)',
    motherName: 'பா. விஜயலட்சுமி',
    motherOccupation: 'இல்லத்தரசி (Homemaker)',
    brothersCount: 1,
    sistersCount: 0,
    familyStatus: 'பாரம்பரிய நில உடைமை குடும்பம்',
    familyType: 'கூட்டுக் குடும்பம்',
    aboutMe: 'அரசுப் பணியில் நிலையான வேலையில் உள்ள பண்பான இளைஞர். உடற்பயிற்சி மற்றும் இயற்கை விவசாயத்தில் ஆர்வம்.',
    expectation: 'பட்டதாரி மணமகள். குடும்பத்தை மரியாதையுடன் வழிநடத்தும் நல்ல பண்பு முக்கியம்.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'பா. பாலசுப்பிரமணியன்',
      fatherOccupation: 'விவசாயம் மற்றும் பண்ணை தொழில்',
      motherName: 'பா. விஜயலட்சுமி',
      motherOccupation: 'இல்லத்தரசி',
      brothersCount: 1,
      sistersCount: 0,
      familyStatus: 'பாரம்பரிய நில உடைமை குடும்பம்',
      familyType: 'கூட்டுக் குடும்பம்',
      nativePlace: 'தஞ்சாவூர்',
      currentResidence: 'தில்லை நகர், திருச்சி',
      siblings: [{ name: 'பரத் குமார்', relation: 'YOUNGER_BROTHER', status: 'திருமணமாகாதவர் (B.E சிவில்)' }],
    },
    expectations: {
      expectedEducation: 'Any Degree / B.E / B.Ed / Govt Employee',
      expectedProfession: 'பணியில் இருந்தாலும் அல்லது குடும்பத்தை கவனித்தாலும் சம்மதம்',
      expectedCaste: 'தேவர் / முக்குலத்தோர் (கள்ளர் / மறவர் / அகமுடையார்)',
      expectedLocation: 'திருச்சி / தஞ்சாவூர் / புதுக்கோட்டை / மதுரை',
      ageDifference: '1 முதல் 4 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'கடகம்',
      nakshatram: 'பூசம்',
      lagnam: 'துலாம்',
      dosham: 'சுத்தம்',
      fatherName: 'பா. பாலசுப்பிரமணியன்',
      motherName: 'பா. விஜயலட்சுமி',
    },
  },

  // --- 10. GROOM 5 (Brahmin, Company Secretary / Legal Counsel, Chennai) ---
  {
    id: 'dummy-205',
    displayId: 'NM-DEMO-205',
    registrationId: 'NM-DEMO-205',
    jathakamUrl: '/demo-jathagam/NM-DEMO-205.svg',
    horoscopeUrl: '/demo-jathagam/NM-DEMO-205.svg',
    name: 'நா. ஹரிஹரன்',
    fullName: 'நா. ஹரிஹரன் (Hariharan N, ACS, LLB)',
    gender: 'MALE',
    age: 28,
    dob: '1997-10-04',
    height: 172,
    heightCm: 172,
    weight: '65 kg',
    bloodGroup: 'B+ve',
    maritalStatus: 'திருமணமாகாதவர் (Unmarried)',
    motherTongue: 'தமிழ் (Tamil)',
    caste: 'பிராமணர்',
    subCaste: 'ஐயங்கார் (தென்கலை)',
    gothram: 'கௌசிக கோத்ரம்',
    education: 'B.Com, Associate Company Secretary (ACS), LLB',
    educationDetails: 'Institute of Company Secretaries of India & Dr. Ambedkar Law College',
    workNature: 'PRIVATE',
    designation: 'கார்ப்பரேட் சட்ட ஆலோசகர் (Legal Counsel & CS)',
    companyName: 'TVS Group Corporate Office, Chennai',
    annualIncome: '₹18,00,000 / year',
    monthlyIncome: '₹1,50,000 / month',
    city: 'சென்னை',
    workCity: 'சென்னை',
    nativePlace: 'திருநெல்வேலி',
    rasi: 'மகரம்',
    nakshatra: 'திருவோணம்',
    lagnam: 'ரிஷபம்',
    dosham: 'சுத்தம்',
    sevvaiDosham: 'இல்லை',
    raguKethuDosham: 'இல்லை',
    dasaRemaining: 'சந்திர தசை இருப்பு 6 ஆண்டுகள்',
    photoUrl: null,
    fatherName: 'நா. நாராயணசாமி',
    fatherOccupation: 'பட்டய கணக்காளர் (Chartered Accountant)',
    motherName: 'நா. பத்மாவதி',
    motherOccupation: 'ஓய்வுபெற்ற கல்லூரி விரிவுரையாளர் (Retd Lecturer)',
    brothersCount: 0,
    sistersCount: 1,
    familyStatus: 'உயர் நடுத்தர குடும்பம்',
    familyType: 'அணு குடும்பம்',
    aboutMe: 'பாரம்பரிய வைணவ கலாச்சாரம் மற்றும் நற்பண்புகள் நிறைந்தவர். சங்கீதம் மற்றும் ஆன்மீக பக்தி கொண்டவர்.',
    expectation: 'சைவ உணவுப் பழக்கமுள்ள, குடும்பப் பண்புகளுடன் கூடிய பிராமண மணமகள் தேவை.',
    isDummy: true,
    isSample: true,
    family: {
      fatherName: 'நா. நாராயணசாமி',
      fatherOccupation: 'பட்டய கணக்காளர்',
      motherName: 'நா. பத்மாவதி',
      motherOccupation: 'ஓய்வுபெற்ற கல்லூரி விரிவுரையாளர்',
      brothersCount: 0,
      sistersCount: 1,
      familyStatus: 'உயர் நடுத்தர குடும்பம்',
      familyType: 'அணு குடும்பம்',
      nativePlace: 'திருநெல்வேலி',
      currentResidence: 'தி.நகர், சென்னை',
      siblings: [{ name: 'வைஷ்ணவி', relation: 'ELDER_SISTER', status: 'திருமணமானவர் (MS in USA)' }],
    },
    expectations: {
      expectedEducation: 'Any Degree / B.E / B.Com / CA / MBA',
      expectedProfession: 'பணியில் உள்ளவர் அல்லது குடும்பப் பெண்',
      expectedCaste: 'பிராமணர் (ஐயங்கார் / ஐயர்)',
      expectedLocation: 'சென்னை / பெங்களூரு / கோவை',
      ageDifference: '2 முதல் 5 ஆண்டுகள் வரை',
    },
    jathagamData: {
      rasi: 'மகரம்',
      nakshatram: 'திருவோணம்',
      lagnam: 'ரிஷபம்',
      dosham: 'சுத்தம்',
      fatherName: 'நா. நாராயணசாமி',
      motherName: 'நா. பத்மாவதி',
    },
  },
];

export interface DummyFilterCriteria {
  lookingFor?: string;
  minAge?: number;
  maxAge?: number;
  caste?: string;
  area?: string;
  dosham?: string;
  rasi?: string;
  nakshatra?: string;
}

export function filterDummyProfiles(criteria: DummyFilterCriteria): DummyProfile[] {
  const { lookingFor, minAge, maxAge, caste, area, dosham, rasi, nakshatra } = criteria;

  const targetGender = lookingFor?.toUpperCase() === 'ALL'
    ? null
    : (lookingFor?.toUpperCase() === 'GROOM' ? 'MALE' : 'FEMALE');

  // 1. Initial filter by gender (Bride, Groom, or All)
  let results = targetGender
    ? DUMMY_PROFILES.filter((p) => p.gender === targetGender)
    : [...DUMMY_PROFILES];

  // 2. Filter by Age
  if (typeof minAge === 'number' && !isNaN(minAge)) {
    results = results.filter((p) => p.age >= minAge);
  }
  if (typeof maxAge === 'number' && !isNaN(maxAge)) {
    results = results.filter((p) => p.age <= maxAge);
  }

  // 3. Filter by Caste if specific
  if (caste && caste !== 'Any' && caste !== 'அனைத்து சமூகம்') {
    const casteMatch = results.filter(
      (p) =>
        p.caste.toLowerCase().includes(caste.toLowerCase()) ||
        caste.toLowerCase().includes(p.caste.toLowerCase())
    );
    if (casteMatch.length > 0) results = casteMatch;
  }

  // 4. Filter by Area / District if specific
  if (area && area !== 'Any' && area !== 'அனைத்து பகுதிகள்') {
    const areaMatch = results.filter(
      (p) =>
        p.city.toLowerCase().includes(area.toLowerCase()) ||
        p.workCity.toLowerCase().includes(area.toLowerCase()) ||
        p.nativePlace.toLowerCase().includes(area.toLowerCase())
    );
    if (areaMatch.length > 0) results = areaMatch;
  }

  // 5. Filter by Dosham if specific
  if (dosham && dosham !== 'Any' && dosham !== 'அனைத்து ஜாதகம்') {
    const doshamMatch = results.filter((p) => {
      if (dosham.includes('சுத்தம்') || dosham.includes('No Dosham')) {
        return p.dosham.includes('சுத்தம்');
      }
      if (dosham.includes('செவ்வாய்') || dosham.includes('Sevvai')) {
        return p.dosham.includes('செவ்வாய்');
      }
      if (dosham.includes('ராகு') || dosham.includes('Ragu')) {
        return p.dosham.includes('ராகு');
      }
      return true;
    });
    if (doshamMatch.length > 0) results = doshamMatch;
  }

  // 6. Filter by Rasi if specific (supports comma-separated multi-choice)
  if (rasi && rasi !== 'Any' && rasi !== 'அனைத்து ராசி') {
    const selectedRasis = rasi
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (selectedRasis.length > 0) {
      const rasiMatch = results.filter((p) => {
        const pRasi = (p.rasi || '').toLowerCase();
        return selectedRasis.some((r) => pRasi === r || pRasi.includes(r));
      });
      if (rasiMatch.length > 0) results = rasiMatch;
    }
  }

  // 7. Filter by Nakshatra if specific (supports comma-separated multi-choice)
  if (nakshatra && nakshatra !== 'Any' && nakshatra !== 'அனைத்து நட்சத்திரம்') {
    const selectedStars = nakshatra
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (selectedStars.length > 0) {
      const starMatch = results.filter((p) => {
        const pStar = (p.nakshatra || '').toLowerCase();
        return selectedStars.some((star) => pStar === star || pStar.includes(star));
      });
      if (starMatch.length > 0) results = starMatch;
    }
  }

  // Fallback: If strict filters yielded empty results in demo mode, provide all demo profiles of that gender (or all)
  if (results.length === 0) {
    results = targetGender
      ? DUMMY_PROFILES.filter((p) => p.gender === targetGender)
      : [...DUMMY_PROFILES];
  }

  return results;
}
