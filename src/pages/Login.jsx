import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Leaf, Mail, Lock, ArrowRight } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from '../context/TranslationContext'
import LanguageToggle from '../components/LanguageToggle'
import './Auth.css'

const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { t } = useTranslation()
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    const result = login(formData.email, formData.password)

    if (result.success) {
      navigate('/dashboard')
    } else {
      setError(result.error || 'Login failed. Please try again.')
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}><LanguageToggle /></div>
            <h1 className="auth-title">{t('welcomeBack')}</h1>
            <p className="auth-subtitle">{t('signInSubtitle')}</p>

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-group">
                <label className="form-label"><Mail className="form-icon" />{t('emailAddress')}</label>
                <input type="email" className="form-input" placeholder="your.email@example.com"
                  value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label"><Lock className="form-icon" />{t('password')}</label>
                <input type="password" className="form-input" placeholder={t('password')}
                  value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
              </div>
              <Button type="submit" variant="primary" size="lg" className="auth-submit" disabled={isLoading}>
                {isLoading ? t('signingIn') : t('signIn')}<ArrowRight className="btn-icon" />
              </Button>
            </form>

            <div className="auth-footer">
              <p className="auth-footer-text">
                {t('noAccount')}{' '}
                <Link to="/register" className="auth-link">{t('createOne')}</Link>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default Login
