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
    {
      icon: <Sparkles className="feature-icon" />,
      title: 'AI-Based Crop Advisory',
      description: 'Crop aur environment ke hisaab se intelligent suggestions'
    },
    {
      icon: <Cloud className="feature-icon" />,
      title: 'Weather-Aware Recommendations',
      description: 'Climate conditions ke according real-time actions'
    },
    {
      icon: <Droplets className="feature-icon" />,
      title: 'Soil & Fertilizer Guidance',
      description: 'Overuse kam, efficiency zyada - smart resource management'
    },
    {
      icon: <TrendingUp className="feature-icon" />,
      title: 'Data-Driven Insights',
      description: 'Visual, simple aur farmer-friendly dashboard'
    },
    {
      icon: <Leaf className="feature-icon" />,
      title: 'Sustainable Practices',
      description: 'Eco-friendly farming methods ko promote karna'
    },
    {
      icon: <Shield className="feature-icon" />,
      title: 'Risk Alerts',
      description: 'Timely warnings for pest attacks aur weather changes'
    }
  ]

  const benefits = [
    'Crop failure risk ko minimize karein',
    'Productivity aur yield ko maximize karein',
    'Resources ka smart utilization',
    'Real-time aur personalized guidance',
    'Simple language mein actionable advice'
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
            {isAuthenticated ? (
              <>
                <Button variant="outline" onClick={() => navigate('/dashboard')}>
                  {t('dashboard')}
                </Button>
                <Button variant="primary" onClick={() => navigate('/profile')}>
                  {t('profile')}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => navigate('/login')}>
                  {t('login')}
                </Button>
                <Button variant="primary" onClick={() => navigate('/register')}>
                  {t('register')}
                </Button>
              </>
            )}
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
            <h1 className="hero-title">
              Farming Decisions <span className="highlight">Intelligence</span> Pe, 
              <br />Guesswork Pe Nahi
            </h1>
            <p className="hero-description">
              KisanCare AI farmers ko data-driven, real-time aur personalized guidance 
              provide karta hai. Climate change, unpredictable weather, aur market 
              uncertainty se ladne ke liye AI-powered solutions.
            </p>
            <div className="hero-actions">
              {isAuthenticated ? (
                <>
                  <Button 
                    size="lg" 
                    variant="primary"
                    onClick={() => navigate('/dashboard')}
                  >
                    Go to Dashboard
                    <ArrowRight className="btn-icon" />
                  </Button>
                  <Button 
                    size="lg" 
                    variant="secondary"
                    onClick={() => navigate('/profile')}
                  >
                    View Profile
                  </Button>
                </>
              ) : (
                <>
                  <Button 
                    size="lg" 
                    variant="primary"
                    onClick={() => navigate('/register')}
                  >
                    Get Started
                    <ArrowRight className="btn-icon" />
                  </Button>
                  <Button 
                    size="lg" 
                    variant="secondary"
                    onClick={() => navigate('/login')}
                  >
                    Sign In
                  </Button>
                </>
              )}
            </div>
            <div className="hero-stats">
              <div className="stat-item">
                <div className="stat-number">10K+</div>
                <div className="stat-label">Farmers</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">50+</div>
                <div className="stat-label">Crop Types</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">95%</div>
                <div className="stat-label">Success Rate</div>
              </div>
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
            <h2 className="section-title">Key Features</h2>
            <p className="section-description">
              Advanced AI technology ko simple aur accessible format mein
            </p>
          </div>
          <div className="features-grid">
            {features.map((feature, index) => (
              <Card key={index} hover gradient className="feature-card">
                <div className="feature-icon-wrapper">
                  {feature.icon}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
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
              <h2 className="section-title">
                Kyon KisanCare AI?
              </h2>
              <p className="section-description">
                Traditional farming experience-based hoti hai, jo har baar kaam nahi karti. 
                KisanCare AI farming ko intuition se uthakar intelligence pe le jaata hai.
              </p>
              <ul className="benefits-list">
                {benefits.map((benefit, index) => (
                  <li key={index} className="benefit-item">
                    <CheckCircle2 className="benefit-icon" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <Button 
                size="lg" 
                variant="primary"
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                className="benefits-cta"
              >
                {isAuthenticated ? 'Explore Dashboard' : 'Get Started'}
                <ArrowRight className="btn-icon" />
              </Button>
            </div>
            <div className="benefits-visual">
              <Card className="benefits-card">
                <div className="benefits-stats">
                  <div className="benefit-stat">
                    <div className="benefit-stat-number">30%</div>
                    <div className="benefit-stat-label">Yield Increase</div>
                  </div>
                  <div className="benefit-stat">
                    <div className="benefit-stat-number">40%</div>
                    <div className="benefit-stat-label">Cost Reduction</div>
                  </div>
                  <div className="benefit-stat">
                    <div className="benefit-stat-number">25%</div>
                    <div className="benefit-stat-label">Water Savings</div>
                  </div>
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
              <h2 className="cta-title">Ready to Transform Your Farming?</h2>
              <p className="cta-description">
                Join thousands of farmers jo already smart farming practices use kar rahe hain
              </p>
              <Button 
                size="lg" 
                variant="primary"
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Get Started Now'}
                <ArrowRight className="btn-icon" />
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
            <p className="footer-text">
              Empowering farmers with AI-driven solutions for sustainable agriculture
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Homepage
