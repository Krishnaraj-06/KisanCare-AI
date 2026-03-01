import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Leaf, Mail, Lock, User, MapPin, Crop, LandPlot, Briefcase, ArrowRight, ArrowLeft, Languages, Navigation, Map } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

const Register = () => {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [step, setStep] = useState(1) // 1: Role selection, 2: Form
  const [selectedRole, setSelectedRole] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    // Farmer fields
    location: '',
    primaryCrop: '',
    landSize: '',
    farmingPreferences: '',
    languagePreference: 'hindi', // hindi|english|both
    // Professional fields
    roleType: '',
    region: '',
    responsibilityScope: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [showMap, setShowMap] = useState(false)
  const [mapCoords, setMapCoords] = useState({ lat: 20.5937, lng: 78.9629 }) // India center

  const roles = [
    {
      id: 'farmer',
      label: 'Farmer',
      icon: <Crop />,
      description: 'Get personalized crop advisory and farming guidance',
    },
    {
      id: 'advisor',
      label: 'Agriculture Officer / Advisor',
      icon: <Briefcase />,
      description: 'Manage advisory services and support farmers',
    },
    {
      id: 'admin',
      label: 'Admin / System Manager',
      icon: <User />,
      description: 'System administration and platform management',
    },
  ]

  const crops = [
    { id: 'wheat', name: 'Wheat' },
    { id: 'rice', name: 'Rice' },
    { id: 'cotton', name: 'Cotton' },
    { id: 'sugarcane', name: 'Sugarcane' },
    { id: 'tomato', name: 'Tomato' },
    { id: 'other', name: 'Other' },
  ]

  const landSizes = [
    { id: 'small', label: 'Less than 1 hectare' },
    { id: 'medium', label: '1-5 hectares' },
    { id: 'large', label: '5-20 hectares' },
    { id: 'very-large', label: 'More than 20 hectares' },
  ]

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId)
    setFormData({ ...formData, role: roleId })
  }

  const getLocationFromCoords = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`
      )
      const data = await response.json()
      
      const city = data.address.city || data.address.town || data.address.village || ''
      const state = data.address.state || ''
      const country = data.address.country || ''
      
      return `${city}${city && state ? ', ' : ''}${state}${state && country ? ', ' : ''}${country}`
    } catch (error) {
      console.error('Geocoding error:', error)
      return ''
    }
  }

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser')
      return
    }

    setIsGettingLocation(true)
    setLocationError('')

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords
        setMapCoords({ lat: latitude, lng: longitude })
        const locationString = await getLocationFromCoords(latitude, longitude)
        
        if (locationString) {
          setFormData({ ...formData, location: locationString, latitude, longitude })
        } else {
          setFormData({ ...formData, location: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, latitude, longitude })
        }
        
        setIsGettingLocation(false)
        setShowMap(true)
      },
      (error) => {
        setIsGettingLocation(false)
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Location access denied. Please enable location permissions.')
            break
          case error.POSITION_UNAVAILABLE:
            setLocationError('Location information unavailable.')
            break
          case error.TIMEOUT:
            setLocationError('Location request timed out.')
            break
          default:
            setLocationError('An error occurred while getting location.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleNext = () => {
    if (!selectedRole) {
      setError('Please select your occupation type')
      return
    }
    setError('')
    setStep(2)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setIsLoading(true)

    const userData = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      ...(formData.role === 'farmer'
        ? {
            location: formData.location,
            latitude: formData.latitude,
            longitude: formData.longitude,
            primaryCrop: formData.primaryCrop,
            landSize: formData.landSize,
            farmingPreferences: formData.farmingPreferences,
            languagePreference: formData.languagePreference,
          }
        : {
            roleType: formData.roleType,
            region: formData.region,
            responsibilityScope: formData.responsibilityScope,
          }),
    }

    const result = register(userData)

    if (result.success) {
      navigate('/dashboard')
    } else {
      setError(result.error || 'Registration failed. Please try again.')
    }

    setIsLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-background">
        <div className="auth-gradient"></div>
      </div>

      <div className="auth-container">
        <div className="auth-header">
          <Link to="/" className="auth-brand">
            <Leaf className="brand-icon" />
            <span className="brand-text">KisanCare AI</span>
          </Link>
        </div>

        <Card className="auth-card">
          <div className="auth-content">
            {step === 1 ? (
              <>
                <div className="role-selection-header">
                  <h1 className="auth-title">Create Your Account</h1>
                  <p className="auth-subtitle">First, select your occupation type</p>
                  <div className="role-selection-badge">
                    <span className="badge-text">Required Step</span>
                  </div>
                </div>

                {error && <div className="auth-error">{error}</div>}

                <div className="role-selection">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      className={`role-option ${selectedRole === role.id ? 'active' : ''}`}
                      onClick={() => handleRoleSelect(role.id)}
                    >
                      <div className="role-icon">{role.icon}</div>
                      <div className="role-info">
                        <h3 className="role-label">{role.label}</h3>
                        <p className="role-description">{role.description}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="auth-actions">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    disabled={!selectedRole}
                  >
                    Continue
                    <ArrowRight className="btn-icon" />
                  </Button>
                </div>

                <div className="auth-footer">
                  <p className="auth-footer-text">
                    Already have an account?{' '}
                    <Link to="/login" className="auth-link">
                      Sign in
                    </Link>
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="auth-step-header">
                  <button
                    type="button"
                    className="back-button-text"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="btn-icon" />
                    Back
                  </button>
                  <h1 className="auth-title">Complete Your Profile</h1>
                  <p className="auth-subtitle">
                    {selectedRole === 'farmer'
                      ? 'Tell us about your farming setup'
                      : 'Tell us about your professional role'}
                  </p>
                </div>

                {error && <div className="auth-error">{error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                  <div className="form-group">
                    <label className="form-label">
                      <User className="form-icon" />
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <Mail className="form-icon" />
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="your.email@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">
                        <Lock className="form-icon" />
                        Password
                      </label>
                      <input
                        type="password"
                        className="form-input"
                        placeholder="At least 6 characters"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        minLength={6}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        <Lock className="form-icon" />
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        className="form-input"
                        placeholder="Re-enter password"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {selectedRole === 'farmer' ? (
                    <>
                      <div className="form-group">
                        <label className="form-label">
                          <MapPin className="form-icon" />
                          Location
                        </label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="e.g., Punjab, India"
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            required
                            style={{ flex: 1 }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleGetLocation}
                            disabled={isGettingLocation}
                            style={{ whiteSpace: 'nowrap', minWidth: 'fit-content' }}
                          >
                            <Navigation className="btn-icon" style={{ width: '16px', height: '16px' }} />
                            {isGettingLocation ? 'Getting...' : 'Use My Location'}
                          </Button>
                        </div>
                        {locationError && (
                          <div style={{ color: '#ef4444', fontSize: '0.875rem', marginTop: '4px' }}>
                            {locationError}
                          </div>
                        )}
                        {showMap && formData.location && (
                          <div style={{ marginTop: '12px', border: '1px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden' }}>
                            <div style={{ padding: '8px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Map size={16} style={{ color: '#10b981' }} />
                              <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Your Location on Map</span>
                            </div>
                            <iframe
                              width="100%"
                              height="200"
                              frameBorder="0"
                              style={{ border: 0 }}
                              src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapCoords.lng-0.01},${mapCoords.lat-0.01},${mapCoords.lng+0.01},${mapCoords.lat+0.01}&layer=mapnik&marker=${mapCoords.lat},${mapCoords.lng}`}
                              allowFullScreen
                            />
                          </div>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          <Crop className="form-icon" />
                          Primary Crop Type
                        </label>
                        <select
                          className="form-input"
                          value={formData.primaryCrop}
                          onChange={(e) => setFormData({ ...formData, primaryCrop: e.target.value })}
                          required
                        >
                          <option value="">Select crop type</option>
                          {crops.map((crop) => (
                            <option key={crop.id} value={crop.id}>
                              {crop.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          <LandPlot className="form-icon" />
                          Land Size
                        </label>
                        <select
                          className="form-input"
                          value={formData.landSize}
                          onChange={(e) => setFormData({ ...formData, landSize: e.target.value })}
                          required
                        >
                          <option value="">Select land size</option>
                          {landSizes.map((size) => (
                            <option key={size.id} value={size.id}>
                              {size.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          Farming Preferences (Optional)
                        </label>
                        <textarea
                          className="form-input form-textarea"
                          placeholder="e.g., Organic farming, Sustainable practices, etc."
                          value={formData.farmingPreferences}
                          onChange={(e) => setFormData({ ...formData, farmingPreferences: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          <Languages className="form-icon" />
                          Language Preference
                        </label>
                        <select
                          className="form-input"
                          value={formData.languagePreference}
                          onChange={(e) => setFormData({ ...formData, languagePreference: e.target.value })}
                          required
                        >
                          <option value="hindi">Hindi</option>
                          <option value="english">English</option>
                          <option value="both">Both (Hindi & English)</option>
                        </select>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="form-group">
                        <label className="form-label">
                          <Briefcase className="form-icon" />
                          Role Type
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., Senior Agriculture Officer"
                          value={formData.roleType}
                          onChange={(e) => setFormData({ ...formData, roleType: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          <MapPin className="form-icon" />
                          Region of Operation
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g., North India, Maharashtra"
                          value={formData.region}
                          onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">
                          Responsibility Scope
                        </label>
                        <textarea
                          className="form-input form-textarea"
                          placeholder="Describe your responsibilities and scope of work"
                          value={formData.responsibilityScope}
                          onChange={(e) => setFormData({ ...formData, responsibilityScope: e.target.value })}
                          rows={3}
                          required
                        />
                      </div>
                    </>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="auth-submit"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Creating account...' : 'Create Account'}
                    <ArrowRight className="btn-icon" />
                  </Button>
                </form>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}

export default Register
