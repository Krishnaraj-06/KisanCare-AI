import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Upload, Camera, Leaf, AlertCircle, CheckCircle, XCircle, Loader } from 'lucide-react'
import './CropHealth.css'

const CropHealth = () => {
  const navigate = useNavigate()
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
      setResult(null)
      setError(null)
    }
  }

  const analyzeImage = async () => {
    if (!selectedImage) return

    setAnalyzing(true)
    setError(null)

    const formData = new FormData()
    formData.append('image', selectedImage)
    formData.append('message', 'Analyze this crop image for diseases, pests, and health issues')

    try {
      const response = await fetch('http://localhost:5001/image', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (response.ok) {
        setResult(parseAnalysis(data.reply))
      } else {
        setError(data.error || 'Failed to analyze image')
      }
    } catch (err) {
      setError('Network error. Please check your connection.')
    } finally {
      setAnalyzing(false)
    }
  }

  const parseAnalysis = (text) => {
    return {
      raw: text,
      disease: extractSection(text, 'Disease', 'Severity') || 'Analysis in progress',
      severity: extractSection(text, 'Severity', 'Cause') || 'Unknown',
      cause: extractSection(text, 'Cause', 'Treatment') || 'Unknown',
      treatment: extractSection(text, 'Treatment', 'Prevention') || 'No treatment specified',
      prevention: extractSection(text, 'Prevention', 'Cost') || 'No prevention tips',
      cost: extractSection(text, 'Cost', null) || 'Not estimated'
    }
  }

  const extractSection = (text, start, end) => {
    const startIdx = text.indexOf(start)
    if (startIdx === -1) return null
    
    const contentStart = text.indexOf(':', startIdx) + 1
    const endIdx = end ? text.indexOf(end, contentStart) : text.length
    
    return text.substring(contentStart, endIdx).trim()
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
          <ArrowLeft size={20} /> Back
        </button>
        <h1>Crop Health Analysis</h1>
      </div>

      <div className="health-container">
        <div className="upload-section">
          <div className="upload-card">
            <div className="upload-icon">
              <Leaf size={48} />
            </div>
            <h2>Upload Crop Image</h2>
            <p>Take a clear photo of affected leaves, stems, or fruits for accurate disease detection</p>
            
            <div className="upload-actions">
              <label className="upload-btn">
                <Camera size={20} />
                <span>Take Photo</span>
                <input type="file" accept="image/*" capture="environment" onChange={handleImageSelect} hidden />
              </label>
              <label className="upload-btn secondary">
                <Upload size={20} />
                <span>Upload Image</span>
                <input type="file" accept="image/*" onChange={handleImageSelect} hidden />
              </label>
            </div>

            {imagePreview && (
              <div className="image-preview">
                <img src={imagePreview} alt="Crop preview" />
                <button onClick={analyzeImage} disabled={analyzing} className="analyze-btn">
                  {analyzing ? (
                    <>
                      <Loader size={20} className="spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={20} />
                      Analyze Image
                    </>
                  )}
                </button>
              </div>
            )}

            {error && (
              <div className="error-message">
                <XCircle size={20} />
                {error}
              </div>
            )}
          </div>

          <div className="tips-card">
            <h3>📸 Tips for Best Results</h3>
            <ul>
              <li>Take photos in good natural light</li>
              <li>Focus on affected areas clearly</li>
              <li>Include multiple angles if possible</li>
              <li>Avoid blurry or dark images</li>
              <li>Show symptoms clearly (spots, discoloration, etc.)</li>
            </ul>
          </div>
        </div>

        {result && (
          <div className="results-section">
            <div className="result-card">
              <div className="result-header">
                <AlertCircle size={24} />
                <h2>Analysis Results</h2>
              </div>

              <div className="diagnosis-card">
                <div className="diagnosis-header">
                  <h3>Diagnosis</h3>
                  <span className={`severity-badge ${getSeverityColor(result.severity)}`}>
                    {result.severity}
                  </span>
                </div>
                <p className="disease-name">{result.disease}</p>
              </div>

              <div className="info-card">
                <h4>🔍 Cause</h4>
                <p>{result.cause}</p>
              </div>

              <div className="info-card treatment">
                <h4>💊 Treatment</h4>
                <div className="treatment-content">
                  {result.treatment.split('\n').map((line, i) => (
                    line.trim() && <p key={i}>{line.trim().replace(/^-\s*/, '• ')}</p>
                  ))}
                </div>
              </div>

              <div className="info-card prevention">
                <h4>🛡️ Prevention</h4>
                <div className="prevention-content">
                  {result.prevention.split('\n').map((line, i) => (
                    line.trim() && <p key={i}>{line.trim().replace(/^-\s*/, '• ')}</p>
                  ))}
                </div>
              </div>

              <div className="info-card cost">
                <h4>💰 Estimated Cost</h4>
                <p>{result.cost}</p>
              </div>
            </div>

            <div className="action-card">
              <h3>Recommended Actions</h3>
              <div className="action-list">
                <div className="action-item urgent">
                  <span className="action-badge">Urgent</span>
                  <p>Apply recommended treatment immediately</p>
                </div>
                <div className="action-item">
                  <span className="action-badge">Important</span>
                  <p>Isolate affected plants to prevent spread</p>
                </div>
                <div className="action-item">
                  <span className="action-badge">Monitor</span>
                  <p>Check daily for improvement or worsening</p>
                </div>
              </div>
              <button className="consult-btn" onClick={() => navigate('/dashboard')}>
                Consult AI Expert
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CropHealth
