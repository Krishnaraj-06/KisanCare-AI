import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Leaf, Cloud, Droplets, Wind, AlertTriangle, TrendingUp, Calendar, ArrowLeft, Loader } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { API_BASE_URL } from '../config/api'
import Card from '../components/Card'
import Button from '../components/Button'
import './DecisionSupport.css'

const DecisionSupport = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [location, setLocation] = useState({ lat: '', lon: '', name: '' })
  const [crop, setCrop] = useState('')
  const [season, setSeason] = useState('')
  const [growthStage, setGrowthStage] = useState('')
  const [soilType, setSoilType] = useState('')
  const [weather, setWeather] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user?.latitude && user?.longitude) {
      setLocation({ lat: user.latitude, lon: user.longitude, name: user.location || '' })
      fetchWeather(user.latitude, user.longitude, user.location)
    }
  }, [user])

  const fetchWeather = async (lat, lon, locationName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/weather?lat=${lat}&lon=${lon}&location=${locationName}`)
      const data = await response.json()
      setWeather(data)
    } catch (error) {
      console.error('Weather fetch error:', error)
    }
  }

  const getDecisionSupport = async () => {
    if (!location.lat || !location.lon || !crop || !season || !growthStage) {
      alert('Please fill all required fields')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/decision-support`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: location.lat,
          longitude: location.lon,
          locationName: location.name,
          crop,
          season,
          growthStage,
          soilType,
          weather
        })
      })
      const data = await response.json()
      setAnalysis(data.analysis)
    } catch (error) {
      console.error('Decision support error:', error)
      alert('Failed to get AI analysis. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude.toFixed(4)
          const lon = position.coords.longitude.toFixed(4)
          setLocation({ lat, lon, name: 'Current Location' })
          fetchWeather(lat, lon, 'Current Location')
        },
        (error) => alert('Unable to get location: ' + error.message)
      )
    }
  }

  return (
    <div className="decision-support">
      <header className="ds-header">
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          <ArrowLeft /> Back to Dashboard
        </Button>
        <h1>AI Decision Support System</h1>
      </header>

      <div className="ds-container">
        <Card className="input-section">
          <h2>Location & Crop Details</h2>
          
          <div className="form-group">
            <label>Location</label>
            <div className="location-input">
              <input
                type="text"
                placeholder="Latitude"
                value={location.lat}
                onChange={(e) => setLocation({ ...location, lat: e.target.value })}
              />
              <input
                type="text"
                placeholder="Longitude"
                value={location.lon}
                onChange={(e) => setLocation({ ...location, lon: e.target.value })}
              />
              <Button onClick={getCurrentLocation}>
                <MapPin /> Use Current
              </Button>
            </div>
            <input
              type="text"
              placeholder="District/State"
              value={location.name}
              onChange={(e) => setLocation({ ...location, name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Crop *</label>
              <select value={crop} onChange={(e) => setCrop(e.target.value)}>
                <option value="">Select Crop</option>
                <option value="wheat">Wheat</option>
                <option value="rice">Rice</option>
                <option value="cotton">Cotton</option>
                <option value="sugarcane">Sugarcane</option>
                <option value="maize">Maize</option>
                <option value="potato">Potato</option>
                <option value="tomato">Tomato</option>
              </select>
            </div>

            <div className="form-group">
              <label>Season *</label>
              <select value={season} onChange={(e) => setSeason(e.target.value)}>
                <option value="">Select Season</option>
                <option value="kharif">Kharif (Monsoon)</option>
                <option value="rabi">Rabi (Winter)</option>
                <option value="zaid">Zaid (Summer)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Growth Stage *</label>
              <select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                <option value="">Select Stage</option>
                <option value="germination">Germination</option>
                <option value="vegetative">Vegetative</option>
                <option value="flowering">Flowering</option>
                <option value="fruiting">Fruiting/Grain Filling</option>
                <option value="maturity">Maturity</option>
              </select>
            </div>

            <div className="form-group">
              <label>Soil Type</label>
              <select value={soilType} onChange={(e) => setSoilType(e.target.value)}>
                <option value="">Select Soil Type</option>
                <option value="alluvial">Alluvial</option>
                <option value="black">Black (Regur)</option>
                <option value="red">Red</option>
                <option value="laterite">Laterite</option>
                <option value="sandy">Sandy</option>
                <option value="clay">Clay</option>
              </select>
            </div>
          </div>

          {weather && (
            <div className="weather-preview">
              <h3><Cloud /> Current Weather</h3>
              <div className="weather-stats">
                <span><Droplets /> {weather.temperature}°C</span>
                <span><Wind /> {weather.humidity}%</span>
                <span>{weather.windSpeed} km/h</span>
              </div>
            </div>
          )}

          <Button variant="primary" onClick={getDecisionSupport} disabled={loading}>
            {loading ? <><Loader className="spin" /> Analyzing...</> : 'Get AI Analysis'}
          </Button>
        </Card>

        {analysis && (
          <Card className="analysis-section">
            <h2>AI Analysis & Recommendations</h2>
            <div className="analysis-content" dangerouslySetInnerHTML={{ __html: analysis }} />
          </Card>
        )}
      </div>
    </div>
  )
}

export default DecisionSupport
