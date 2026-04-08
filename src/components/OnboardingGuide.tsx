import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, HelpCircle, Key, ExternalLink, ChevronRight, CheckCircle2, MessageSquare, MapPin, Headphones, Zap, Settings, Mic } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const OnboardingGuide = () => {
  const { t, currentApiKey } = useApp();
  const [showApiKeyNotice, setShowApiKeyNotice] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('mile_tour_seen');
    if (!hasSeenTour) {
      setShowTour(true);
    }
  }, []);

  useEffect(() => {
    // Show API key notice if no key is set or it's the default empty one
    if (!currentApiKey || currentApiKey === '') {
      setShowApiKeyNotice(true);
    } else {
      setShowApiKeyNotice(false);
    }
  }, [currentApiKey]);

  const handleTourNext = () => {
    if (tourStep < 5) {
      setTourStep(tourStep + 1);
    } else {
      localStorage.setItem('mile_tour_seen', 'true');
      setShowTour(false);
    }
  };

  const handleTourSkip = () => {
    localStorage.setItem('mile_tour_seen', 'true');
    setShowTour(false);
  };

  const tourIcons = [
    <MessageSquare size={40} className="text-green-600" />,
    <MapPin size={40} className="text-green-600" />,
    <Headphones size={40} className="text-green-600" />,
    <Zap size={40} className="text-green-600" />,
    <Settings size={40} className="text-green-600" />,
    <Mic size={40} className="text-green-600" />
  ];

  return (
    <>
      {/* API Key Notice Overlay */}
      <AnimatePresence>
        {showApiKeyNotice && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
            >
              <div className="bg-[#2d3a1d] p-6 text-white flex items-center gap-3">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                  <Key className="text-[#86efac]" size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold leading-tight">{t('apiKeyNoticeTitle')}</h2>
                  <p className="text-xs text-gray-400">{t('howToGetApiKey')}</p>
                </div>
              </div>
              
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600 leading-relaxed">
                  {t('apiKeyNoticeDesc')}
                </p>
                
                <div className="space-y-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('howToGetApiKey')}</p>
                    <a 
                      href="https://ai.google.dev/gemini-api/docs/api-key" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-[10px] text-green-600 font-bold hover:underline flex items-center gap-1"
                    >
                      Official Guide <ExternalLink size={10} />
                    </a>
                  </div>
                  <ul className="space-y-2">
                    <li className="text-xs text-gray-700 flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{t('apiKeyStep1')}</span>
                    </li>
                    <li className="text-xs text-gray-700 flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{t('apiKeyStep2')}</span>
                    </li>
                    <li className="text-xs text-gray-700 flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{t('apiKeyStep3')}</span>
                    </li>
                    <li className="text-xs text-gray-700 flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{t('apiKeyStep4')}</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <a 
                    href="https://aistudio.google.com/app/apikey" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full bg-[#2d3a1d] hover:bg-[#3d4d2a] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <ExternalLink size={18} />
                    {t('createApiKey')}
                  </a>
                  <button 
                    onClick={() => setShowApiKeyNotice(false)}
                    className="w-full py-2 text-sm text-gray-500 font-medium hover:text-gray-700 transition-colors"
                  >
                    {t('gotIt')}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Centered Tour Modal */}
      <AnimatePresence>
        {showTour && (
          <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={handleTourSkip}
            />
            
            <motion.div 
              key={tourStep}
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: -20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 relative z-10 overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-green-50 to-white -z-10" />
              
              <div className="flex items-center justify-between mb-6">
                <span className="text-[10px] font-bold text-green-700 uppercase tracking-widest bg-green-100 px-3 py-1 rounded-full">
                  Step {tourStep + 1} of 6
                </span>
                <button onClick={handleTourSkip} className="text-gray-400 hover:text-gray-600 bg-white rounded-full p-1 transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex flex-col items-center text-center mb-8">
                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  {tourIcons[tourStep]}
                </div>
                <h3 className="text-xl font-bold mb-3 text-[#2d3a1d]">{t('tourTitle')}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {t(`tourStep${tourStep + 1}`)}
                </p>
              </div>

              {tourStep === 4 && (
                <div className="mb-6 p-4 bg-green-50 rounded-2xl border border-green-100">
                  <p className="text-xs text-green-800 font-medium mb-2 flex items-center justify-center gap-1.5">
                    <Key size={14} /> {t('howToGetApiKey')}
                  </p>
                  <a 
                    href="https://aistudio.google.com/app/apikey" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-green-600 font-bold hover:underline flex items-center justify-center gap-1.5"
                  >
                    {t('createApiKey')} <ExternalLink size={12} />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-between mt-4">
                <button 
                  onClick={handleTourSkip}
                  className="text-xs font-bold text-gray-400 hover:text-gray-600 transition-colors px-2 py-2"
                >
                  {t('skip')}
                </button>
                <button 
                  onClick={handleTourNext}
                  className="bg-[#2d3a1d] text-white px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 active:scale-95 transition-all hover:bg-[#3d4d2a] shadow-lg shadow-green-900/20"
                >
                  {tourStep === 5 ? t('finish') : t('next')}
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Progress dots */}
              <div className="flex gap-1.5 justify-center mt-6">
                {[0, 1, 2, 3, 4, 5].map(i => (
                  <div 
                    key={i} 
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === tourStep ? 'bg-green-600 w-6' : 'bg-gray-200 w-1.5'}`}
                  />
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export const TourButton = () => {
  return (
    <button 
      onClick={() => {
        localStorage.removeItem('mile_tour_seen');
        window.location.reload();
      }}
      className="w-7 h-7 bg-white shadow-md rounded-full flex items-center justify-center text-gray-400 hover:text-green-600 hover:scale-110 transition-all border border-gray-100"
      title="Tour Guide"
    >
      <HelpCircle size={16} />
    </button>
  );
};
