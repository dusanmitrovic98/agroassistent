import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, translations } from './i18n';
import { ApiKey, Notification, LocationData, QuickAction } from '../types';

interface AppContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  apiKeys: ApiKey[];
  setApiKeys: React.Dispatch<React.SetStateAction<ApiKey[]>>;
  currentApiKeyId: string;
  setCurrentApiKeyId: (id: string) => void;
  currentApiKey: string;
  notifications: Notification[];
  addNotification: (message: string, type?: 'error' | 'success' | 'info', duration?: number) => void;
  removeNotification: (id: string) => void;
  location: LocationData | null;
  setLocation: (loc: LocationData | null) => void;
  executingTool: string | null;
  setExecutingTool: (tool: string | null) => void;
  isAgentMode: boolean;
  setIsAgentMode: (active: boolean) => void;
  currentModel: string;
  setCurrentModel: (model: string) => void;
  quickActions: QuickAction[];
  setQuickActions: React.Dispatch<React.SetStateAction<QuickAction[]>>;
  personality: string;
  setPersonality: (p: string) => void;
  assistantName: string;
  setAssistantName: (name: string) => void;
  voiceName: string;
  setVoiceName: (name: string) => void;
  enabledTools: Record<string, boolean>;
  setEnabledTools: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('mile_language');
    return (saved as Language) || 'en';
  });

  useEffect(() => {
    localStorage.setItem('mile_language', language);
  }, [language]);

  const t = (key: string) => translations[language][key as keyof typeof translations['en']] || key;

  const [apiKeys, setApiKeys] = useState<ApiKey[]>(() => {
    const saved = localStorage.getItem('mile_api_keys');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse API keys", e);
      }
    }
    return [{ id: 'default', name: 'Default Gemini Key', value: process.env.GEMINI_API_KEY || '' }];
  });

  const [currentApiKeyId, setCurrentApiKeyId] = useState(() => {
    return localStorage.getItem('mile_current_api_key_id') || 'default';
  });

  useEffect(() => {
    localStorage.setItem('mile_api_keys', JSON.stringify(apiKeys));
  }, [apiKeys]);

  useEffect(() => {
    localStorage.setItem('mile_current_api_key_id', currentApiKeyId);
  }, [currentApiKeyId]);

  const currentApiKey = apiKeys.find(k => k.id === currentApiKeyId)?.value || '';

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [executingTool, setExecutingTool] = useState<string | null>(null);
  const [isAgentMode, setIsAgentMode] = useState(() => {
    const saved = localStorage.getItem('agro_agent_mode');
    return saved ? JSON.parse(saved) : true;
  });

  const [personality, setPersonality] = useState(() => {
    return localStorage.getItem('mile_personality') || 'Vrhunski poljoprivredni agent za Srbiju. Tvoj ton je prijateljski, kao iskusan stariji poljoprivrednik.';
  });

  const [assistantName, setAssistantName] = useState(() => {
    return localStorage.getItem('mile_assistant_name') || 'Mile';
  });

  const [voiceName, setVoiceName] = useState(() => {
    return localStorage.getItem('mile_voice_name') || 'Zephyr';
  });

  const [currentModel, setCurrentModel] = useState(() => {
    return localStorage.getItem('mile_current_model') || 'gemini-3.1-flash-lite-preview';
  });

  const [enabledTools, setEnabledTools] = useState<Record<string, boolean>>(() => {
    const saved = localStorage.getItem('mile_enabled_tools');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse enabled tools", e);
      }
    }
    return {}; // Default all to true or handle in getter
  });

  useEffect(() => {
    localStorage.setItem('mile_enabled_tools', JSON.stringify(enabledTools));
  }, [enabledTools]);

  const [quickActions, setQuickActions] = useState<QuickAction[]>(() => {
    const saved = localStorage.getItem('mile_quick_actions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse quick actions", e);
      }
    }
    return [
      { id: '1', title: 'Vreme danas', query: 'Kakvo je vreme danas na mojim njivama?', icon: 'Cloud' },
      { id: '2', title: 'Cene goriva', query: 'Koje su trenutne cene goriva u Srbiji?', icon: 'Fuel' },
      { id: '3', title: 'Savet za setvu', query: 'Šta mi savetuješ za setvu kukuruza s obzirom na prognozu?', icon: 'Sprout' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('mile_current_model', currentModel);
  }, [currentModel]);

  useEffect(() => {
    localStorage.setItem('mile_quick_actions', JSON.stringify(quickActions));
  }, [quickActions]);

  useEffect(() => {
    localStorage.setItem('agro_agent_mode', JSON.stringify(isAgentMode));
  }, [isAgentMode]);

  useEffect(() => {
    localStorage.setItem('mile_personality', personality);
  }, [personality]);

  useEffect(() => {
    localStorage.setItem('mile_assistant_name', assistantName);
  }, [assistantName]);

  useEffect(() => {
    localStorage.setItem('mile_voice_name', voiceName);
  }, [voiceName]);

  const addNotification = (message: string, type: 'error' | 'success' | 'info' = 'info', duration = 5000) => {
    const id = crypto.randomUUID();
    setNotifications(prev => [...prev, { id, message, type, duration }]);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <AppContext.Provider value={{
      language, setLanguage, t,
      apiKeys, setApiKeys,
      currentApiKeyId, setCurrentApiKeyId, currentApiKey,
      notifications, addNotification, removeNotification,
      location, setLocation,
      executingTool, setExecutingTool,
      isAgentMode, setIsAgentMode,
      currentModel, setCurrentModel,
      quickActions, setQuickActions,
      personality, setPersonality,
      assistantName, setAssistantName,
      voiceName, setVoiceName,
      enabledTools, setEnabledTools
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
