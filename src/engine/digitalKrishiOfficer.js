// Enhanced AI Advisory Engine for Digital Krishi Officer
class DigitalKrishiOfficer {
  constructor() {
    this.context = {
      location: null,
      selectedCrop: null,
      season: this.getCurrentSeason(),
      previousQueries: [],
      farmerProfile: {}
    };
    
    this.diseaseDatabase = this.initializeDiseaseDatabase();
    this.treatmentDatabase = this.initializeTreatmentDatabase();
    this.weatherPatterns = this.initializeWeatherPatterns();
  }

  // Main query processing function
  async processQuery(queryData) {
    const { type, text, image, language } = queryData;
    
    try {
      let response;
      
      switch (type) {
        case 'image':
          response = await this.processCropDoctorQuery(image, text);
          break;
        case 'voice':
        case 'text':
          response = await this.processTextQuery(text, language);
          break;
        default:
          response = this.getDefaultResponse();
      }

      // Update context and dashboard
      this.updateContext(queryData, response);
      
      return {
        ...response,
        dashboardUpdates: this.generateDashboardUpdates(response),
        confidence: response.confidence || 0.85,
        escalationNeeded: response.confidence < 0.6
      };
      
    } catch (error) {
      console.error('Query processing error:', error);
      return this.getErrorResponse();
    }
  }

  // Crop Doctor - Image Analysis
  async processCropDoctorQuery(image, additionalText = '') {
    // Simulate AI image analysis
    const analysisResult = await this.analyzeImage(image);
    
    const response = {
      type: 'crop_diagnosis',
      disease: analysisResult.disease,
      confidence: analysisResult.confidence,
      severity: analysisResult.severity,
      cause: this.getDiseaseReason(analysisResult.disease),
      treatment: this.getTreatmentPlan(analysisResult.disease),
      prevention: this.getPreventionTips(analysisResult.disease),
      followUp: this.getFollowUpAdvice(analysisResult.disease),
      malayalam: this.translateToMalayalam({
        disease: analysisResult.disease,
        cause: this.getDiseaseReason(analysisResult.disease),
        treatment: this.getTreatmentPlan(analysisResult.disease)
      })
    };

    return response;
  }

  // Text Query Processing
  async processTextQuery(text, language = 'ml') {
    const intent = this.classifyIntent(text);
    
    switch (intent.category) {
      case 'disease_pest':
        return this.handleDiseaseQuery(text, intent);
      case 'weather':
        return this.handleWeatherQuery(text, intent);
      case 'fertilizer':
        return this.handleFertilizerQuery(text, intent);
      case 'market':
        return this.handleMarketQuery(text, intent);
      case 'subsidy':
        return this.handleSubsidyQuery(text, intent);
      case 'general_farming':
        return this.handleGeneralFarmingQuery(text, intent);
      default:
        return this.handleGeneralQuery(text);
    }
  }

  // Image Analysis Simulation
  async analyzeImage(imageFile) {
    // Simulate AI image processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock analysis results based on common crop diseases
    const diseases = [
      {
        disease: 'Leaf Blight',
        confidence: 0.92,
        severity: 'moderate',
        symptoms: ['brown spots', 'yellowing leaves', 'wilting']
      },
      {
        disease: 'Powdery Mildew',
        confidence: 0.88,
        severity: 'mild',
        symptoms: ['white powdery coating', 'leaf distortion']
      },
      {
        disease: 'Bacterial Wilt',
        confidence: 0.85,
        severity: 'severe',
        symptoms: ['sudden wilting', 'brown vascular tissue']
      },
      {
        disease: 'Nutrient Deficiency (Nitrogen)',
        confidence: 0.78,
        severity: 'mild',
        symptoms: ['yellowing lower leaves', 'stunted growth']
      }
    ];
    
    // Return random disease for demo
    return diseases[Math.floor(Math.random() * diseases.length)];
  }

  // Intent Classification
  classifyIntent(text) {
    const keywords = {
      disease_pest: ['രോഗം', 'കീടം', 'പുഴു', 'ഇല', 'പൂപ്പൽ', 'വാടൽ', 'മഞ്ഞ', 'തവിട്ട്'],
      weather: ['കാലാവസ്ഥ', 'മഴ', 'വെയിൽ', 'കാറ്റ്', 'തണുപ്പ്', 'ചൂട്'],
      fertilizer: ['വളം', 'യൂറിയ', 'പൊട്ടാഷ്', 'ഫോസ്ഫറസ്', 'ജൈവവളം'],
      market: ['വില', 'വിപണി', 'വിൽപ്പന', 'വാങ്ങൽ'],
      subsidy: ['സബ്സിഡി', 'സഹായം', 'പദ്ധതി', 'ലോൺ'],
      general_farming: ['കൃഷി', 'വിത്ത്', 'നടീൽ', 'വിളവെടുപ്പ്', 'ജലസേചനം']
    };

    let maxScore = 0;
    let detectedIntent = 'general';

    for (const [category, words] of Object.entries(keywords)) {
      const score = words.reduce((acc, word) => {
        return acc + (text.includes(word) ? 1 : 0);
      }, 0);
      
      if (score > maxScore) {
        maxScore = score;
        detectedIntent = category;
      }
    }

    return {
      category: detectedIntent,
      confidence: maxScore > 0 ? Math.min(maxScore / 3, 1) : 0.3
    };
  }

  // Disease Query Handler
  handleDiseaseQuery(text, intent) {
    return {
      type: 'disease_advice',
      response: {
        malayalam: `നിങ്ങളുടെ വിളയിലെ രോഗലക്ഷണങ്ങൾ അടിസ്ഥാനമാക്കി, ഇത് ഇല പൊള്ളൽ രോഗമാകാം. 
        
കാരണം: അമിത ഈർപ്പവും മോശം വായുസഞ്ചാരവും.

ചികിത്സ:
• കോപ്പർ ഓക്സിക്ലോറൈഡ് (2 ഗ്രാം/ലിറ്റർ) സ്പ്രേ ചെയ്യുക
• 7-10 ദിവസത്തിന്റെ ഇടവേളയിൽ 2-3 തവണ
• രാവിലെ അല്ലെങ്കിൽ വൈകുന്നേരം സ്പ്രേ ചെയ്യുക

പ്രതിരോധം:
• ചെടികൾക്കിടയിൽ ശരിയായ അകലം പാലിക്കുക
• അധിക വളം ഒഴിവാക്കുക
• വൃത്തിയുള്ള കൃഷി ഉപകരണങ്ങൾ ഉപയോഗിക്കുക`,
        
        english: "Based on the symptoms, this appears to be leaf blight disease.",
        
        actionItems: [
          "Apply copper oxychloride spray (2g/L)",
          "Repeat treatment after 7-10 days",
          "Improve plant spacing for better air circulation"
        ],
        
        urgency: 'medium',
        estimatedCost: '₹200-400 per acre'
      },
      confidence: 0.87
    };
  }

  // Weather Query Handler
  handleWeatherQuery(text, intent) {
    const currentWeather = this.getCurrentWeatherAdvice();
    
    return {
      type: 'weather_advice',
      response: {
        malayalam: `ഇന്നത്തെ കാലാവസ്ഥ അനുസരിച്ച്:

${currentWeather.condition === 'rainy' ? 
  '• മഴ പ്രതീക്ഷിക്കുന്നതിനാൽ കീടനാശിനി സ്പ്രേ ഒഴിവാക്കുക\n• വെള്ളം കെട്ടി നിൽക്കാതെ നോക്കുക\n• ഫംഗസ് രോഗങ്ങൾക്ക് ശ്രദ്ധിക്കുക' :
  '• വെയിൽ കൂടുതലായതിനാൽ രാവിലെ അല്ലെങ്കിൽ വൈകുന്നേരം ജലസേചനം നടത്തുക\n• മൾച്ചിംഗ് ചെയ്ത് മണ്ണിലെ ഈർപ്പം നിലനിർത്തുക\n• ഇലകളിൽ വെള്ളം തളിക്കുക'}

അടുത്ത 3 ദിവസത്തെ പ്രവചനം:
• ${currentWeather.forecast}`,
        
        actionItems: currentWeather.actions,
        urgency: currentWeather.urgency
      },
      confidence: 0.95
    };
  }

  // Generate Dashboard Updates
  generateDashboardUpdates(response) {
    const updates = {
      alerts: [],
      cropHealth: {},
      recommendations: [],
      metrics: {}
    };

    if (response.type === 'crop_diagnosis') {
      updates.alerts.push({
        type: 'warning',
        title: `${response.disease} കണ്ടെത്തി`,
        message: 'ഉടനടി ചികിത്സ ആവശ്യം',
        urgency: response.severity === 'severe' ? 'high' : 'medium'
      });

      updates.cropHealth = {
        score: response.severity === 'severe' ? 45 : response.severity === 'moderate' ? 65 : 80,
        status: response.severity,
        lastUpdated: new Date().toISOString()
      };

      updates.recommendations = response.treatment.actionItems || [];
    }

    if (response.type === 'weather_advice') {
      updates.alerts.push({
        type: 'info',
        title: 'കാലാവസ്ഥാ മുന്നറിയിപ്പ്',
        message: response.response.malayalam.split('\n')[0],
        urgency: response.response.urgency || 'low'
      });
    }

    return updates;
  }

  // Helper Methods
  getDiseaseReason(disease) {
    const reasons = {
      'Leaf Blight': 'അമിത ഈർപ്പം, മോശം വായുസഞ്ചാരം, അണുബാധ',
      'Powdery Mildew': 'ഉയർന്ന ഈർപ്പം, കുറഞ്ഞ വെളിച്ചം',
      'Bacterial Wilt': 'മണ്ണിലെ ബാക്ടീരിയ, അമിത ജലസേചനം',
      'Nutrient Deficiency (Nitrogen)': 'മണ്ണിലെ നൈട്രജൻ കുറവ്, അമിത മഴ'
    };
    return reasons[disease] || 'വിവിധ പാരിസ്ഥിതിക ഘടകങ്ങൾ';
  }

  getTreatmentPlan(disease) {
    const treatments = {
      'Leaf Blight': {
        immediate: 'കോപ്പർ ഓക്സിക്ലോറൈഡ് സ്പ്രേ (2g/L)',
        followUp: '7-10 ദിവസത്തിന്റെ ഇടവേളയിൽ ആവർത്തിക്കുക',
        quantity: '500ml സ്പ്രേ മിശ്രിതം ഒരു ചെടിക്ക്',
        cost: '₹200-400 ഒരു ഏക്കറിന്'
      }
    };
    return treatments[disease] || treatments['Leaf Blight'];
  }

  getCurrentWeatherAdvice() {
    // Mock weather data
    const conditions = ['sunny', 'rainy', 'cloudy', 'windy'];
    const condition = conditions[Math.floor(Math.random() * conditions.length)];
    
    return {
      condition,
      forecast: condition === 'rainy' ? 'മഴ തുടരും' : 'വെയിൽ കാലം',
      actions: condition === 'rainy' ? 
        ['സ്പ്രേയിംഗ് നിർത്തുക', 'ഡ്രെയിനേജ് പരിശോധിക്കുക'] :
        ['രാവിലെ ജലസേചനം', 'മൾച്ചിംഗ് ചെയ്യുക'],
      urgency: condition === 'rainy' ? 'medium' : 'low'
    };
  }

  getCurrentSeason() {
    const month = new Date().getMonth();
    if (month >= 5 && month <= 9) return 'monsoon';
    if (month >= 10 && month <= 2) return 'winter';
    return 'summer';
  }

  updateContext(queryData, response) {
    this.context.previousQueries.push({
      query: queryData,
      response: response,
      timestamp: new Date().toISOString()
    });

    // Keep only last 10 queries for context
    if (this.context.previousQueries.length > 10) {
      this.context.previousQueries = this.context.previousQueries.slice(-10);
    }
  }

  // Initialize databases (simplified for demo)
  initializeDiseaseDatabase() {
    return {
      'leaf_blight': { symptoms: ['brown_spots', 'yellowing'], treatment: 'copper_spray' },
      'powdery_mildew': { symptoms: ['white_coating'], treatment: 'sulfur_spray' }
    };
  }

  initializeTreatmentDatabase() {
    return {
      'copper_spray': { chemical: 'Copper Oxychloride', dosage: '2g/L', frequency: '7-10 days' }
    };
  }

  initializeWeatherPatterns() {
    return {
      'monsoon': { diseases: ['fungal'], precautions: ['drainage', 'fungicide'] },
      'summer': { diseases: ['viral'], precautions: ['irrigation', 'mulching'] }
    };
  }

  getDefaultResponse() {
    return {
      type: 'general',
      response: {
        malayalam: 'നിങ്ങളുടെ ചോദ്യം മനസ്സിലായില്ല. കൃപയാ കൂടുതൽ വിവരങ്ങൾ നൽകുക.',
        english: 'I did not understand your question. Please provide more details.'
      },
      confidence: 0.3
    };
  }

  getErrorResponse() {
    return {
      type: 'error',
      response: {
        malayalam: 'ക്ഷമിക്കണം, ഒരു സാങ്കേതിക പ്രശ്നം ഉണ്ടായി. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
        english: 'Sorry, there was a technical issue. Please try again.'
      },
      confidence: 0
    };
  }
}

// Export the enhanced advisory engine
export const digitalKrishiOfficer = new DigitalKrishiOfficer();

// Weather Intelligence Layer
export class WeatherIntelligence {
  constructor() {
    this.weatherData = null;
    this.alerts = [];
    this.monitoringInterval = null;
  }

  startMonitoring() {
    // Monitor weather every 30 minutes
    this.monitoringInterval = setInterval(() => {
      this.checkWeatherConditions();
    }, 30 * 60 * 1000);
  }

  async checkWeatherConditions() {
    // Mock weather API call
    const weather = await this.fetchWeatherData();
    
    if (this.shouldGenerateAlert(weather)) {
      const alert = this.generateWeatherAlert(weather);
      this.alerts.push(alert);
      
      // Trigger dashboard update
      window.dispatchEvent(new CustomEvent('weatherAlert', { detail: alert }));
    }
  }

  async fetchWeatherData() {
    // Mock weather data
    return {
      temperature: 28 + Math.random() * 10,
      humidity: 60 + Math.random() * 30,
      rainfall: Math.random() * 20,
      windSpeed: Math.random() * 15,
      forecast: Math.random() > 0.5 ? 'rain' : 'clear'
    };
  }

  shouldGenerateAlert(weather) {
    return weather.rainfall > 15 || weather.temperature > 35 || weather.humidity > 85;
  }

  generateWeatherAlert(weather) {
    if (weather.rainfall > 15) {
      return {
        type: 'weather_warning',
        title: 'കനത്ത മഴ മുന്നറിയിപ്പ്',
        message: 'അടുത്ത 24  മണിക്കൂറിൽ കനത്ത മഴ പ്രതീക്ഷിക്കുന്നു. സ്പ്രേയിംഗ് നിർത്തുക.',
        actions: ['സ്പ്രേയിംഗ് നിർത്തുക', 'ഡ്രെയിനേജ് പരിശോധിക്കുക'],
        urgency: 'high'
      };
    }
    
    if (weather.temperature > 35) {
      return {
        type: 'heat_warning',
        title: 'അമിത ചൂട് മുന്നറിയിപ്പ്',
        message: 'ഉയർന്ന താപനില പ്രതീക്ഷിക്കുന്നു. അധിക ജലസേചനം ആവശ്യം.',
        actions: ['രാവിലെ ജലസേചനം', 'മൾച്ചിംഗ് ചെയ്യുക', 'ഷേഡ് നെറ്റ് ഉപയോഗിക്കുക'],
        urgency: 'medium'
      };
    }

    return null;
  }

  stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
  }
}

export const weatherIntelligence = new WeatherIntelligence();