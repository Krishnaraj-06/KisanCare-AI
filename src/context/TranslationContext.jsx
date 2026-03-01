import React, { createContext, useContext, useState } from 'react';

const TranslationContext = createContext();

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};

const translations = {
  ml: {
    // Dashboard
    dashboard: 'ഡിജിറ്റൽ കൃഷി ഓഫീസർ',
    home: 'ഹോം',
    analytics: 'അനലിറ്റിക്സ്',
    weather: 'കാലാവസ്ഥ',
    alerts: 'അലേർട്ടുകൾ',
    aiChat: 'AI ചാറ്റ്',
    aiAssistant: 'AI സഹായി',
    settings: 'സെറ്റിംഗ്സ്',
    back: 'തിരികെ',
    lastUpdated: 'അവസാനം അപ്ഡേറ്റ് ചെയ്തത്',
    crop: 'വിള',
    aiActive: 'AI സജീവം',
    
    // Homepage
    welcomeTitle: 'KisanCare AI-ലേക്ക് സ്വാഗതം',
    welcomeSubtitle: 'സ്മാർട്ട് ഫാർമിംഗ് സൊല്യൂഷൻസ്',
    getStarted: 'ആരംഭിക്കുക',
    learnMore: 'കൂടുതൽ അറിയുക',
    features: 'സവിശേഷതകൾ',
    aiBasedAdvisory: 'AI അടിസ്ഥാനമാക്കിയ കൃഷി ഉപദേശം',
    weatherAware: 'കാലാവസ്ഥാ അവബോധം',
    soilGuidance: 'മണ്ണ് & വള മാർഗ്ഗനിർദ്ദേശം',
    dataInsights: 'ഡാറ്റാ അടിസ്ഥാനമാക്കിയ ഉൾക്കാഴ്ചകൾ',
    easyInterface: 'എളുപ്പമുള്ള ഇന്റർഫേസ്',
    
    // Query Interface
    queryTitle: 'കൃഷി ഉപദേശകൻ - Digital Krishi Officer',
    textMode: 'ടെക്സ്റ്റ്',
    voiceMode: 'ശബ്ദം',
    imageMode: 'ചിത്രം',
    uploadImage: 'വിള അല്ലെങ്കിൽ ഇലയുടെ ചിത്രം അപ്ലോഡ് ചെയ്യുക',
    clickOrDrag: 'ക്ലിക്ക് ചെയ്യുക അല്ലെങ്കിൽ ഇവിടെ വലിച്ചിടുക',
    imageSelected: 'ചിത്രം തിരഞ്ഞെടുത്തു',
    queryPlaceholder: 'നിങ്ങളുടെ കൃഷി സംബന്ധിയായ ചോദ്യം ഇവിടെ ടൈപ്പ് ചെയ്യുക...',
    imageQueryPlaceholder: 'ചിത്രത്തെക്കുറിച്ച് എന്തെങ്കിലും ചോദ്യമുണ്ടോ? (ഓപ്ഷണൽ)',
    voiceButton: 'ശബ്ദം',
    stopVoice: 'നിർത്തുക',
    sendButton: 'അയയ്ക്കുക',
    processing: 'വിശകലനം ചെയ്യുന്നു...',
    aiAnalyzing: 'AI കൃഷി ഉപദേശകൻ നിങ്ങളുടെ ചോദ്യം വിശകലനം ചെയ്യുന്നു...',
    
    // AI Response
    aiAdvisor: 'AI കൃഷി ഉപദേശകൻ',
    confidence: 'വിശ്വാസ്യത',
    cropDoctorReport: 'വിള ഡോക്ടർ റിപ്പോർട്ട്',
    identifiedProblem: 'കണ്ടെത്തിയ പ്രശ്നം',
    reason: 'കാരണം',
    treatment: 'ചികിത്സ',
    prevention: 'പ്രതിരോധം',
    followUp: 'ഫോളോ അപ്പ്',
    immediateAction: 'ഉടനടി നടപടി',
    repetition: 'ആവർത്തനം',
    quantity: 'അളവ്',
    cost: 'ചെലവ്',
    weatherAdvice: 'കാലാവസ്ഥാ ഉപദേശം',
    thingsToDoNow: 'ചെയ്യേണ്ട കാര്യങ്ങൾ',
    urgency: 'അടിയന്തിരത',
    high: 'ഉയർന്നത്',
    medium: 'മധ്യമം',
    low: 'കുറവ്',
    summary: 'സംഗ്രഹം',
    costEstimate: 'ചെലവ് കണക്ക്',
    expertHelpNeeded: 'വിദഗ്ധ സഹായം ആവശ്യം',
    expertHelpMessage: 'ഈ പ്രശ്നത്തിന് കൂടുതൽ വിദഗ്ധ സഹായം ആവശ്യമാണ്. ഞങ്ങളുടെ കൃഷി ഓഫീസറുമായി ബന്ധപ്പെടുന്നതിന് താഴെയുള്ള ബട്ടൺ ക്ലിക്ക് ചെയ്യുക.',
    contactOfficer: 'കൃഷി ഓഫീസറുമായി ബന്ധപ്പെടുക',
    
    // Crop Selector
    selectCrop: 'വിള തിരഞ്ഞെടുക്കുക:',
    rice: 'നെല്ല്',
    wheat: 'ഗോതമ്പ്',
    corn: 'ചോളം',
    tomato: 'തക്കാളി',
    potato: 'ഉരുളക്കിഴങ്ങ്',
    onion: 'ഉള്ളി',
    
    // Stats
    expectedYield: 'പ്രതീക്ഷിക്കുന്ന വിളവ്',
    waterEfficiency: 'ജല ദക്ഷത',
    costSavings: 'ചെലവ് ലാഭം',
    fromPrevious: 'മുൻ സീസണിൽ നിന്ന്',
    improved: 'മെച്ചപ്പെട്ടു',
    reducedCost: 'കുറഞ്ഞ ചെലവ്',
    tonsPerAcre: 'ടൺ/ഏക്കർ',
    
    // Crop Health
    cropHealthOverview: 'വിള ആരോഗ്യ അവലോകനം',
    excellent: 'മികച്ചത്',
    good: 'നല്ലത്',
    average: 'ശരാശരി',
    poor: 'മോശം',
    overallHealth: 'മൊത്തം ആരോഗ്യം',
    growth: 'വളർച്ച',
    soilQuality: 'മണ്ണിന്റെ ഗുണനിലവാരം',
    waterLevel: 'ജലനിലവാരം',
    nutrients: 'പോഷകങ്ങൾ',
    
    // Weather
    weatherForecast: 'കാലാവസ്ഥാ പ്രവചനം',
    sunny: 'വെയിൽ',
    cloudy: 'മേഘം',
    rainy: 'മഴ',
    windy: 'കാറ്റ്',
    humidity: 'ഈർപ്പം',
    wind: 'കാറ്റ്',
    today: 'ഇന്ന്',
    tomorrow: 'നാളെ',
    dayAfter: 'മറ്റന്നാൾ',
    
    // Alerts
    recentAlerts: 'സമീപകാല അലേർട്ടുകൾ',
    liveAlerts: 'തത്സമയ മുന്നറിയിപ്പുകൾ',
    noActiveAlerts: 'സജീവ അലേർട്ടുകൾ ഇല്ല',
    view: 'കാണുക',
    minutesAgo: 'മിനിറ്റ് മുമ്പ്',
    hoursAgo: 'മണിക്കൂർ മുമ്പ്',
    
    // Loading
    loadingDashboard: 'ഡാഷ്ബോർഡ് ലോഡ് ചെയ്യുന്നു...',
    
    // Common
    loading: 'ലോഡിംഗ്...',
    error: 'പിശക്',
    success: 'വിജയം',
    warning: 'മുന്നറിയിപ്പ്',
    info: 'വിവരം',
    
    // Login/Register
    login: 'ലോഗിൻ',
    register: 'രജിസ്റ്റർ',
    email: 'ഇമെയിൽ',
    password: 'പാസ്വേഡ്',
    name: 'പേര്',
    location: 'സ്ഥലം',
    farmSize: 'കൃഷിയിടത്തിന്റെ വലിപ്പം',
    experience: 'അനുഭവം',
    profile: 'പ്രൊഫൈൽ',
    logout: 'ലോഗൗട്ട്',
    farmLocation: 'കൃഷിയിടത്തിന്റെ സ്ഥാനം',
    
    // Severity levels
    severe: 'ഗുരുതരം',
    moderate: 'മധ്യമം',
    mild: 'നേരിയത്'
  },
  
  en: {
    // Dashboard
    dashboard: 'Digital Krishi Officer',
    home: 'Home',
    analytics: 'Analytics',
    weather: 'Weather',
    alerts: 'Alerts',
    aiChat: 'AI Chat',
    aiAssistant: 'AI Assistant',
    settings: 'Settings',
    back: 'Back',
    lastUpdated: 'Last Updated',
    crop: 'Crop',
    aiActive: 'AI Active',
    
    // Homepage
    welcomeTitle: 'Welcome to KisanCare AI',
    welcomeSubtitle: 'Smart Farming Solutions',
    getStarted: 'Get Started',
    learnMore: 'Learn More',
    features: 'Features',
    aiBasedAdvisory: 'AI-Based Crop Advisory',
    weatherAware: 'Weather-Aware Recommendations',
    soilGuidance: 'Soil & Fertilizer Guidance',
    dataInsights: 'Data-Driven Insights',
    easyInterface: 'Easy-to-Use Interface',
    
    // Query Interface
    queryTitle: 'Agricultural Advisor - Digital Krishi Officer',
    textMode: 'Text',
    voiceMode: 'Voice',
    imageMode: 'Image',
    uploadImage: 'Upload crop or leaf image',
    clickOrDrag: 'Click or drag here',
    imageSelected: 'Image selected',
    queryPlaceholder: 'Type your agriculture-related question here...',
    imageQueryPlaceholder: 'Any questions about the image? (Optional)',
    voiceButton: 'Voice',
    stopVoice: 'Stop',
    sendButton: 'Send',
    processing: 'Processing...',
    aiAnalyzing: 'AI Agricultural Advisor is analyzing your question...',
    
    // AI Response
    aiAdvisor: 'AI Agricultural Advisor',
    confidence: 'Confidence',
    cropDoctorReport: 'Crop Doctor Report',
    identifiedProblem: 'Identified Problem',
    reason: 'Reason',
    treatment: 'Treatment',
    prevention: 'Prevention',
    followUp: 'Follow Up',
    immediateAction: 'Immediate Action',
    repetition: 'Repetition',
    quantity: 'Quantity',
    cost: 'Cost',
    weatherAdvice: 'Weather Advice',
    thingsToDoNow: 'Things to Do',
    urgency: 'Urgency',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    summary: 'Summary',
    costEstimate: 'Cost Estimate',
    expertHelpNeeded: 'Expert Help Needed',
    expertHelpMessage: 'This issue requires more expert assistance. Click the button below to contact our agricultural officer.',
    contactOfficer: 'Contact Agricultural Officer',
    
    // Crop Selector
    selectCrop: 'Select Crop:',
    rice: 'Rice',
    wheat: 'Wheat',
    corn: 'Corn',
    tomato: 'Tomato',
    potato: 'Potato',
    onion: 'Onion',
    
    // Stats
    expectedYield: 'Expected Yield',
    waterEfficiency: 'Water Efficiency',
    costSavings: 'Cost Savings',
    fromPrevious: 'from previous season',
    improved: 'improved',
    reducedCost: 'reduced cost',
    tonsPerAcre: 'tons/acre',
    
    // Crop Health
    cropHealthOverview: 'Crop Health Overview',
    excellent: 'Excellent',
    good: 'Good',
    average: 'Average',
    poor: 'Poor',
    overallHealth: 'Overall Health',
    growth: 'Growth',
    soilQuality: 'Soil Quality',
    waterLevel: 'Water Level',
    nutrients: 'Nutrients',
    
    // Weather
    weatherForecast: 'Weather Forecast',
    sunny: 'Sunny',
    cloudy: 'Cloudy',
    rainy: 'Rainy',
    windy: 'Windy',
    humidity: 'Humidity',
    wind: 'Wind',
    today: 'Today',
    tomorrow: 'Tomorrow',
    dayAfter: 'Day After',
    
    // Alerts
    recentAlerts: 'Recent Alerts',
    liveAlerts: 'Live Alerts',
    noActiveAlerts: 'No active alerts',
    view: 'View',
    minutesAgo: 'minutes ago',
    hoursAgo: 'hours ago',
    
    // Loading
    loadingDashboard: 'Loading Dashboard...',
    
    // Common
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    warning: 'Warning',
    info: 'Info',
    
    // Login/Register
    login: 'Login',
    register: 'Register',
    email: 'Email',
    password: 'Password',
    name: 'Name',
    location: 'Location',
    farmSize: 'Farm Size',
    experience: 'Experience',
    profile: 'Profile',
    logout: 'Logout',
    farmLocation: 'Farm Location',
    
    // Severity levels
    severe: 'Severe',
    moderate: 'Moderate',
    mild: 'Mild'
  }
};

export const TranslationProvider = ({ children }) => {
  const [language, setLanguage] = useState('ml'); // Default to Malayalam
  
  const t = (key) => {
    return translations[language][key] || translations['en'][key] || key;
  };
  
  const toggleLanguage = () => {
    setLanguage(prev => prev === 'ml' ? 'en' : 'ml');
  };
  
  const value = {
    language,
    setLanguage,
    t,
    toggleLanguage,
    isEnglish: language === 'en',
    isMalayalam: language === 'ml'
  };
  
  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
};