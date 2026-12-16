import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cloud, Droplets, Wind, Thermometer, MapPin, Search, ArrowLeft, Sun, CloudRain, AlertTriangle, Eye, Gauge, Leaf, Sprout } from 'lucide-react'
import { useTranslation } from '../context/TranslationContext'
import LanguageToggle from '../components/LanguageToggle'
import { API_BASE_URL } from '../config/api'
import './Weather.css'

const Weather = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [location, setLocation] = useState('Delhi')
  const [searchInput, setSearchInput] = useState('')
  const [weatherData, setWeatherData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchWeather(location)
  }, [])

  const fetchWeather = async (loc) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/weather/detailed?location=${encodeURIComponent(loc)}`)
      const data = await response.json()
      
      if (response.ok) {
        setWeatherData(data)
        setLocation(loc)
      } else {
        setError(data.error || 'Failed to fetch weather data')
      }
    } catch (err) {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchInput.trim()) {
      fetchWeather(searchInput.trim())
    }
  }

  const getWeatherIcon = (condition) => {
    const cond = condition.toLowerCase()
    if (cond.includes('rain')) return '🌧️'
    if (cond.includes('cloud')) return '☁️'
    if (cond.includes('clear')) return '☀️'
    return '☀️'
  }

  const getWindDirection = (degrees) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    return directions[Math.round(degrees / 45) % 8]
  }

  const generateAlerts = (weather) => {
    const alerts = []
    if (weather.current.temperature > 35) {
      alerts.push({
        type: 'high-temp',
        title: t('highTempAlert'),
        message: `${t('temperature')} ${weather.current.temperature}°C.`,
        recommendations: [t('humidity'), t('wind'), t('weatherAdvice')]
      })
    }
    if (weather.current.windSpeed > 25) {
      alerts.push({
        type: 'wind',
        title: t('strongWindAlert'),
        message: `${t('windSpeed')} ${weather.current.windSpeed} km/h.`,
        recommendations: [t('weatherAdvice')]
      })
    }
    return alerts
  }

  const generateFarmingAdvice = (weather) => {
    const advice = []
    if (weather.current.temperature > 30) {
      advice.push('Water crops early morning or late evening to reduce evaporation')
      advice.push('Check soil moisture levels regularly')
    }
    if (weather.current.humidity < 40) {
      advice.push('Low humidity detected - increase irrigation')
    }
    if (weather.forecast[0].precipitationProb > 60) {
      advice.push('Rain expected - delay fertilizer application')
    } else {
      advice.push('Good conditions for field operations')
    }
    return advice
  }

  const alerts = weatherData ? generateAlerts(weatherData) : []
  const farmingAdvice = weatherData ? generateFarmingAdvice(weatherData) : []

  return (
    <div className="weather-page">
      <div className="weather-header">
        <button onClick={() => navigate('/dashboard')} className="back-btn">
          <ArrowLeft size={20} /> {t('back')}
        </button>
        <LanguageToggle />
        <div className="search-bar">
          <MapPin size={18} />
          <input
            type="text"
            placeholder={t('searchLocation')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch(e)}
          />
          <button onClick={handleSearch} disabled={loading}>
            <Search size={18} />
          </button>
        </div>
      </div>

      {loading && <div className="loading">{t('loading')}</div>}
      {error && <div className="error">{error}</div>}

      {weatherData && !loading && (
        <div className="weather-container">
          <div className="main-content">
            <div className="current-weather">
              <div className="section-header">
                <h2>{t('currentWeather')}</h2>
                <div className="location-tag">
                  <MapPin size={14} />
                  {weatherData.location}
                </div>
              </div>
              <div className="weather-grid">
                <div className="weather-stat">
                  <Thermometer size={20} className="stat-icon" />
                  <div className="stat-info">
                    <div className="stat-label">{t('temperature')}</div>
                    <div className="stat-value">{weatherData.current.temperature}°C</div>
                    <div className="stat-sub">{t('feelsLike')} {weatherData.current.feelsLike}°C</div>
                  </div>
                </div>
                <div className="weather-stat">
                  <Droplets size={20} className="stat-icon" />
                  <div className="stat-info">
                    <div className="stat-label">{t('humidity')}</div>
                    <div className="stat-value">{weatherData.current.humidity}%</div>
                    <div className="stat-sub">{t('visibility')} 10km</div>
                  </div>
                </div>
                <div className="weather-stat">
                  <Wind size={20} className="stat-icon" />
                  <div className="stat-info">
                    <div className="stat-label">{t('windSpeed')}</div>
                    <div className="stat-value">{weatherData.current.windSpeed} km/h</div>
                    <div className="stat-sub">{t('pressure')} 1010hPa</div>
                  </div>
                </div>
                <div className="weather-stat">
                  <Sun size={20} className="stat-icon" />
                  <div className="stat-info">
                    <div className="stat-label">{t('uvIndex')}</div>
                    <div className="stat-value">{weatherData.current.temperature > 30 ? '10' : '5'}</div>
                    <div className="stat-sub">{weatherData.current.temperature > 30 ? t('highExposure') : t('moderate')}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="hourly-forecast">
              <h3>{t('hourlyForecast')}</h3>
              <div className="hourly-grid">
                {[0, 3, 6, 9, 12, 15, 18].map((hour, i) => {
                  const temp = weatherData.current.temperature - Math.floor(Math.random() * 5)
                  const time = new Date()
                  time.setHours(time.getHours() + hour)
                  return (
                    <div key={i} className="hourly-item">
                      <div className="hour-time">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                      <div className="hour-icon">{getWeatherIcon(weatherData.current.condition)}</div>
                      <div className="hour-temp">{temp}°</div>
                      <div className="hour-condition">{i % 2 === 0 ? 'Clear' : 'Clouds'}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="day-forecast">
              <h3>{t('fiveDayForecast')}</h3>
              {weatherData.forecast.slice(0, 5).map((day, i) => (
                <div key={i} className="day-item">
                  <div className="day-name">{day.day}</div>
                  <div className="day-condition">{day.condition}</div>
                  <div className="day-temp">Temp: {day.tempMax}° / {day.tempMin}°</div>
                  <div className="day-precip">Precip: {day.precipitationProb}%</div>
                  <div className="day-wind">Wind: {day.windSpeed} km/h</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar-content">
            {alerts.length > 0 && (
              <div className="weather-alerts">
                <div className="alert-header">
                  <AlertTriangle size={18} />
                  <h3>{t('weatherAlerts')}</h3>
                </div>
                {alerts.map((alert, i) => (
                  <div key={i} className={`alert-card alert-${alert.type}`}>
                    <div className="alert-icon">⚠️</div>
                    <div className="alert-content">
                      <div className="alert-title">{alert.title}</div>
                      <div className="alert-message">{alert.message}</div>
                      <div className="alert-recommendations">
                        <strong>{t('recommendations')}:</strong>
                        <ul>
                          {alert.recommendations.map((rec, j) => (
                            <li key={j}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="farming-advisories">
              <div className="advisory-header">
                <Leaf size={18} />
                <h3>{t('farmingAdvisories')}</h3>
              </div>
              <div className="advisory-list">
                {farmingAdvice.map((advice, i) => (
                  <div key={i} className="advisory-item">
                    <Sprout size={16} />
                    <span>{advice}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Weather
