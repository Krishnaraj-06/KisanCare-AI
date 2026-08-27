import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Cloud,
  Droplets,
  Leaf,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Sun,
  Wind,
  Thermometer,
  BarChart3,
  Sparkles,
  User,
  LogOut,
  Calendar,
  Activity,
} from 'lucide-react'
import Card from '../components/Card'
import Badge from '../components/Badge'
import Button from '../components/Button'
import { useAuth } from '../context/AuthContext'
import { CROP_PROFILES, getCropProfile, calculateCropMetrics, generateCropAlerts, generateCropRecommendations } from '../engine/cropProfiles'
import { generateWeather } from '../engine/weatherSim'
import { generateCropHistory } from '../engine/cropHistory'
import './Dashboard.css'

const Dashboard = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  
  // Centralized state
  const [selectedCrop, setSelectedCrop] = useState('wheat')
  const [activeSection, setActiveSection] = useState('overview')
  const [weather, setWeather] = useState(null)

  // Set initial crop from user profile if available
  useEffect(() => {
    if (user?.primaryCrop) {
      setSelectedCrop(user.primaryCrop)
    }
  }, [user?.primaryCrop])

  // Initialize weather
  useEffect(() => {
    try {
      const location = user?.location || 'Punjab, India'
      const initialWeather = generateWeather(location)
      setWeather(initialWeather)
      
      // Update weather periodically
      const interval = setInterval(() => {
        try {
          setWeather(generateWeather(location))
        } catch (err) {
          console.error('Error updating weather:', err)
        }
      }, 30000) // Every 30 seconds

      return () => clearInterval(interval)
    } catch (err) {
      console.error('Error initializing weather:', err)
      // Fallback weather
      setWeather({
        current: { temperature: 28, humidity: 60, windSpeed: 10, condition: 'Sunny' },
        forecast: [
          { day: 'Today', temp: 28, humidity: 60, windSpeed: 10, condition: 'Sunny' },
          { day: 'Tomorrow', temp: 26, humidity: 65, windSpeed: 12, condition: 'Cloudy' },
          { day: 'Day 3', temp: 24, humidity: 70, windSpeed: 8, condition: 'Rain' },
        ],
      })
    }
  }, [user?.location])

  // Calculate all metrics based on selected crop and weather
  const metrics = useMemo(() => {
    if (!weather || !weather.current) return null
    try {
      return calculateCropMetrics(selectedCrop, weather.current, 'normal')
    } catch (err) {
      console.error('Error calculating metrics:', err)
      return null
    }
  }, [selectedCrop, weather])

  // Generate alerts and recommendations
  const alerts = useMemo(() => {
    if (!weather || !weather.current || !metrics) return []
    try {
      return generateCropAlerts(selectedCrop, weather.current, metrics)
    } catch (err) {
      console.error('Error generating alerts:', err)
      return []
    }
  }, [selectedCrop, weather, metrics])

  const recommendations = useMemo(() => {
    if (!weather || !weather.current || !metrics) return []
    try {
      return generateCropRecommendations(selectedCrop, weather.current, metrics)
    } catch (err) {
      console.error('Error generating recommendations:', err)
      return []
    }
  }, [selectedCrop, weather, metrics])

  // Crop history
  const cropHistory = useMemo(() => {
    try {
      return generateCropHistory(selectedCrop, 6)
    } catch (err) {
      console.error('Error generating crop history:', err)
      return []
    }
  }, [selectedCrop])

  const crop = useMemo(() => {
    try {
      return getCropProfile(selectedCrop)
    } catch (err) {
      console.error('Error getting crop profile:', err)
      return getCropProfile('wheat') // Fallback
    }
  }, [selectedCrop])

  // Insights based on metrics
  const insights = useMemo(() => {
    if (!metrics) return []
    return [
      {
        label: 'Expected Yield',
        value: `${metrics.expectedYield} ${metrics.yieldUnit}`,
        change: `${metrics.yieldChange >= 0 ? '+' : ''}${metrics.yieldChange}%`,
        trend: metrics.yieldChange >= 0 ? 'up' : 'down',
        icon: <TrendingUp />,
      },
      {
        label: 'Water Efficiency',
        value: `${metrics.waterEfficiency}%`,
        change: `${metrics.waterChange >= 0 ? '+' : ''}${metrics.waterChange}%`,
        trend: metrics.waterChange >= 0 ? 'up' : 'down',
        icon: <Droplets />,
      },
      {
        label: 'Cost Savings',
        value: `₹${metrics.costSavings.toLocaleString('en-IN')}`,
        change: `${metrics.costChange >= 0 ? '+' : ''}${metrics.costChange}%`,
        trend: metrics.costChange >= 0 ? 'up' : 'down',
        icon: <BarChart3 />,
      },
    ]
  }, [metrics])

  // Health badge
  const healthBadge = useMemo(() => {
    if (!metrics) return { label: 'Good', variant: 'info' }
    if (metrics.overallHealth >= 85) return { label: 'Excellent', variant: 'success' }
    if (metrics.overallHealth >= 70) return { label: 'Good', variant: 'info' }
    if (metrics.overallHealth >= 55) return { label: 'Watch', variant: 'warning' }
    return { label: 'At Risk', variant: 'danger' }
  }, [metrics])

  // Weather icon helper
  const weatherIconFor = (condition) => {
    if (condition === 'Rain') return <Droplets />
    if (condition === 'Storm') return <Wind />
    if (condition === 'Cloudy') return <Cloud />
    return <Sun />
  }

  // Section content renderer
  const renderSectionContent = () => {
    if (!weather || !metrics) {
      return (
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '400px',
          fontSize: '1.125rem',
          color: 'var(--color-text-secondary)'
        }}>
          Loading dashboard data...
        </div>
      )
    }

    switch (activeSection) {
      case 'overview':
        return (
          <>
            {/* Quick Stats */}
            <section className="quick-stats">
              {insights && insights.length > 0 ? insights.map((insight, index) => (
                <Card key={index} hover className="stat-card">
                  <div className="stat-icon-wrapper">{insight.icon}</div>
                  <div className="stat-content">
                    <div className="stat-label">{insight.label}</div>
                    <div className="stat-value">{insight.value}</div>
                    <div className={`stat-change ${insight.trend}`}>
                      {insight.change} from baseline
                    </div>
                  </div>
                </Card>
              )) : (
                <Card className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Loading metrics...</div>
                  </div>
                </Card>
              )}
            </section>

            {/* Crop Health Overview */}
            <section className="crop-health-section">
              <Card gradient className="health-card">
                <div className="health-header">
                  <h2 className="section-title">Crop Health Overview</h2>
                  <Badge variant={healthBadge.variant}>{healthBadge.label}</Badge>
                </div>
                <div className="health-score">
                  <div className="score-circle">
                    <div className="score-value">{metrics.overallHealth}%</div>
                    <div className="score-label">Overall Health</div>
                  </div>
                </div>
                <div className="health-metrics">
                  <div className="health-metric">
                    <div className="metric-header">
                      <span className="metric-label">Growth</span>
                      <span className="metric-value">{metrics.growth}%</span>
                    </div>
                    <div className="metric-bar">
                      <div className="metric-bar-fill" style={{ width: `${metrics.growth}%` }}></div>
                    </div>
                  </div>
                  <div className="health-metric">
                    <div className="metric-header">
                      <span className="metric-label">Soil Quality</span>
                      <span className="metric-value">{metrics.soil}%</span>
                    </div>
                    <div className="metric-bar">
                      <div className="metric-bar-fill" style={{ width: `${metrics.soil}%` }}></div>
                    </div>
                  </div>
                  <div className="health-metric">
                    <div className="metric-header">
                      <span className="metric-label">Water Level</span>
                      <span className="metric-value">{metrics.water}%</span>
                    </div>
                    <div className="metric-bar">
                      <div className="metric-bar-fill" style={{ width: `${metrics.water}%` }}></div>
                    </div>
                  </div>
                  <div className="health-metric">
                    <div className="metric-header">
                      <span className="metric-label">Nutrients</span>
                      <span className="metric-value">{metrics.nutrients}%</span>
                    </div>
                    <div className="metric-bar">
                      <div className="metric-bar-fill" style={{ width: `${metrics.nutrients}%` }}></div>
                    </div>
                  </div>
                </div>
              </Card>
            </section>

            {/* Two Column Layout */}
            <div className="dashboard-grid">
              {/* Weather Section */}
              <section className="weather-section">
                <Card hover className="weather-card">
                  <div className="weather-header">
                    <h2 className="section-title">Weather Forecast</h2>
                    <div className="weather-main-icon">{weatherIconFor(weather.current.condition)}</div>
                  </div>
                  <div className="weather-current">
                    <div className="current-temp">
                      <Thermometer className="temp-icon" />
                      <span className="temp-value">{weather.current.temperature}°C</span>
                    </div>
                    <div className="current-condition">{weather.current.condition}</div>
                    <div className="current-details">
                      <div className="detail-item">
                        <Droplets className="detail-icon" />
                        <span>Humidity: {weather.current.humidity}%</span>
                      </div>
                      <div className="detail-item">
                        <Wind className="detail-icon" />
                        <span>Wind: {weather.current.windSpeed} km/h</span>
                      </div>
                    </div>
                  </div>
                  <div className="weather-forecast">
                    {weather.forecast.map((day, index) => (
                      <div key={index} className="forecast-item">
                        <div className="forecast-day">{day.day}</div>
                        <div className="forecast-icon">{weatherIconFor(day.condition)}</div>
                        <div className="forecast-temp">{day.temp}°C</div>
                        <div className="forecast-condition">{day.condition}</div>
                      </div>
                    ))}
                  </div>
                </Card>
              </section>

              {/* Alerts Section */}
              <section className="alerts-section">
                <Card hover className="alerts-card">
                  <div className="alerts-header">
                    <h2 className="section-title">Recent Alerts</h2>
                    <Badge variant={alerts.some((a) => a.type === 'warning') ? 'warning' : 'info'}>
                      {alerts.length}
                    </Badge>
                  </div>
                  <div className="alerts-list">
                    {alerts.length > 0 ? (
                      alerts.map((alert) => (
                        <div key={alert.id} className={`alert-item alert-${alert.type}`}>
                          <div className="alert-icon-wrapper">
                            {alert.type === 'warning' && <AlertTriangle className="alert-icon" />}
                            {alert.type === 'info' && <Cloud className="alert-icon" />}
                            {alert.type === 'success' && <CheckCircle2 className="alert-icon" />}
                          </div>
                          <div className="alert-content">
                            <div className="alert-title">{alert.title}</div>
                            <div className="alert-message">{alert.message}</div>
                            <div className="alert-footer">
                              <span className="alert-time">{alert.time}</span>
                              <button className="alert-action">{alert.action}</button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="no-alerts">No active alerts</div>
                    )}
                  </div>
                </Card>
              </section>
            </div>
          </>
        )

      case 'crops':
        return (
          <section className="crops-section">
            <Card gradient className="crops-card">
              <div className="crops-header">
                <h2 className="section-title">My Crops - {crop.name}</h2>
                <Badge variant="info">{crop.season}</Badge>
              </div>
              <div className="crop-details-grid">
                <div className="crop-detail-item">
                  <div className="detail-label">Growth Stage</div>
                  <div className="detail-value">{crop.growthStage}</div>
                </div>
                <div className="crop-detail-item">
                  <div className="detail-label">Days to Harvest</div>
                  <div className="detail-value">{crop.daysToHarvest} days</div>
                </div>
                <div className="crop-detail-item">
                  <div className="detail-label">Water Requirement</div>
                  <div className="detail-value">{crop.waterRequirement}</div>
                </div>
                <div className="crop-detail-item">
                  <div className="detail-label">Base Yield</div>
                  <div className="detail-value">{crop.baseYield} {metrics?.yieldUnit || 'tons/hectare'}</div>
                </div>
              </div>
              <div className="crop-history">
                <h3 className="history-title">Yield History (Last 6 Months)</h3>
                <div className="history-chart">
                  {cropHistory.map((entry, index) => (
                    <div key={index} className="history-bar">
                      <div className="bar-value" style={{ height: `${(entry.yield / crop.baseYield) * 100}%` }}></div>
                      <div className="bar-label">{entry.month}</div>
                      <div className="bar-tooltip">{entry.yield.toFixed(1)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </section>
        )

      case 'weather':
        return (
          <section className="weather-detail-section">
            <Card gradient className="weather-detail-card">
              <h2 className="section-title">Weather Conditions for {crop.name}</h2>
              <div className="weather-analysis">
                <div className="analysis-item">
                  <div className="analysis-label">Current Temperature</div>
                  <div className={`analysis-value ${weather.current.temperature < crop.idealTemp.min || weather.current.temperature > crop.idealTemp.max ? 'warning' : 'good'}`}>
                    {weather.current.temperature}°C
                  </div>
                  <div className="analysis-range">
                    Ideal: {crop.idealTemp.min}°C - {crop.idealTemp.max}°C
                  </div>
                </div>
                <div className="analysis-item">
                  <div className="analysis-label">Current Humidity</div>
                  <div className={`analysis-value ${weather.current.humidity < crop.idealHumidity.min || weather.current.humidity > crop.idealHumidity.max ? 'warning' : 'good'}`}>
                    {weather.current.humidity}%
                  </div>
                  <div className="analysis-range">
                    Ideal: {crop.idealHumidity.min}% - {crop.idealHumidity.max}%
                  </div>
                </div>
                <div className="analysis-item">
                  <div className="analysis-label">Weather Condition</div>
                  <div className="analysis-value">{weather.current.condition}</div>
                  <div className="analysis-impact">
                    {weather.current.condition === 'Rain' && crop.waterRequirement === 'high' 
                      ? 'Beneficial for crop' 
                      : weather.current.condition === 'Rain' && crop.waterRequirement === 'low'
                      ? 'May cause waterlogging'
                      : 'Normal conditions'}
                  </div>
                </div>
              </div>
              <div className="forecast-detail">
                <h3 className="forecast-title">7-Day Forecast</h3>
                <div className="forecast-list">
                  {weather.forecast.map((day, index) => (
                    <div key={index} className="forecast-detail-item">
                      <div className="forecast-day-name">{day.day}</div>
                      <div className="forecast-icon-large">{weatherIconFor(day.condition)}</div>
                      <div className="forecast-temp-large">{day.temp}°C</div>
                      <div className="forecast-humidity">Humidity: {day.humidity}%</div>
                      <div className="forecast-wind">Wind: {day.windSpeed} km/h</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </section>
        )

      case 'advisory':
        return (
          <section className="advisory-section">
            <Card gradient className="advisory-card">
              <div className="advisory-header">
                <h2 className="section-title">AI Recommendations for {crop.name}</h2>
                <Sparkles className="ai-icon" />
              </div>
              <div className="recommendations-grid">
                {recommendations.length > 0 ? (
                  recommendations.map((rec) => (
                    <Card key={rec.id} hover className="recommendation-item">
                      <div className="rec-header">
                        <div className="rec-icon-wrapper">
                          {rec.category === 'Irrigation' ? (
                            <Droplets className="rec-icon" />
                          ) : rec.category === 'Fertilizer' ? (
                            <Leaf className="rec-icon" />
                          ) : rec.category === 'Pest Control' ? (
                            <AlertTriangle className="rec-icon" />
                          ) : rec.category === 'Harvest' ? (
                            <CheckCircle2 className="rec-icon" />
                          ) : (
                            <Sparkles className="rec-icon" />
                          )}
                        </div>
                        <Badge
                          variant={
                            rec.priority === 'high' ? 'danger' : rec.priority === 'medium' ? 'warning' : 'info'
                          }
                        >
                          {rec.priority}
                        </Badge>
                      </div>
                      <div className="rec-category">{rec.category}</div>
                      <h3 className="rec-title">{rec.title}</h3>
                      <p className="rec-description">{rec.description}</p>
                      <Button variant="primary" size="sm" className="rec-action">
                        Take Action
                      </Button>
                    </Card>
                  ))
                ) : (
                  <div className="no-recommendations">No recommendations at this time</div>
                )}
              </div>
            </Card>
          </section>
        )

      case 'reports':
        return (
          <section className="reports-section">
            <Card gradient className="reports-card">
              <h2 className="section-title">Performance Reports - {crop.name}</h2>
              <div className="reports-summary">
                <div className="report-item">
                  <div className="report-label">Average Yield (6 months)</div>
                  <div className="report-value">
                    {(cropHistory.reduce((sum, h) => sum + h.yield, 0) / cropHistory.length).toFixed(1)} {metrics?.yieldUnit || 'tons/hectare'}
                  </div>
                </div>
                <div className="report-item">
                  <div className="report-label">Average Health</div>
                  <div className="report-value">
                    {Math.round(cropHistory.reduce((sum, h) => sum + h.health, 0) / cropHistory.length)}%
                  </div>
                </div>
                <div className="report-item">
                  <div className="report-label">Total Water Used</div>
                  <div className="report-value">
                    {cropHistory.reduce((sum, h) => sum + h.waterUsed, 0).toLocaleString('en-IN')} L
                  </div>
                </div>
                <div className="report-item">
                  <div className="report-label">Total Cost</div>
                  <div className="report-value">
                    ₹{cropHistory.reduce((sum, h) => sum + h.cost, 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
              <div className="trends-section">
                <h3 className="trends-title">Trends</h3>
                <div className="trends-grid">
                  <div className="trend-item">
                    <Activity className="trend-icon" />
                    <div className="trend-label">Yield Trend</div>
                    <div className={`trend-value ${cropHistory[cropHistory.length - 1].yield > cropHistory[0].yield ? 'up' : 'down'}`}>
                      {cropHistory[cropHistory.length - 1].yield > cropHistory[0].yield ? '↑ Improving' : '↓ Declining'}
                    </div>
                  </div>
                  <div className="trend-item">
                    <TrendingUp className="trend-icon" />
                    <div className="trend-label">Health Trend</div>
                    <div className={`trend-value ${cropHistory[cropHistory.length - 1].health > cropHistory[0].health ? 'up' : 'down'}`}>
                      {cropHistory[cropHistory.length - 1].health > cropHistory[0].health ? '↑ Improving' : '↓ Declining'}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </section>
        )

      default:
        return null
    }
  }

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Leaf className="brand-icon" />
            <span className="brand-text">KisanCare AI</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveSection('overview')}
          >
            <BarChart3 className="nav-icon" />
            <span>Overview</span>
          </button>
          <button
            className={`nav-item ${activeSection === 'crops' ? 'active' : ''}`}
            onClick={() => setActiveSection('crops')}
          >
            <Leaf className="nav-icon" />
            <span>My Crops</span>
          </button>
          <button
            className={`nav-item ${activeSection === 'weather' ? 'active' : ''}`}
            onClick={() => setActiveSection('weather')}
          >
            <Cloud className="nav-icon" />
            <span>Weather</span>
          </button>
          <button
            className={`nav-item ${activeSection === 'advisory' ? 'active' : ''}`}
            onClick={() => setActiveSection('advisory')}
          >
            <Sparkles className="nav-icon" />
            <span>AI Advisory</span>
          </button>
          <button
            className={`nav-item ${activeSection === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveSection('reports')}
          >
            <TrendingUp className="nav-icon" />
            <span>Reports</span>
          </button>
          <button
            className="nav-item"
            onClick={() => navigate('/mandi')}
          >
            <ShoppingCart className="nav-icon" />
            <span>Mandi Prices</span>
          </button>
          <button
            className="nav-item"
            onClick={(e) => {
              e.preventDefault()
              navigate('/profile')
            }}
          >
            <User className="nav-icon" />
            <span>Profile</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">
            {user && (
              <div className="sidebar-user-info">
                <div className="sidebar-user-name">{user.name}</div>
                <div className="sidebar-user-role">
                  {user.role === 'farmer' ? 'Farmer' : user.role === 'advisor' ? 'Advisor' : 'Admin'}
                </div>
              </div>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              logout()
              navigate('/')
            }}
            className="back-button"
          >
            <LogOut className="btn-icon" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-content">
            <div>
              <h1 className="dashboard-title">Dashboard</h1>
              <p className="dashboard-subtitle">
                <MapPin className="location-icon" />
                Location: {user?.location || 'Not set'}
              </p>
              {user && (
                <p className="dashboard-user">
                  Welcome back, <strong>{user.name}</strong>
                </p>
              )}
            </div>
            <div className="header-actions">
              <Button variant="outline" onClick={() => navigate('/profile')} className="profile-button-header">
                <User className="btn-icon" />
                {user?.name?.split(' ')[0] || 'Profile'}
              </Button>
              <Button variant="primary" onClick={() => navigate('/decision-support')}>
                <Sparkles className="btn-icon" />
                AI Decision Support
              </Button>
            </div>
          </div>
        </header>

        {/* Crop Selector */}
        <section className="crop-selector-section">
          <div className="crop-selector">
            <label className="selector-label">Select Crop:</label>
            <div className="crop-options">
              {Object.values(CROP_PROFILES).map((crop) => (
                <button
                  key={crop.id}
                  className={`crop-option ${selectedCrop === crop.id ? 'active' : ''}`}
                  onClick={() => setSelectedCrop(crop.id)}
                >
                  <span className="crop-emoji">{crop.icon}</span>
                  <span className="crop-name">{crop.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Dynamic Content Based on Active Section */}
        {renderSectionContent()}
      </main>
    </div>
  )
}

export default Dashboard
