import React from 'react';
import { Menu, Sprout, MessageSquare, MapPin, Headphones, Zap, Plus, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ViewType } from '../types';
import { cn } from '../lib/utils';

interface HeaderProps {
  activeView: ViewType;
  isLiveMode: boolean;
  isLiveMinimized: boolean;
  assistantName: string;
  isAgentMode: boolean;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onSetView: (view: ViewType) => void;
  onToggleLiveMode: (active: boolean) => void;
  onToggleAgentMode: () => void;
  onCreateNewChat: () => void;
}

export const Header = ({
  activeView,
  isLiveMode,
  isLiveMinimized,
  assistantName,
  isAgentMode,
  onOpenHistory,
  onOpenSettings,
  onSetView,
  onToggleLiveMode,
  onToggleAgentMode,
  onCreateNewChat
}: HeaderProps) => {
  const { t, language, setLanguage } = useApp();

  return (
    <header className="px-1.5 py-1 sm:px-4 sm:py-2 border-b border-gray-100 flex items-center justify-between bg-white z-60">
      <div className="flex items-center gap-1 sm:gap-3 min-w-0 flex-1">
        <button 
          onClick={onOpenHistory}
          className="p-1 sm:p-2 hover:bg-gray-100 rounded-full transition-colors shrink-0"
          title={t('historyTitle')}
        >
          <Menu size={18} className="sm:w-6 sm:h-6" />
        </button>
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full bg-[#86efac] flex items-center justify-center text-[#2d3a1d] border-2 border-[#2d3a1d]/10 shrink-0">
            <Sprout size={16} className="sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 hidden md:block">
            <h1 className="font-bold text-sm sm:text-lg leading-tight truncate">{assistantName}</h1>
            <p className="text-[10px] sm:text-xs text-green-600 flex items-center gap-1 truncate">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-green-500 rounded-full animate-pulse shrink-0" />
              {t('location')}
            </p>
          </div>
        </div>
      </div>

      {/* View Switcher Toggle - 3-way: Chat | Mapa | Mile */}
      <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200 shadow-inner shrink-0 mx-1 sm:mx-2 justify-center">
        <button 
          id="tour-chat-tab"
          onClick={() => {
            onSetView('chat');
            if (isLiveMode) onToggleLiveMode(true);
          }}
          className={cn(
            "px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold transition-all flex items-center gap-1",
            activeView === 'chat' && (!isLiveMode || isLiveMinimized)
              ? "bg-white text-[#2d3a1d] shadow-sm" 
              : "text-gray-400 hover:text-gray-600"
          )}
        >
          <MessageSquare size={10} className="sm:w-3 sm:h-3" />
          <span className="hidden xs:inline sm:inline">{t('chatTab')}</span>
        </button>
        <button 
          id="tour-map-tab"
          onClick={() => {
            onSetView('map');
            if (isLiveMode) onToggleLiveMode(true);
          }}
          className={cn(
            "px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold transition-all flex items-center gap-1",
            activeView === 'map' && (!isLiveMode || isLiveMinimized)
              ? "bg-white text-[#2d3a1d] shadow-sm" 
              : "text-gray-400 hover:text-gray-600"
          )}
        >
          <MapPin size={10} className="sm:w-3 sm:h-3" />
          <span className="hidden xs:inline sm:inline">{t('mapTab')}</span>
        </button>
        <button 
          id="tour-live-tab"
          onClick={() => {
            onToggleLiveMode(false);
          }}
          className={cn(
            "px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold transition-all flex items-center gap-1",
            isLiveMode && !isLiveMinimized
              ? "bg-[#2d3a1d] text-white shadow-sm" 
              : "text-gray-400 hover:text-gray-600"
          )}
        >
          <Headphones size={10} className="sm:w-3 sm:h-3" />
          <span className="hidden xs:inline sm:inline">{t('liveView')}</span>
        </button>
      </div>

      <div className="flex items-center gap-1 sm:gap-3 shrink-0 flex-1 justify-end">
        <div className="flex items-center bg-gray-100 rounded-full p-0.5">
          <button 
            onClick={() => setLanguage(language === 'sr' ? 'en' : 'sr')}
            className="px-1 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold transition-all bg-white text-[#2d3a1d] shadow-sm"
          >
            {language === 'sr' ? 'SR' : 'EN'}
          </button>
          <div className="w-px h-2.5 bg-gray-300 mx-0.5 hidden sm:block" />
          <button 
            id="tour-agent-toggle"
            onClick={onToggleAgentMode}
            className={cn(
              "px-1 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold transition-all flex items-center gap-0.5 sm:gap-1",
              isAgentMode ? "bg-[#2d3a1d] text-white shadow-sm" : "bg-white text-[#2d3a1d] shadow-sm"
            )}
          >
            <Zap size={9} className={isAgentMode ? "text-white" : "text-gray-400"} />
            <span className="xs:inline">{isAgentMode ? t('agent') : t('normal')}</span>
          </button>
        </div>
        <button 
          onClick={onCreateNewChat}
          className="p-1 sm:p-2 hover:bg-gray-100 rounded-full transition-colors text-green-600 shrink-0"
          title={t('newChat')}
        >
          <Plus size={18} className="sm:w-6 sm:h-6" />
        </button>
        <button 
          id="tour-settings"
          onClick={onOpenSettings}
          className="p-1 sm:p-2 hover:bg-gray-100 rounded-full transition-colors shrink-0"
          title={t('settings')}
        >
          <Settings size={18} className="sm:w-6 sm:h-6 text-gray-600" />
        </button>
      </div>
    </header>
  );
};
