import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Upload, Camera, Leaf, AlertCircle, CheckCircle, XCircle, Loader } from 'lucide-react'
import { useTranslation } from '../context/TranslationContext'
import LanguageToggle from '../components/LanguageToggle'
import { API_BASE_URL } from '../config/api'
import './CropHealth.css'

const CropHealth = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [mlResult, setMlResult] = useState(null)

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
      setMlResult(null)
    }
  }

  const analyzeImage = async () => {
    if (!selectedImage) return
    setAnalyzing(true)
    setError(null)
    setMlResult(null)

    const formData = new FormData()
    formData.append('image', selectedImage)
    formData.append('message', 'Analyze this crop image for diseases, pests, and health issues')

    const mlFormData = new FormData()
    mlFormData.append('image', selectedImage)
    mlFormData.append('query', 'What disease does this crop have and how should I treat it?')

    try {
      const [apiRes, mlRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/image`, { method: 'POST', body: formData }),
        fetch(`${API_BASE_URL}/ml/analyze`, { method: 'POST', body: mlFormData })
      ])

      if (apiRes.status === 'fulfilled' && apiRes.value.ok) {
        const data = await apiRes.value.json()
        setResult(parseAnalysis(data.reply))
      } else {
        setError('Failed to analyze image')
      }

      if (mlRes.status === 'fulfilled' && mlRes.value.ok) {
        setMlResult(await mlRes.value.json())
      }
    } catch (err) {
      setError('Network error. Please check your connection.')
    } finally {
      setAnalyzing(false)
    }
  }

  const parseAnalysis = (text) => {
    const extract = (label, nextLabel) => {
      const regex = nextLabel
        ? new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\n${nextLabel}:|$)`, 'i')
        : new RegExp(`${label}:\\s*([\\s\\S]*)`, 'i')
      const match = text.match(regex)
      return match ? match[1].trim() : null
    }
    return {
      raw: text,
      disease: extract('DISEASE', 'SEVERITY') || 'Analysis complete',
      severity: extract('SEVERITY', 'CAUSE') || 'Unknown',
      cause: extract('CAUSE', 'TREATMENT') || 'Unknown',
      treatment: extract('TREATMENT', 'PREVENTION') || 'See raw analysis',
      prevention: extract('PREVENTION', 'COST') || 'See raw analysis',
      cost: extract('COST', null) || 'Not estimated'
    }
  }

  const getSeverityColor = (severity) => {
    const sev = severity.toLowerCase()
    if (sev.includes('severe') || sev.includes('high')) return 'severe'
    if (sev.includes('moderate') || sev.includes('medium')) return 'moderate'
    return 'mild'
  }

  return (
    <div className="crop-health-page">
      <div className="health-header">
        <button onClick={() => navigate('/dashboard')} className="back-btn">
          <ArrowLeft size={20} /> {t('back')}
        </button>
        <LanguageToggle />
        <h1>{t('cropHealthAnalysis')}</h1>
      </div>

      <div className="health-container">
        <div className="upload-section">
          <div className="upload-card">
            <div className="upload-icon"><Leaf size={48} /></div>
            <h2>{t('uploadCropImage')}</h2>
            <p>{t('uploadDescription')}</p>
            <div className="upload-actions">
              <label className="upload-btn">
                <Camera size={20} />
                <span>{t('takePhoto')}</span>
                <input type="file" accept="image/*" capture="environment" onChange={handleImageSelect} hidden />
              </label>
              <label className="upload-btn secondary">
                <Upload size={20} />
                <span>{t('uploadImage2')}</span>
                <input type="file" accept="image/*" onChange={handleImageSelect} hidden />
              </label>
            </div>

            {imagePreview && (
              <div className="image-preview">
                <img src={imagePreview} alt="Crop preview" />
                <button onClick={analyzeImage} disabled={analyzing} className="analyze-btn">
                  {analyzing
                    ? <><Loader size={20} className="spin" />{t('analyzing')}</>
                    : <><CheckCircle size={20} />{t('analyzeImage')}</>}
                </button>
              </div>
            )}

            {error && (
              <div className="error-message"><XCircle size={20} />{error}</div>
            )}
          </div>

          <div className="tips-card">
            <h3>{t('tipsForBestResults')}</h3>
            <ul>
              <li>{t('tip1')}</li>
              <li>{t('tip2')}</li>
              <li>{t('tip3')}</li>
              <li>{t('tip4')}</li>
              <li>{t('tip5')}</li>
            </ul>
          </div>
        </div>

        {result && (
          <div className="results-section">
            <div className="result-card">
              <div className="result-header">
                <AlertCircle size={24} />
                <h2>{t('analysisResults')}</h2>
              </div>
              <div className="diagnosis-card">
                <div className="diagnosis-header">
                  <h3>{t('diagnosis')}</h3>
                  <span className={`severity-badge ${getSeverityColor(result.severity)}`}>{result.severity}</span>
                </div>
                <p className="disease-name">{result.disease}</p>
              </div>
              <div className="info-card"><h4>🔍 {t('cause')}</h4><p>{result.cause}</p></div>
              <div className="info-card treatment"><h4>💊 {t('treatmentLabel')}</h4>
                <div className="treatment-content">
                  {result.treatment.split('\n').map((line, i) => line.trim() && <p key={i}>{line.trim().replace(/^-\s*/, '• ')}</p>)}
                </div>
              </div>
              <div className="info-card prevention"><h4>🛡️ {t('preventionLabel')}</h4>
                <div className="prevention-content">
                  {result.prevention.split('\n').map((line, i) => line.trim() && <p key={i}>{line.trim().replace(/^-\s*/, '• ')}</p>)}
                </div>
              </div>
              <div className="info-card cost"><h4>💰 {t('estimatedCost')}</h4><p>{result.cost}</p></div>
            </div>

            <div className="action-card">
              <h3>{t('recommendedActions')}</h3>
              <div className="action-list">
                <div className="action-item urgent">
                  <span className="action-badge">{t('urgent')}</span>
                  <p>{t('applyTreatment')}</p>
                </div>
                <div className="action-item">
                  <span className="action-badge">{t('important')}</span>
                  <p>{t('isolatePlants')}</p>
                </div>
                <div className="action-item">
                  <span className="action-badge">{t('monitor')}</span>
                  <p>{t('checkDaily')}</p>
                </div>
              </div>
              <button className="consult-btn" onClick={() => navigate('/dashboard')}>
                {t('consultAIExpert')}
              </button>
            </div>
          </div>
        )}

        {mlResult && (
          <div className="results-section" style={{ marginTop: '1rem' }}>
            <div className="result-card">
              <div className="result-header">
                <Leaf size={24} />
                <h2>ML Research Analysis</h2>
              </div>

              {mlResult.ml_result?.quality?.quality_status === 'rejected' && (
                <div className="error-message">
                  <XCircle size={18} />
                  Image Quality Issue: {mlResult.ml_result.quality.rejection_reason}
                </div>
              )}

              {mlResult.ml_result?.uncertain && (
                <div className="error-message" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' }}>
                  <AlertCircle size={18} />
                  The system is uncertain about this diagnosis. Please upload a clearer image.
                </div>
              )}

              {mlResult.ml_result?.ml_available && (
                <>
                  <div className="diagnosis-card">
                    <div className="diagnosis-header">
                      <h3>ML Model Prediction</h3>
                      <span className="severity-badge mild">
                        {(mlResult.ml_result.confidence * 100).toFixed(1)}% confidence
                      </span>
                    </div>
                    <p className="disease-name">{mlResult.ml_result.disease}</p>
                    {mlResult.ml_result.top3_predictions && (
                      <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#6b7280' }}>
                        {mlResult.ml_result.top3_predictions.map((p, i) => (
                          <span key={i} style={{ marginRight: '1rem' }}>
                            {i + 1}. {p.label} ({(p.confidence * 100).toFixed(1)}%)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {mlResult.ml_result.gradcam_b64 && (
                    <div className="info-card">
                      <h4>🔬 Grad-CAM Explanation</h4>
                      <img
                        src={`data:image/png;base64,${mlResult.ml_result.gradcam_b64}`}
                        alt="Grad-CAM"
                        style={{ width: '100%', maxWidth: '300px', borderRadius: '8px', marginTop: '0.5rem' }}
                      />
                    </div>
                  )}
                </>
              )}

              {!mlResult.ml_result?.ml_available && mlResult.ml_result?.message && (
                <div className="info-card">
                  <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{mlResult.ml_result.message}</p>
                </div>
              )}

              {mlResult.retrieved_evidence?.length > 0 && (
                <div className="info-card">
                  <h4>📚 Evidence Sources</h4>
                  {mlResult.retrieved_evidence.map((e, i) => (
                    <p key={i} style={{ fontSize: '0.82rem', color: '#6b7280', margin: '0.2rem 0' }}>
                      [{i + 1}] {e.source} — {e.topic} (relevance: {(e.score * 100).toFixed(0)}%)
                    </p>
                  ))}
                </div>
              )}

              {mlResult.llm_recommendation && (
                <div className="info-card treatment">
                  <h4>🤖 RAG-Grounded Recommendation</h4>
                  <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                    {mlResult.llm_recommendation}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CropHealth
