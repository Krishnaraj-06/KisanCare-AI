import React from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Sparkles, 
  Cloud, 
  Droplets, 
  Leaf, 
  TrendingUp, 
  Shield,
  ArrowRight,
  CheckCircle2
} from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import LanguageToggle from '../components/LanguageToggle'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from '../context/TranslationContext'
import './Homepage.css'

const Homepage = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { t } = useTranslation()

  const features = [
    { icon: <Sparkles className="feature-icon" />, titleKey: 'aiBasedAdvisory' },
    { icon: <Cloud className="feature-icon" />, titleKey: 'weatherAware' },
    { icon: <Droplets className="feature-icon" />, titleKey: 'soilGuidance' },
    { icon: <TrendingUp className="feature-icon" />, titleKey: 'dataInsights' },
    { icon: <Leaf className="feature-icon" />, titleKey: 'easyInterface' },
    { icon: <Shield className="feature-icon" />, titleKey: 'features' },
  ]

  return (
    <div className="homepage">
      {/* Navigation */}
      <nav className="navbar">
        <div className="navbar-container">
          <div className="navbar-brand">
            <Leaf className="brand-icon" />
            <span className="brand-text">KisanCare AI</span>
          </div>
          <div className="navbar-actions">
            <LanguageToggle />
            <Button variant="outline" onClick={() => navigate('/login')}>{t('login')}</Button>
            <Button variant="primary" onClick={() => navigate('/register')}>{t('register')}</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-background">
          <div className="hero-gradient"></div>
          <div className="hero-pattern"></div>
        </div>
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles className="badge-icon" />
              <span>AI-Powered Smart Farming</span>
            </div>
            <h1 className="hero-title">{t('heroTitle')}</h1>
            <p className="hero-description">{t('heroDescription')}</p>
            <div className="hero-actions">
              <Button size="lg" variant="primary" onClick={() => navigate('/register')}>
                {t('heroGetStarted')}<ArrowRight className="btn-icon" />
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/login')}>
                {t('heroSignIn')}
              </Button>
            </div>
            <div className="hero-stats">
              <div className="stat-item"><div className="stat-number">10K+</div><div className="stat-label">{t('farmers')}</div></div>
              <div className="stat-item"><div className="stat-number">50+</div><div className="stat-label">{t('cropTypes')}</div></div>
              <div className="stat-item"><div className="stat-number">95%</div><div className="stat-label">{t('successRate')}</div></div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="visual-card visual-card-1">
              <Cloud className="visual-icon" />
              <div className="visual-text">Weather Alert</div>
            </div>
            <div className="visual-card visual-card-2">
              <Leaf className="visual-icon" />
              <div className="visual-text">Crop Health</div>
            </div>
            <div className="visual-card visual-card-3">
              <TrendingUp className="visual-icon" />
              <div className="visual-text">Growth Insights</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">{t('keyFeatures')}</h2>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <Card key={index} hover gradient className="feature-card">
                <div className="feature-icon-wrapper">{feature.icon}</div>
                <h3 className="feature-title">{t(feature.titleKey)}</h3>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="benefits">
        <div className="container">
          <div className="benefits-content">
            <div className="benefits-text">
              <h2 className="section-title">{t('whyKisanCare')}</h2>
              <Button size="lg" variant="primary" onClick={() => navigate('/register')} className="benefits-cta">
                {t('getStarted')}<ArrowRight className="btn-icon" />
              </Button>
            </div>
            <div className="benefits-visual">
              <Card className="benefits-card">
                <div className="benefits-stats">
                  <div className="benefit-stat"><div className="benefit-stat-number">30%</div><div className="benefit-stat-label">{t('yieldIncrease')}</div></div>
                  <div className="benefit-stat"><div className="benefit-stat-number">40%</div><div className="benefit-stat-label">{t('costReduction')}</div></div>
                  <div className="benefit-stat"><div className="benefit-stat-number">25%</div><div className="benefit-stat-label">{t('waterSavings')}</div></div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <Card gradient className="cta-card">
            <div className="cta-content">
              <h2 className="cta-title">{t('readyToTransform')}</h2>
              <p className="cta-description">{t('joinFarmers')}</p>
              <Button size="lg" variant="primary" onClick={() => navigate('/register')}>
                {t('getStartedNow')}<ArrowRight className="btn-icon" />
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <Leaf className="brand-icon" />
              <span className="brand-text">KisanCare AI</span>
            </div>
            <p className="footer-text">{t('empoweringFarmers')}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Homepage
