import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from '../context/TranslationContext';
import './LanguageToggle.css';

const LanguageToggle = () => {
  const { language, toggleLanguage, isEnglish } = useTranslation();
  
  return (
    <button 
      className="language-toggle"
      onClick={toggleLanguage}
      title={isEnglish ? 'Switch to Malayalam' : 'Switch to English'}
    >
      <Languages size={16} />
      <span className="language-text">
        {isEnglish ? 'മലയാളം' : 'English'}
      </span>
    </button>
  );
};

export default LanguageToggle;