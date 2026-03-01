import React from 'react';
import { AlertTriangle, CheckCircle, Info, Clock, MapPin, Thermometer } from 'lucide-react';
import './AIResponse.css';

const AIResponse = ({ response, onDashboardUpdate }) => {
  if (!response) return null;

  const getResponseIcon = (type) => {
    switch (type) {
      case 'crop_diagnosis':
        return <AlertTriangle className="response-icon diagnosis" />;
      case 'weather_advice':
        return <Thermometer className="response-icon weather" />;
      case 'treatment_success':
        return <CheckCircle className="response-icon success" />;
      default:
        return <Info className="response-icon info" />;
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.6) return 'medium';
    return 'low';
  };

  React.useEffect(() => {
    if (response.dashboardUpdates && onDashboardUpdate) {
      onDashboardUpdate(response.dashboardUpdates);
    }
  }, [response, onDashboardUpdate]);

  return (
    <div className="ai-response">
      <div className="response-header">
        {getResponseIcon(response.type)}
        <div className="response-meta">
          <h3>AI കൃഷി ഉപദേശകൻ</h3>
          <div className="confidence-indicator">
            <span className={`confidence-badge ${getConfidenceColor(response.confidence)}`}>
              വിശ്വാസ്യത: {Math.round(response.confidence * 100)}%
            </span>
            <span className="timestamp">
              <Clock size={14} />
              {new Date().toLocaleTimeString('ml-IN')}
            </span>
          </div>
        </div>
      </div>

      {response.type === 'crop_diagnosis' && (
        <CropDiagnosisResponse response={response} />
      )}

      {response.type === 'weather_advice' && (
        <WeatherAdviceResponse response={response} />
      )}

      {response.type === 'disease_advice' && (
        <DiseaseAdviceResponse response={response} />
      )}

      {response.type === 'general' && (
        <GeneralResponse response={response} />
      )}

      {response.escalationNeeded && (
        <EscalationNotice response={response} />
      )}
    </div>
  );
};

const CropDiagnosisResponse = ({ response }) => (
  <div className="diagnosis-response">
    <div className="diagnosis-header">
      <h4>🔬 വിള ഡോക്ടർ റിപ്പോർട്ട്</h4>
      <span className={`severity-badge ${response.severity}`}>
        {response.severity === 'severe' ? 'ഗുരുതരം' : 
         response.severity === 'moderate' ? 'മധ്യമം' : 'നേരിയത്'}
      </span>
    </div>

    <div className="diagnosis-content">
      <div className="diagnosis-section">
        <h5>🦠 കണ്ടെത്തിയ പ്രശ്നം</h5>
        <p className="disease-name">{response.malayalam?.disease || response.disease}</p>
      </div>

      <div className="diagnosis-section">
        <h5>🔍 കാരണം</h5>
        <p>{response.malayalam?.cause || response.cause}</p>
      </div>

      <div className="diagnosis-section">
        <h5>💊 ചികിത്സ</h5>
        <div className="treatment-plan">
          <p><strong>ഉടനടി നടപടി:</strong> {response.treatment?.immediate}</p>
          <p><strong>ആവർത്തനം:</strong> {response.treatment?.followUp}</p>
          <p><strong>അളവ്:</strong> {response.treatment?.quantity}</p>
          <p><strong>ചെലവ്:</strong> {response.treatment?.cost}</p>
        </div>
      </div>

      <div className="diagnosis-section">
        <h5>🛡️ പ്രതിരോധം</h5>
        <ul>
          {response.prevention?.map((tip, index) => (
            <li key={index}>{tip}</li>
          ))}
        </ul>
      </div>

      {response.followUp && (
        <div className="follow-up-section">
          <h5>📅 ഫോളോ അപ്പ്</h5>
          <p>{response.followUp}</p>
        </div>
      )}
    </div>
  </div>
);

const WeatherAdviceResponse = ({ response }) => (
  <div className="weather-response">
    <div className="weather-header">
      <h4>🌤️ കാലാവസ്ഥാ ഉപദേശം</h4>
    </div>

    <div className="weather-content">
      <div className="weather-advice">
        {response.response.malayalam.split('\n').map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>

      {response.response.actionItems && (
        <div className="action-items">
          <h5>📋 ചെയ്യേണ്ട കാര്യങ്ങൾ</h5>
          <ul>
            {response.response.actionItems.map((action, index) => (
              <li key={index}>{action}</li>
            ))}
          </ul>
        </div>
      )}

      <div className={`urgency-indicator ${response.response.urgency}`}>
        <strong>അടിയന്തിരത:</strong> 
        {response.response.urgency === 'high' ? ' ഉയർന്നത്' :
         response.response.urgency === 'medium' ? ' മധ്യമം' : ' കുറവ്'}
      </div>
    </div>
  </div>
);

const DiseaseAdviceResponse = ({ response }) => (
  <div className="disease-advice-response">
    <div className="advice-content">
      {response.response.malayalam.split('\n\n').map((section, index) => (
        <div key={index} className="advice-section">
          {section.split('\n').map((line, lineIndex) => (
            <p key={lineIndex}>{line}</p>
          ))}
        </div>
      ))}

      {response.response.actionItems && (
        <div className="action-summary">
          <h5>📝 സംഗ്രഹം</h5>
          <ul>
            {response.response.actionItems.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {response.response.estimatedCost && (
        <div className="cost-estimate">
          <strong>ചെലവ് കണക്ക്:</strong> {response.response.estimatedCost}
        </div>
      )}
    </div>
  </div>
);

const GeneralResponse = ({ response }) => (
  <div className="general-response">
    <p>{response.response.malayalam}</p>
    {response.response.english && (
      <p className="english-translation">{response.response.english}</p>
    )}
  </div>
);

const EscalationNotice = ({ response }) => (
  <div className="escalation-notice">
    <div className="escalation-header">
      <AlertTriangle className="escalation-icon" />
      <h5>വിദഗ്ധ സഹായം ആവശ്യം</h5>
    </div>
    <p>
      ഈ പ്രശ്നത്തിന് കൂടുതൽ വിദഗ്ധ സഹായം ആവശ്യമാണ്. 
      ഞങ്ങളുടെ കൃഷി ഓഫീസറുമായി ബന്ധപ്പെടുന്നതിന് താഴെയുള്ള ബട്ടൺ ക്ലിക്ക് ചെയ്യുക.
    </p>
    <button className="escalation-btn">
      കൃഷി ഓഫീസറുമായി ബന്ധപ്പെടുക
    </button>
  </div>
);

export default AIResponse;