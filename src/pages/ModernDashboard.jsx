import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { API_BASE_URL } from '../config/api'
import {
  Cloud, Droplets, Wind, Thermometer, Gauge, Leaf, AlertTriangle,
  TrendingUp, User, LogOut, MapPin, RefreshCw, Sparkles, Navigation, MessageCircle, Activity, BarChart2, ShoppingCart
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from '../context/TranslationContext'
import Button from '../components/Button'
import Card from '../components/Card'
import LanguageToggle from '../components/LanguageToggle'
import KisanChatbot from '../components/chat/KisanChatbot'
import './ModernDashboard.css'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

const LocationSelector = ({ onLocationSelect, position }) => {
  useMapEvents({
    click(e) {
      onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })

  return (
    <>
      <Marker position={position} />
      <Circle center={position} radius={15000} pathOptions={{ color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.2 }} />
    </>
  )
}

const ModernDashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { t } = useTranslation()
  
  const [location, setLocation] = useState({ lat: 23.2599, lng: 77.4126, name: 'Loading...' })
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [aiAdvice, setAiAdvice] = useState(null)
  const [loadingAdvice, setLoadingAdvice] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')

  const fetchWeather = async (lat, lon) => {
    try {
      setLoading(true)
      // Use Open-Meteo (free, no API key needed)
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`
      )
      const data = await response.json()
      
      if (data.current_weather) {
        const weatherData = {
          temperature: Math.round(data.current_weather.temperature),
          feelsLike: Math.round(data.current_weather.temperature),
          humidity: 65, // Open-Meteo doesn't provide humidity in free tier
          pressure: 1013,
          windSpeed: Math.round(data.current_weather.windspeed),
          condition: data.current_weather.weathercode === 0 ? 'Clear' : 'Cloudy',
          description: data.current_weather.weathercode === 0 ? 'clear sky' : 'cloudy'
        }
        setWeather(weatherData)
        return weatherData
      }
    } catch (error) {
      console.error('Weather fetch error:', error)
      // Return default weather data if API fails
      const defaultWeather = {
        temperature: 28,
        feelsLike: 28,
        humidity: 65,
        pressure: 1013,
        windSpeed: 12,
        condition: 'Clear',
        description: 'clear sky'
      }
      setWeather(defaultWeather)
      return defaultWeather
    } finally {
      setLoading(false)
    }
  }

  const getLocationName = async (lat, lon) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
      )
      const data = await response.json()
      const city = data.address.city || data.address.town || data.address.village || 'Unknown'
      const state = data.address.state || ''
      const country = data.address.country || ''
      return `${city}, ${state}, ${country}`
    } catch (error) {
      console.error('Geocoding error:', error)
      return 'Unknown Location'
    }
  }

  const fetchAIAdvice = async (lat, lon, locationName, weatherData) => {
    console.log('Fetching AI advice for:', { lat, lon, locationName, weatherData })
    setLoadingAdvice(true)
    try {
      const payload = {
        latitude: lat,
        longitude: lon,
        locationName,
        crop: user?.primaryCrop || 'wheat',
        season: 'kharif',
        growthStage: 'vegetative',
        soilType: 'alluvial',
        weather: weatherData
      }
      console.log('Sending payload:', payload)
      
      const response = await fetch(`${API_BASE_URL}/decision-support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      
      console.log('Response status:', response.status)
      const data = await response.json()
      console.log('Response data:', data)
      
      setAiAdvice(data.analysis)
    } catch (error) {
      console.error('AI advice error:', error)
      setAiAdvice('<p>Unable to fetch AI advice. Please ensure backend is running on port 5001.</p>')
    } finally {
      setLoadingAdvice(false)
    }
  }

  const useMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords
          const name = await getLocationName(latitude, longitude)
          setLocation({ lat: latitude, lng: longitude, name })
          const weatherData = await fetchWeather(latitude, longitude)
          if (weatherData) {
            await fetchAIAdvice(latitude, longitude, name, weatherData)
          }
        },
        (error) => {
          console.error('Geolocation error:', error)
          alert('Unable to get your location. Please enable location services.')
        }
      )
    } else {
      alert('Geolocation is not supported by your browser.')
    }
  }

  useEffect(() => {
    const init = async () => {
      const name = await getLocationName(location.lat, location.lng)
      setLocation(prev => ({ ...prev, name }))
      await fetchWeather(location.lat, location.lng)
    }
    init()
  }, [])

  const handleLocationSelect = async ({ lat, lng }) => {
    console.log('Map clicked:', lat, lng)
    const name = await getLocationName(lat, lng)
    console.log('Location name:', name)
    setLocation({ lat, lng, name })
    const weatherData = await fetchWeather(lat, lng)
    console.log('Weather data:', weatherData)
    if (weatherData) {
      await fetchAIAdvice(lat, lng, name, weatherData)
    }
  }



  return (
    <div className="modern-dashboard">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Leaf className="brand-icon" />
            <span className="brand-text">KisanCare AI</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <MapPin className="nav-icon" /><span>{t('dashboard')}</span>
          </button>
          <button className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
            <MessageCircle className="nav-icon" /><span>{t('aiChat')}</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/weather')}>
            <Cloud className="nav-icon" /><span>{t('weather')}</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/crop-health')}>
            <Activity className="nav-icon" /><span>{t('cropHealth')}</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/farm-tracker')}>
            <BarChart2 className="nav-icon" /><span>{t('farmTracker')}</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/mandi')}>
            <ShoppingCart className="nav-icon" /><span>{t('mandiPrices')}</span>
          </button>
          <button className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => navigate('/profile')}>
            <User className="nav-icon" /><span>{t('profile')}</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-role">{t('farmer')}</div>
            </div>
          )}
          <LanguageToggle />
          <Button variant="outline" size="sm" onClick={() => { logout(); navigate('/') }}>
            <LogOut className="btn-icon" />
            {t('logout')}
          </Button>
        </div>
      </aside>

      <main className="dashboard-content">
        {activeTab === 'dashboard' && (
          <>
            <header className="dashboard-header">
              <h1>{t('farmerAssistant')}</h1>
              <p className="subtitle">{t('realtimeMonitoring')}</p>
            </header>

            <div className="dashboard-grid">
          <Card className="map-card">
            <div className="card-header">
              <div className="header-left"><MapPin className="header-icon" /><h2>{t('cropMap')}</h2></div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="refresh-btn" onClick={useMyLocation} title="Use My Location">
                  <Navigation size={18} />
                </button>
                <button className="refresh-btn" onClick={() => handleLocationSelect(location)}>
                  <RefreshCw size={18} />
                </button>
              </div>
            </div>
            <div className="location-info">
              <MapPin size={16} />
              <span>{location.name}</span>
            </div>
            <div className="map-container">
              <MapContainer
                center={[location.lat, location.lng]}
                zoom={10}
                style={{ height: '100%', width: '100%', borderRadius: '8px' }}
                key={`${location.lat}-${location.lng}`}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; OpenStreetMap'
                />
                <LocationSelector onLocationSelect={handleLocationSelect} position={[location.lat, location.lng]} />
              </MapContainer>
            </div>
            <p className="map-hint">{t('clickMapForAdvice')}</p>
          </Card>

          <div className="right-panel">
            <Card className="weather-card">
              <div className="card-header">
                <div className="header-left"><Cloud className="header-icon" /><h2>{t('weatherConditions')}</h2></div>
              </div>
              {loading ? (
                <div className="loading">{t('loadingWeather')}</div>
              ) : weather ? (
                <>
                  <div className="weather-content">
                    <div className="weather-item"><span className="weather-label">{t('temperature')}</span><span className="weather-value">{weather.temperature}°C</span></div>
                    <div className="weather-item"><span className="weather-label">{t('feelsLike')}</span><span className="weather-value">{weather.feelsLike}°C</span></div>
                    <div className="weather-item"><span className="weather-label">{t('humidity')}</span><span className="weather-value">{weather.humidity}%</span></div>
                    <div className="weather-item"><span className="weather-label">{t('windSpeed')}</span><span className="weather-value">{weather.windSpeed} km/h</span></div>
                    <div className="weather-item"><span className="weather-label">{t('condition')}</span><span className="weather-value">{weather.condition}</span></div>
                    <div className="weather-item"><span className="weather-label">{t('pressure')}</span><span className="weather-value">{weather.pressure} hPa</span></div>
                  </div>
                </>
              ) : null}
            </Card>

            <Card className="ai-advisory-card">
              <div className="card-header">
                <div className="header-left"><Sparkles className="header-icon" /><h2>{t('aiFarmingAdvisory')}</h2></div>
              </div>
              {loadingAdvice ? (
                <div className="loading-advice">
                  <RefreshCw className="spin" size={32} />
                  <p>{t('analyzingLocation')}</p>
                </div>
              ) : aiAdvice ? (
                <div className="ai-advice-content" dangerouslySetInnerHTML={{ __html: aiAdvice }} />
              ) : (
                <div className="no-advice">
                  <MapPin size={48} />
                  <p>{t('clickMapForAdvice')}</p>
                  <small>{t('adviceIncludes')}</small>
                </div>
              )}
            </Card>
          </div>
        </div>
          </>
        )}

        {activeTab === 'chat' && (
          <div className="chat-tab-container">
            <header className="dashboard-header">
              <h1>{t('aiCropAssistant')}</h1>
              <p className="subtitle">{t('askQuestions')}</p>
            </header>
            <KisanChatbot />
          </div>
        )}
      </main>
    </div>
  )
}

export default ModernDashboard
