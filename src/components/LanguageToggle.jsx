import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from '../context/TranslationContext';
import './LanguageToggle.css';

const LANG_LABELS = {
  ml: { label: 'English', title: 'Switch to English' },
  en: { label: 'मराठी', title: 'Switch to Marathi' },
  mr: { label: 'മലയാളം', title: 'Switch to Malayalam' },
};

const LanguageToggle = () => {
  const { language, toggleLanguage } = useTranslation();
  const { label, title } = LANG_LABELS[language] || LANG_LABELS.en;

  return (
    <button
      className="language-toggle"
      onClick={toggleLanguage}
      title={title}
    >
      <Languages size={16} />
      <span className="language-text">{label}</span>
    </button>
  );
};

export default LanguageToggle;