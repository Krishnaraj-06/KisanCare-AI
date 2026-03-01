import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, BarChart3, Cloud, Bell, Settings, ArrowLeft,
  MapPin, Thermometer, Droplets, Wind, Sun, CloudRain,
  TrendingUp, TrendingDown, AlertTriangle, CheckCircle,
  Leaf, Bug, Sprout, Calendar, MessageCircle, Brain
} from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import QueryInterface from '../components/QueryInterfaceTranslated';
import AIResponse from '../components/AIResponse';
import LanguageToggle from '../components/LanguageToggle';
import KisanChatbot from '../components/chat/KisanChatbot';
import { getAdvisoryData, generateRecommendations } from '../engine/advisoryEngine';
import { getWeatherData } from '../engine/weatherSim';
import { digitalKrishiOfficer, weatherIntelligence } from '../engine/digitalKrishiOfficer';
import { useLocalStorageState } from '../hooks/useLocalStorageState';
import { useTranslation } from '../context/TranslationContext';
import './Dashboard.css';

const EnhancedDashboard = () => {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [selectedCrop, setSelectedCrop] = useLocalStorageState('selectedCrop', 'rice');
  const [farmerProfile, setFarmerProfile] = useLocalStorageState('farmerProfile', {
    name: '',
    location: '',
    farmSize: '',
    experience: ''
  });

  const [dashboardData, setDashboardData] = useState({
    weather: null,
    advisory: null,
    alerts: [],
    recommendations: []
  });

  const [aiResponses, setAiResponses] = useState([]);
  const [isProcessingQuery, setIsProcessingQuery] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [liveAlerts, setLiveAlerts] = useState([]);

  useEffect(() => {
    loadDashboardData();

    // Start weather intelligence monitoring
    weatherIntelligence.startMonitoring();

    // Listen for weather alerts
    const handleWeatherAlert = (event) => {
      const alert = event.detail;
      setLiveAlerts(prev => [alert, ...prev.slice(0, 4)]); // Keep last 5 alerts

      // Update dashboard data with new alert
      setDashboardData(prev => ({
        ...prev,
        alerts: [alert, ...prev.alerts.slice(0, 9)] // Keep last 10 alerts
      }));
    };

    window.addEventListener('weatherAlert', handleWeatherAlert);

    return () => {
      weatherIntelligence.stopMonitoring();
      window.removeEventListener('weatherAlert', handleWeatherAlert);
    };
  }, [selectedCrop, farmerProfile.location]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [weatherData, advisoryData] = await Promise.all([
        getWeatherData(farmerProfile.location || 'Kerala'),
        getAdvisoryData(selectedCrop, farmerProfile.location || 'Kerala')
      ]);

      const recommendations = generateRecommendations(weatherData, advisoryData, selectedCrop);

      setDashboardData({
        weather: weatherData,
        advisory: advisoryData,
        alerts: advisoryData.alerts || [],
        recommendations
      });

      // Update Digital Krishi Officer context
      digitalKrishiOfficer.context.location = farmerProfile.location || 'Kerala';
      digitalKrishiOfficer.context.selectedCrop = selectedCrop;
      digitalKrishiOfficer.context.farmerProfile = farmerProfile;

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle AI query processing
  const handleAIQuery = async (queryData) => {
    setIsProcessingQuery(true);

    try {
      const response = await digitalKrishiOfficer.processQuery(queryData);
      setAiResponses(prev => [response, ...prev.slice(0, 4)]); // Keep last 5 responses

      // Update dashboard based on AI response
      if (response.dashboardUpdates) {
        handleDashboardUpdate(response.dashboardUpdates);
      }

    } catch (error) {
      console.error('Error processing AI query:', error);
      setAiResponses(prev => [{
        type: 'error',
        response: {
          malayalam: 'ക്ഷമിക്കണം, ഒരു സാങ്കേതിക പ്രശ്നം ഉണ്ടായി. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
          english: 'Sorry, there was a technical issue. Please try again.'
        },
        confidence: 0
      }, ...prev.slice(0, 4)]);
    } finally {
      setIsProcessingQuery(false);
    }
  };

  // Handle dashboard updates from AI responses
  const handleDashboardUpdate = (updates) => {
    setDashboardData(prev => {
      const newData = { ...prev };

      // Update alerts
      if (updates.alerts && updates.alerts.length > 0) {
        newData.alerts = [...updates.alerts, ...prev.alerts.slice(0, 8)];
      }

      // Update crop health
      if (updates.cropHealth) {
        newData.advisory = {
          ...prev.advisory,
          cropHealth: {
            ...prev.advisory?.cropHealth,
            ...updates.cropHealth
          }
        };
      }

      // Update recommendations
      if (updates.recommendations && updates.recommendations.length > 0) {
        newData.recommendations = [...updates.recommendations, ...prev.recommendations.slice(0, 4)];
      }

      // Update metrics
      if (updates.metrics) {
        newData.advisory = {
          ...prev.advisory,
          metrics: {
            ...prev.advisory?.metrics,
            ...updates.metrics
          }
        };
      }

      return newData;
    });
  };

  const getCropName = (cropId) => {
    return t(cropId);
  };

  if (isLoading) {
    return (
      <div className="dashboard">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>{t('loadingDashboard')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Leaf />
            <span>KisanCare AI</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <a href="#" className="nav-item active">
            <Home className="nav-icon" />
            <span>{t('home')}</span>
          </a>
          <a href="#" className="nav-item">
            <BarChart3 className="nav-icon" />
            <span>{t('analytics')}</span>
          </a>
          <a href="#" className="nav-item">
            <Cloud className="nav-icon" />
            <span>{t('weather')}</span>
          </a>
          <a href="#" className="nav-item">
            <Bell className="nav-icon" />
            <span>{t('alerts')}</span>
          </a>
          <a href="#" className="nav-item">
            <Settings className="nav-icon" />
            <span>{t('settings')}</span>
          </a>
        </nav>
        <div className="sidebar-footer">
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            className="back-button"
          >
            <ArrowLeft />
            <span>{t('back')}</span>
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="dashboard-main">
        <div className="dashboard-header">
          <div className="header-content">
            <div>
              <h1 className="dashboard-title">
                <Brain className="dashboard-icon" />
                {t('dashboard')}
              </h1>
              <div className="dashboard-subtitle">
                <MapPin className="location-icon" />
                <span>{farmerProfile.location || 'Kerala'}</span>
              </div>
              <div className="dashboard-meta">
                <span>{t('lastUpdated')}: {new Date().toLocaleString(language === 'ml' ? 'ml-IN' : 'en-IN')}</span>
                <span className="meta-sep">•</span>
                <span>{t('crop')}: {getCropName(selectedCrop)}</span>
                <span className="meta-sep">•</span>
                <span className="ai-status">{t('aiActive')}</span>
              </div>
            </div>
            <div className="header-actions">
              <LanguageToggle />
              <Button variant="outline" size="sm">
                <Bell size={16} />
                {t('alerts')} ({dashboardData.alerts.length + liveAlerts.length})
              </Button>
              <Button variant="outline" size="sm">
                <Settings size={16} />
                {t('settings')}
              </Button>
            </div>
          </div>
        </div>

        {/* AI Query Interface */}
        <QueryInterface
          onQuery={handleAIQuery}
          isProcessing={isProcessingQuery}
        />

        {/* AI Responses */}
        {aiResponses.map((response, index) => (
          <AIResponse
            key={index}
            response={response}
            onDashboardUpdate={handleDashboardUpdate}
          />
        ))}

        {/* Live Weather Alerts */}
        {liveAlerts.length > 0 && (
          <div className="live-alerts-section">
            <h3>🚨 {t('liveAlerts')}</h3>
            {liveAlerts.map((alert, index) => (
              <div key={index} className={`live-alert ${alert.urgency}`}>
                <div className="alert-header">
                  <AlertTriangle size={20} />
                  <strong>{alert.title}</strong>
                </div>
                <p>{alert.message}</p>
                {alert.actions && (
                  <ul className="alert-actions">
                    {alert.actions.map((action, actionIndex) => (
                      <li key={actionIndex}>{action}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Crop Selector */}
        <div className="crop-selector-section">
          <div className="crop-selector">
            <label className="selector-label">{t('selectCrop')}</label>
            <div className="crop-options">
              {[
                { id: 'rice', emoji: '🌾' },
                { id: 'wheat', emoji: '🌾' },
                { id: 'corn', emoji: '🌽' },
                { id: 'tomato', emoji: '🍅' },
                { id: 'potato', emoji: '🥔' },
                { id: 'onion', emoji: '🧅' }
              ].map((crop) => (
                <button
                  key={crop.id}
                  className={`crop-option ${selectedCrop === crop.id ? 'active' : ''}`}
                  onClick={() => setSelectedCrop(crop.id)}
                >
                  <span className="crop-emoji">{crop.emoji}</span>
                  <span>{t(crop.id)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="quick-stats">
          <Card className="stat-card">
            <div className="stat-icon-wrapper">
              <TrendingUp />
            </div>
            <div className="stat-content">
              <div className="stat-label">പ്രതീക്ഷിക്കുന്ന വിളവ്</div>
              <div className="stat-value">{dashboardData.advisory?.expectedYield || '2.5'} ടൺ/ഏക്കർ</div>
              <div className="stat-change up">+12% മുൻ സീസണിൽ നിന്ന്</div>
            </div>
          </Card>

          <Card className="stat-card">
            <div className="stat-icon-wrapper">
              <Droplets />
            </div>
            <div className="stat-content">
              <div className="stat-label">ജല ദക്ഷത</div>
              <div className="stat-value">{dashboardData.advisory?.waterEfficiency || '85'}%</div>
              <div className="stat-change up">+8% മെച്ചപ്പെട്ടു</div>
            </div>
          </Card>

          <Card className="stat-card">
            <div className="stat-icon-wrapper">
              <BarChart3 />
            </div>
            <div className="stat-content">
              <div className="stat-label">ചെലവ് ലാഭം</div>
              <div className="stat-value">₹{dashboardData.advisory?.costSavings || '15,000'}</div>
              <div className="stat-change up">+5% കുറഞ്ഞ ചെലവ്</div>
            </div>
          </Card>
        </div>

        {/* Crop Health */}
        <div className="crop-health-section">
          <Card className="health-card">
            <div className="health-header">
              <h2>വിള ആരോഗ്യ അവലോകനം</h2>
              <Badge variant="success">മികച്ചത്</Badge>
            </div>
            <div className="health-score">
              <div className="score-circle">
                <div className="score-value">{dashboardData.advisory?.cropHealth?.score || '92'}%</div>
                <div className="score-label">മൊത്തം ആരോഗ്യം</div>
              </div>
            </div>
            <div className="health-metrics">
              <div className="health-metric">
                <div className="metric-header">
                  <span className="metric-label">വളർച്ച</span>
                  <span className="metric-value">88%</span>
                </div>
                <div className="metric-bar">
                  <div className="metric-bar-fill" style={{ width: '88%' }}></div>
                </div>
              </div>
              <div className="health-metric">
                <div className="metric-header">
                  <span className="metric-label">മണ്ണിന്റെ ഗുണനിലവാരം</span>
                  <span className="metric-value">92%</span>
                </div>
                <div className="metric-bar">
                  <div className="metric-bar-fill" style={{ width: '92%' }}></div>
                </div>
              </div>
              <div className="health-metric">
                <div className="metric-header">
                  <span className="metric-label">ജലനിലവാരം</span>
                  <span className="metric-value">85%</span>
                </div>
                <div className="metric-bar">
                  <div className="metric-bar-fill" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div className="health-metric">
                <div className="metric-header">
                  <span className="metric-label">പോഷകങ്ങൾ</span>
                  <span className="metric-value">90%</span>
                </div>
                <div className="metric-bar">
                  <div className="metric-bar-fill" style={{ width: '90%' }}></div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Dashboard Grid */}
        <div className="dashboard-grid">
          {/* Weather Card */}
          <Card className="weather-card">
            <div className="weather-header">
              <h2>കാലാവസ്ഥാ പ്രവചനം</h2>
              <div className="weather-main-icon">
                <Sun />
              </div>
            </div>
            <div className="weather-current">
              <div className="current-temp">
                <Thermometer className="temp-icon" />
                <span className="temp-value">{dashboardData.weather?.temperature || '28'}°C</span>
              </div>
              <div className="current-condition">{dashboardData.weather?.condition || 'വെയിൽ'}</div>
              <div className="current-details">
                <div className="detail-item">
                  <Droplets className="detail-icon" />
                  <span>ഈർപ്പം: {dashboardData.weather?.humidity || '65'}%</span>
                </div>
                <div className="detail-item">
                  <Wind className="detail-icon" />
                  <span>കാറ്റ്: {dashboardData.weather?.windSpeed || '12'} km/h</span>
                </div>
              </div>
            </div>
            <div className="weather-forecast">
              {(dashboardData.weather?.forecast || [
                { day: 'ഇന്ന്', temp: 28, condition: 'വെയിൽ' },
                { day: 'നാളെ', temp: 26, condition: 'മേഘം' },
                { day: 'മറ്റന്നാൾ', temp: 24, condition: 'മഴ' }
              ]).map((day, index) => (
                <div key={index} className="forecast-item">
                  <div className="forecast-day">{day.day}</div>
                  <div className="forecast-icon">
                    {day.condition === 'മഴ' ? <CloudRain /> :
                      day.condition === 'മേഘം' ? <Cloud /> : <Sun />}
                  </div>
                  <div className="forecast-temp">{day.temp}°C</div>
                  <div className="forecast-condition">{day.condition}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Alerts Card */}
          <Card className="alerts-card">
            <div className="alerts-header">
              <h2>സമീപകാല അലേർട്ടുകൾ</h2>
              <Badge variant="warning">{dashboardData.alerts.length}</Badge>
            </div>
            <div className="alerts-list">
              {dashboardData.alerts.length > 0 ? dashboardData.alerts.map((alert, index) => (
                <div key={index} className={`alert-item alert-${alert.type || 'info'}`}>
                  <div className="alert-icon-wrapper">
                    <AlertTriangle className="alert-icon" />
                  </div>
                  <div className="alert-content">
                    <div className="alert-title">{alert.title || 'അലേർട്ട്'}</div>
                    <div className="alert-message">{alert.message || 'പുതിയ അലേർട്ട്'}</div>
                    <div className="alert-footer">
                      <span className="alert-time">{alert.time || '5 മിനിറ്റ് മുമ്പ്'}</span>
                      <button className="alert-action">കാണുക</button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="no-alerts">സജീവ അലേർട്ടുകൾ ഇല്ല</div>
              )}
            </div>
          </Card>
        </div>
      </div>
      /* KisanChatBot */
      <div style={{ marginTop: "20px" }}>
        <KisanChatbot />
      </div>
    </div>
  );
};

export default EnhancedDashboard;