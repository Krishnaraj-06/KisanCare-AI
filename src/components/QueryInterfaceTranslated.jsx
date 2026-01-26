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
      recognition.current.lang = language === 'ml' ? 'ml-IN' : 'en-IN';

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
  }, [language]);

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
      language: language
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
          {t('textMode')}
        </button>
        <button 
          className={`mode-btn ${queryMode === 'voice' ? 'active' : ''}`}
          onClick={() => setQueryMode('voice')}
        >
          {t('voiceMode')}
        </button>
        <button 
          className={`mode-btn ${queryMode === 'image' ? 'active' : ''}`}
          onClick={() => setQueryMode('image')}
        >
          {t('imageMode')}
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
                <p>{t('imageSelected')}: {selectedImage.name}</p>
              </div>
            ) : (
              <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
                <Camera size={48} />
                <p>{t('uploadImage')}</p>
                <span>{t('clickOrDrag')}</span>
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
                ? t('imageQueryPlaceholder')
                : t('queryPlaceholder')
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
                {isListening ? t('stopVoice') : t('voiceButton')}
              </button>
            )}

            <button
              className="submit-btn"
              onClick={handleSubmit}
              disabled={isProcessing || (!query.trim() && !selectedImage)}
            >
              <Send size={20} />
              {isProcessing ? t('processing') : t('sendButton')}
            </button>
          </div>
        </div>
      </div>

      {isProcessing && (
        <div className="processing-indicator">
          <div className="spinner"></div>
          <p>{t('aiAnalyzing')}</p>
        </div>
      )}
    </div>
  );
};

export default QueryInterface;