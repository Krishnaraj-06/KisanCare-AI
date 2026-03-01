import React, { useState, useRef } from 'react';
import { Mic, MicOff, Send, Camera, Upload, MessageCircle } from 'lucide-react';
import { useTranslation } from '../context/TranslationContext';
import './QueryInterface.css';

const QueryInterface = ({ onQuery, isProcessing }) => {
  const { t, language } = useTranslation();
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [queryMode, setQueryMode] = useState('text'); // text, voice, image
  const fileInputRef = useRef(null);
  const recognition = useRef(null);

  // Initialize speech recognition
  React.useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      recognition.current = new window.webkitSpeechRecognition();
      recognition.current.continuous = false;
      recognition.current.interimResults = false;
      recognition.current.lang = 'ml-IN'; // Malayalam

      recognition.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        setIsListening(false);
      };

      recognition.current.onerror = () => {
        setIsListening(false);
      };

      recognition.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const startListening = () => {
    if (recognition.current) {
      setIsListening(true);
      recognition.current.start();
    }
  };

  const stopListening = () => {
    if (recognition.current) {
      recognition.current.stop();
      setIsListening(false);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      setQueryMode('image');
    }
  };

  const handleSubmit = async () => {
    if (!query.trim() && !selectedImage) return;

    const queryData = {
      type: queryMode,
      text: query,
      image: selectedImage,
      timestamp: new Date().toISOString(),
      language: 'ml' // Malayalam
    };

    await onQuery(queryData);
    
    // Reset form
    setQuery('');
    setSelectedImage(null);
    setQueryMode('text');
  };

  return (
    <div className="query-interface">
      <div className="query-header">
        <MessageCircle className="query-icon" />
        <h3>{t('queryTitle')}</h3>
      </div>

      <div className="query-modes">
        <button 
          className={`mode-btn ${queryMode === 'text' ? 'active' : ''}`}
          onClick={() => setQueryMode('text')}
        >
          ടെക്സ്റ്റ്
        </button>
        <button 
          className={`mode-btn ${queryMode === 'voice' ? 'active' : ''}`}
          onClick={() => setQueryMode('voice')}
        >
          ശബ്ദം
        </button>
        <button 
          className={`mode-btn ${queryMode === 'image' ? 'active' : ''}`}
          onClick={() => setQueryMode('image')}
        >
          ചിത്രം
        </button>
      </div>

      <div className="query-input-area">
        {queryMode === 'image' && (
          <div className="image-upload-section">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              style={{ display: 'none' }}
            />
            
            {selectedImage ? (
              <div className="selected-image">
                <img 
                  src={URL.createObjectURL(selectedImage)} 
                  alt="Selected crop" 
                  className="preview-image"
                />
                <p>ചിത്രം തിരഞ്ഞെടുത്തു: {selectedImage.name}</p>
              </div>
            ) : (
              <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
                <Camera size={48} />
                <p>വിള അല്ലെങ്കിൽ ഇലയുടെ ചിത്രം അപ്‌ലോഡ് ചെയ്യുക</p>
                <span>ക്ലിക്ക് ചെയ്യുക അല്ലെങ്കിൽ ഇവിടെ വലിച്ചിടുക</span>
              </div>
            )}
          </div>
        )}

        <div className="text-input-section">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              queryMode === 'image' 
                ? "ചിത്രത്തെക്കുറിച്ച് എന്തെങ്കിലും ചോദ്യമുണ്ടോ? (ഓപ്ഷണൽ)"
                : "നിങ്ങളുടെ കൃഷി സംബന്ധിയായ ചോദ്യം ഇവിടെ ടൈപ്പ് ചെയ്യുക..."
            }
            className="query-textarea"
            rows={3}
          />

          <div className="input-controls">
            {queryMode !== 'image' && (
              <button
                className={`voice-btn ${isListening ? 'listening' : ''}`}
                onClick={isListening ? stopListening : startListening}
                disabled={isProcessing}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                {isListening ? 'നിർത്തുക' : 'ശബ്ദം'}
              </button>
            )}

            <button
              className="submit-btn"
              onClick={handleSubmit}
              disabled={isProcessing || (!query.trim() && !selectedImage)}
            >
              <Send size={20} />
              {isProcessing ? 'വിശകലനം ചെയ്യുന്നു...' : 'അയയ്ക്കുക'}
            </button>
          </div>
        </div>
      </div>

      {isProcessing && (
        <div className="processing-indicator">
          <div className="spinner"></div>
          <p>AI കൃഷി ഉപദേശകൻ നിങ്ങളുടെ ചോദ്യം വിശകലനം ചെയ്യുന്നു...</p>
        </div>
      )}
    </div>
  );
};

export default QueryInterface;