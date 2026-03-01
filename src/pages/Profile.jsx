import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  Mail,
  MapPin,
  Crop,
  LandPlot,
  Briefcase,
  Save,
  ArrowLeft,
  Edit,
  Shield,
  Languages,
  LogOut,
} from 'lucide-react'
import Card from '../components/Card'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { useAuth } from '../context/AuthContext'
import './Profile.css'

const Profile = () => {
  const navigate = useNavigate()
  const { user, updateProfile, logout } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    location: user?.location || '',
    primaryCrop: user?.primaryCrop || '',
    landSize: user?.landSize || '',
    farmingPreferences: user?.farmingPreferences || '',
    languagePreference: user?.languagePreference || 'hindi',
    roleType: user?.roleType || '',
    region: user?.region || '',
    responsibilityScope: user?.responsibilityScope || '',
  })

  useEffect(() => {
    // Reset form data when user changes
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        location: user.location || '',
        primaryCrop: user.primaryCrop || '',
        landSize: user.landSize || '',
        farmingPreferences: user.farmingPreferences || '',
        languagePreference: user.languagePreference || 'hindi',
        roleType: user.roleType || '',
        region: user.region || '',
        responsibilityScope: user.responsibilityScope || '',
      })
    }
  }, [user])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isLoading, setIsLoading] = useState(false)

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

  const roleLabels = {
    farmer: 'Farmer',
    advisor: 'Agriculture Officer / Advisor',
    admin: 'Admin / System Manager',
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setIsLoading(true)

    const updates = {
      name: formData.name,
      email: formData.email,
      ...(user?.role === 'farmer'
        ? {
            location: formData.location,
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

    const result = updateProfile(updates)

    if (result.success) {
      setSuccess('Profile updated successfully!')
      setIsEditing(false)
      setTimeout(() => setSuccess(''), 3000)
    } else {
      setError(result.error || 'Failed to update profile')
    }

    setIsLoading(false)
  }

  if (!user) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <Card>
            <p>Please log in to view your profile.</p>
            <Button onClick={() => navigate('/login')}>Go to Login</Button>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="btn-icon" />
            Back to Dashboard
          </Button>
          <h1 className="profile-title">My Profile</h1>
        </div>

        {success && (
          <div className="profile-success">
            {success}
          </div>
        )}

        {error && (
          <div className="profile-error">
            {error}
          </div>
        )}

        <div className="profile-grid">
          {/* Profile Overview Card */}
          <Card gradient className="profile-overview">
            <div className="profile-avatar">
              <User className="avatar-icon" />
            </div>
            <h2 className="profile-name">{user.name}</h2>
            <Badge variant="info" className="profile-role-badge">
              {roleLabels[user.role] || user.role}
            </Badge>
            <p className="profile-email">
              <Mail className="profile-meta-icon" />
              {user.email}
            </p>
            {user.createdAt && (
              <p className="profile-meta">
                Member since {new Date(user.createdAt).toLocaleDateString()}
              </p>
            )}
          </Card>

          {/* Profile Details Card */}
          <Card hover className="profile-details">
            <div className="profile-details-header">
              <h2 className="section-title">Profile Information</h2>
              {!isEditing && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="btn-icon" />
                  Edit Profile
                </Button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSave} className="profile-form">
                <div className="form-group">
                  <label className="form-label">
                    <User className="form-icon" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="form-input"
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
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                {user.role === 'farmer' ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">
                        <MapPin className="form-icon" />
                        Location
                      </label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        required
                      />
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
                        Farming Preferences
                      </label>
                      <textarea
                        className="form-input form-textarea"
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
                        value={formData.responsibilityScope}
                        onChange={(e) => setFormData({ ...formData, responsibilityScope: e.target.value })}
                        rows={3}
                        required
                      />
                    </div>
                  </>
                )}

                <div className="profile-form-actions">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false)
                      setFormData({
                        name: user.name || '',
                        email: user.email || '',
                        location: user.location || '',
                        primaryCrop: user.primaryCrop || '',
                        landSize: user.landSize || '',
                        farmingPreferences: user.farmingPreferences || '',
                        languagePreference: user.languagePreference || 'hindi',
                        roleType: user.roleType || '',
                        region: user.region || '',
                        responsibilityScope: user.responsibilityScope || '',
                      })
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isLoading}>
                    <Save className="btn-icon" />
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="profile-info">
                <div className="info-item">
                  <span className="info-label">Name</span>
                  <span className="info-value">{user.name}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Email</span>
                  <span className="info-value">{user.email}</span>
                </div>

                {user.role === 'farmer' ? (
                  <>
                    {user.location && (
                      <div className="info-item">
                        <span className="info-label">
                          <MapPin className="info-icon" />
                          Location
                        </span>
                        <span className="info-value">{user.location}</span>
                      </div>
                    )}
                    {user.primaryCrop && (
                      <div className="info-item">
                        <span className="info-label">
                          <Crop className="info-icon" />
                          Primary Crop
                        </span>
                        <span className="info-value">
                          {crops.find((c) => c.id === user.primaryCrop)?.name || user.primaryCrop}
                        </span>
                      </div>
                    )}
                    {user.landSize && (
                      <div className="info-item">
                        <span className="info-label">
                          <LandPlot className="info-icon" />
                          Land Size
                        </span>
                        <span className="info-value">
                          {landSizes.find((s) => s.id === user.landSize)?.label || user.landSize}
                        </span>
                      </div>
                    )}
                    {user.farmingPreferences && (
                      <div className="info-item">
                        <span className="info-label">Farming Preferences</span>
                        <span className="info-value">{user.farmingPreferences}</span>
                      </div>
                    )}
                    {user.languagePreference && (
                      <div className="info-item">
                        <span className="info-label">
                          <Languages className="info-icon" />
                          Language Preference
                        </span>
                        <span className="info-value">
                          {user.languagePreference === 'hindi' ? 'Hindi' : 
                           user.languagePreference === 'english' ? 'English' : 
                           'Both (Hindi & English)'}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {user.roleType && (
                      <div className="info-item">
                        <span className="info-label">
                          <Briefcase className="info-icon" />
                          Role Type
                        </span>
                        <span className="info-value">{user.roleType}</span>
                      </div>
                    )}
                    {user.region && (
                      <div className="info-item">
                        <span className="info-label">
                          <MapPin className="info-icon" />
                          Region
                        </span>
                        <span className="info-value">{user.region}</span>
                      </div>
                    )}
                    {user.responsibilityScope && (
                      <div className="info-item">
                        <span className="info-label">Responsibility Scope</span>
                        <span className="info-value">{user.responsibilityScope}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </Card>

          {/* Logout Section */}
          <Card className="profile-logout-card">
            <div className="logout-section">
              <div className="logout-info">
                <h3 className="logout-title">Session Management</h3>
                <p className="logout-description">
                  Sign out from your account. You'll need to log in again to access your dashboard.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
                className="logout-button"
              >
                <LogOut className="btn-icon" />
                Sign Out
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default Profile
