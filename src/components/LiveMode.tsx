import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MessageSquare, Zap, Video, Volume2, Mic, Monitor, MapPin, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

interface LiveModeProps {
  isLiveActive: boolean;
  isSpeaking: boolean;
  liveTranscript: string;
  liveError: string | null;
  isLiveVideoActive: boolean;
  isLiveScreenActive: boolean;
  liveVideoRef: React.RefObject<HTMLVideoElement | null>;
  onToggleVideo: () => void;
  onToggleScreen: () => void;
  onMinimize: () => void;
  onClose: () => void;
  assistantName: string;
}

export const LiveMode = ({
  isLiveActive,
  isSpeaking,
  liveTranscript,
  liveError,
  isLiveVideoActive,
  isLiveScreenActive,
  liveVideoRef,
  onToggleVideo,
  onToggleScreen,
  onMinimize,
  onClose,
  assistantName
}: LiveModeProps) => {
  const { t, language } = useApp();

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1500] bg-[#f4f7f1] flex flex-col items-center justify-center p-6 pt-12 overflow-hidden"
    >
      {/* Background Decoration */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <img 
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2000&auto=format&fit=crop" 
          alt="Field Background" 
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="absolute top-8 right-6 flex items-center gap-2 z-50">
        <button 
          onClick={onMinimize}
          className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg text-gray-500 hover:text-[#2d3a1d] transition-all"
          title={t('minimizeToChat')}
        >
          <MessageSquare size={24} />
        </button>
        <button 
          onClick={onClose}
          className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg text-gray-500 hover:text-red-500 transition-all"
        >
          <X size={24} />
        </button>
      </div>

      <div className="absolute top-8 left-6 flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-full shadow-lg z-50">
        <Zap size={16} className="animate-pulse" />
        <span className="text-xs font-bold uppercase tracking-wider">Live 3.1 Flash</span>
      </div>

      <div className="relative z-10 flex flex-col items-center w-full max-w-2xl">
        {/* Avatar Section */}
        <div className="relative mb-8 flex flex-col items-center">
          <motion.div 
            animate={isSpeaking ? { 
              scale: [1, 1.02, 1],
              boxShadow: [
                "0 20px 25px -5px rgb(0 0 0 / 0.1)",
                "0 0 0 10px rgba(134, 239, 172, 0.4)",
                "0 20px 25px -5px rgb(0 0 0 / 0.1)"
              ]
            } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-48 h-48 sm:w-64 sm:h-64 rounded-full border-8 border-white shadow-2xl overflow-hidden relative bg-[#86efac]"
          >
            {(isLiveVideoActive || isLiveScreenActive) ? (
              <video 
                ref={liveVideoRef}
                autoPlay
                playsInline
                muted
                className={cn(
                  "w-full h-full object-cover",
                  isLiveVideoActive && "scale-x-[-1]"
                )}
              />
            ) : (
              <img 
                src="https://img.freepik.com/free-vector/farmer-using-technology-digital-agriculture_53876-113813.jpg?semt=ais_incoming&w=740&q=80" 
                alt={`${t('host')} ${assistantName}`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
            {isSpeaking && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-full h-full border-4 border-white/50 rounded-full animate-ping" />
              </div>
            )}
          </motion.div>
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mt-4 bg-[#2d3a1d] text-white px-6 py-2 rounded-full font-bold shadow-xl border-2 border-white/20 whitespace-nowrap text-sm sm:text-base"
          >
            {t('assistantLabel')} {assistantName}
          </motion.div>
        </div>

        {/* Speech Bubble */}
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full bg-white/90 backdrop-blur-md p-6 sm:p-8 rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-white/50 mb-8 sm:mb-12 relative"
        >
          {/* Bubble Tail */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white/90 rotate-45 border-l border-t border-white/50" />
          
          <div className="max-h-48 overflow-y-auto no-scrollbar">
            <p className="text-xl sm:text-2xl text-center font-medium leading-relaxed text-[#2d3a1d] italic">
              {liveError ? (
                <span className="text-red-500">{liveError}</span>
              ) : isLiveActive ? (
                isSpeaking ? `${assistantName} ${t('isSpeaking')}` : `${assistantName} ${t('mileListening')}`
              ) : (
                `${t('connectingTo')} ${assistantName}...`
              )}
            </p>
            {liveTranscript && (
              <p className="mt-4 text-sm text-center text-gray-500 line-clamp-2">
                {liveTranscript}
              </p>
            )}
          </div>
        </motion.div>

        {/* Controls */}
        <div className="flex flex-col items-center gap-8 w-full">
          <div className="flex items-center gap-6 sm:gap-12">
            <button 
              onClick={onToggleVideo}
              className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all",
                isLiveVideoActive ? "bg-green-500 text-white" : "bg-white text-gray-400 hover:text-[#2d3a1d]"
              )}
              title={t('cameraTitle')}
            >
              <Video size={24} />
            </button>

            <div className={cn(
              "w-24 h-24 rounded-full flex items-center justify-center shadow-2xl transition-all relative group bg-[#2d3a1d] text-white",
              !isLiveActive && "opacity-50 grayscale"
            )}>
              {isSpeaking ? (
                <Volume2 size={40} className="animate-bounce" />
              ) : (
                <Mic size={40} className={cn(isLiveActive && "animate-pulse text-green-400")} />
              )}
              
              {isLiveActive && !isSpeaking && (
                <div className="absolute -inset-4 border-4 border-green-500 rounded-full animate-ping opacity-30" />
              )}
            </div>

            <button 
              onClick={onToggleScreen}
              className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all",
                isLiveScreenActive ? "bg-green-500 text-white" : "bg-white text-gray-400 hover:text-[#2d3a1d]"
              )}
              title={t('shareScreen')}
            >
              <Monitor size={24} />
            </button>
          </div>

          <div className="flex items-center gap-4 text-sm font-medium text-[#2d3a1d]/60">
            <div className="flex items-center gap-1.5">
              <MapPin size={14} />
              <span className="text-gray-400">{t('location')}</span>
            </div>
            <div className="w-1 h-1 bg-gray-300 rounded-full" />
            <div className="flex items-center gap-1.5">
              <Calendar size={14} />
              <span>{new Date().toLocaleDateString(language === 'sr' ? 'sr-RS' : 'en-US')}</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const LiveBubble = ({
  isSpeaking,
  liveTranscript,
  isLiveVideoActive,
  isLiveScreenActive,
  liveVideoRef,
  assistantName,
  onClick
}: {
  isSpeaking: boolean;
  liveTranscript: string;
  isLiveVideoActive: boolean;
  isLiveScreenActive: boolean;
  liveVideoRef: React.RefObject<HTMLVideoElement | null>;
  assistantName: string;
  onClick: () => void;
}) => {
  const { t } = useApp();
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      className="fixed bottom-24 right-6 z-[2000] cursor-pointer"
      onClick={onClick}
      title={t('return_to_live')}
    >
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-white shadow-xl overflow-hidden bg-[#86efac]">
          {(isLiveVideoActive || isLiveScreenActive) ? (
            <video 
              ref={liveVideoRef}
              autoPlay
              playsInline
              muted
              className={cn(
                "w-full h-full object-cover",
                isLiveVideoActive && "scale-x-[-1]"
              )}
            />
          ) : (
            <img 
              src="https://img.freepik.com/free-vector/farmer-using-technology-digital-agriculture_53876-113813.jpg?semt=ais_incoming&w=740&q=80" 
              alt={`${t('host')} ${assistantName}`}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
        {isSpeaking && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-full h-full border-2 border-green-500 rounded-full animate-ping" />
          </div>
        )}
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
          {isSpeaking ? (
            <Volume2 size={8} className="text-white" />
          ) : (
            <Mic size={8} className="text-white" />
          )}
        </div>

        {liveTranscript && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute right-20 bottom-0 bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-white/50 max-w-[200px] pointer-events-none"
          >
            <p className="text-xs text-[#2d3a1d] line-clamp-3 italic">
              {liveTranscript}
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};
