import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sprout, Plus, Trash2, Edit2, Copy, GitBranch, RotateCw, Settings, Cloud, Fuel, MessageSquare, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { ApiKey, QuickAction } from '../types';
import { ALL_TOOLS } from '../constants';

interface SettingsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsSidebar = ({
  isOpen,
  onClose
}: SettingsSidebarProps) => {
  const { 
    t, language, setLanguage, 
    apiKeys, setApiKeys, 
    currentApiKeyId, setCurrentApiKeyId,
    addNotification,
    currentModel, setCurrentModel,
    quickActions, setQuickActions,
    personality, setPersonality,
    assistantName, setAssistantName,
    voiceName, setVoiceName,
    enabledTools, setEnabledTools
  } = useApp();

  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState("");
  
  const [newActionTitle, setNewActionTitle] = useState("");
  const [newActionQuery, setNewActionQuery] = useState("");
  const [newActionIcon, setNewActionIcon] = useState<string>("MessageSquare");

  const handleAddAction = () => {
    if (!newActionTitle.trim() || !newActionQuery.trim()) return;
    const newAction: QuickAction = {
      id: crypto.randomUUID(),
      title: newActionTitle,
      query: newActionQuery,
      icon: newActionIcon
    };
    setQuickActions(prev => [...prev, newAction]);
    setNewActionTitle("");
    setNewActionQuery("");
    addNotification(t('actionAdded'), 'success');
  };

  const handleDeleteAction = (id: string) => {
    setQuickActions(prev => prev.filter(a => a.id !== id));
  };

  const handleAddKey = () => {
    if (!newKeyName.trim() || !newKeyValue.trim()) return;
    const newKey: ApiKey = {
      id: crypto.randomUUID(),
      name: newKeyName,
      value: newKeyValue
    };
    setApiKeys(prev => [...prev, newKey]);
    setNewKeyName("");
    setNewKeyValue("");
    addNotification(t('apiKeyAdded'), 'success');
  };

  const handleDeleteKey = (id: string) => {
    if (id === 'default') return;
    setApiKeys(prev => prev.filter(k => k.id !== id));
    if (currentApiKeyId === id) setCurrentApiKeyId('default');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2000] flex">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', ease: 'easeOut', duration: 0.25 }}
            className="relative w-72 bg-[#2d3a1d] text-white p-6 shadow-2xl flex flex-col overflow-y-auto no-scrollbar"
          >
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Sprout className="text-[#86efac]" />
                {t('settings')}
              </h2>
              <button onClick={onClose}>
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-6 flex-1">
              {/* Model Settings */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t('model')}</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">{t('selectModel')}</label>
                    <select 
                      value={currentModel}
                      onChange={(e) => setCurrentModel(e.target.value)}
                      className="w-full bg-[#3d4d2a] border border-white/10 rounded-lg p-2 text-sm focus:outline-none"
                    >
                      <option value="gemini-3.1-pro-preview">{t('proBest')}</option>
                      <option value="gemini-3-flash-preview">{t('flashFast')}</option>
                      <option value="gemini-3.1-flash-lite-preview">{t('flashLite')}</option>
                    </select>
                    <p className="text-[10px] text-gray-500 mt-1">{t('modelDesc')}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">{t('assistantName')}</label>
                    <input 
                      type="text" 
                      value={assistantName}
                      onChange={(e) => setAssistantName(e.target.value)}
                      className="w-full bg-[#3d4d2a] border border-white/10 rounded-lg p-2 text-sm focus:outline-none focus:border-green-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">{t('personality')}</label>
                    <textarea 
                      value={personality}
                      onChange={(e) => setPersonality(e.target.value)}
                      placeholder={t('personalityDesc')}
                      className="w-full bg-[#3d4d2a] border border-white/10 rounded-lg p-2 text-sm focus:outline-none focus:border-green-500 resize-none"
                      rows={3}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">{t('voice')}</label>
                    <select 
                      value={voiceName}
                      onChange={(e) => setVoiceName(e.target.value)}
                      className="w-full bg-[#3d4d2a] border border-white/10 rounded-lg p-2 text-sm focus:outline-none"
                    >
                      <option value="Puck">{t('voice_puck')}</option>
                      <option value="Charon">{t('voice_charon')}</option>
                      <option value="Kore">{t('voice_kore')}</option>
                      <option value="Fenrir">{t('voice_fenrir')}</option>
                      <option value="Zephyr">{t('voice_zephyr')}</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Quick Actions */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t('quickActions')}</h3>
                <div className="space-y-3">
                  {quickActions.map(action => (
                    <div key={action.id} className="p-3 bg-[#3d4d2a] rounded-lg flex items-center justify-between group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 bg-[#2d3a1d] rounded flex items-center justify-center shrink-0">
                          {action.icon === 'Cloud' && <Cloud size={14} className="text-blue-400" />}
                          {action.icon === 'Fuel' && <Fuel size={14} className="text-orange-400" />}
                          {action.icon === 'Sprout' && <Sprout size={14} className="text-green-400" />}
                          {action.icon === 'MessageSquare' && <MessageSquare size={14} className="text-gray-400" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{action.title}</p>
                          <p className="text-[10px] text-gray-400 truncate">{action.query}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteAction(action.id)}
                        className="p-1 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}

                  <div className="p-3 bg-[#3d4d2a] rounded-lg space-y-2 border border-white/5">
                    <input 
                      type="text" 
                      placeholder={t('titlePlaceholder')}
                      value={newActionTitle}
                      onChange={(e) => setNewActionTitle(e.target.value)}
                      className="w-full bg-[#2d3a1d] border border-white/10 rounded p-2 text-xs focus:outline-none"
                    />
                    <textarea 
                      placeholder={t('questionAskedToAI')}
                      value={newActionQuery}
                      onChange={(e) => setNewActionQuery(e.target.value)}
                      className="w-full bg-[#2d3a1d] border border-white/10 rounded p-2 text-xs focus:outline-none resize-none"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      {['Cloud', 'Fuel', 'Sprout', 'MessageSquare'].map(icon => (
                        <button
                          key={icon}
                          onClick={() => setNewActionIcon(icon)}
                          className={cn(
                            "flex-1 p-2 rounded bg-[#2d3a1d] border transition-all flex items-center justify-center",
                            newActionIcon === icon ? "border-green-500 text-green-500" : "border-transparent text-gray-400"
                          )}
                        >
                          {icon === 'Cloud' && <Cloud size={14} />}
                          {icon === 'Fuel' && <Fuel size={14} />}
                          {icon === 'Sprout' && <Sprout size={14} />}
                          {icon === 'MessageSquare' && <MessageSquare size={14} />}
                        </button>
                      ))}
                    </div>
                    <button 
                      onClick={handleAddAction}
                      className="w-full p-2 bg-green-600 hover:bg-green-500 rounded text-xs font-bold transition-all flex items-center justify-center gap-2"
                    >
                      <Plus size={14} />
                      {t('addNewQuestion')}
                    </button>
                  </div>
                </div>
              </section>

              {/* Tools Settings */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t('toolsSettings')}</h3>
                <div className="space-y-2">
                  {ALL_TOOLS.map(tool => (
                    <div key={tool.name} className="flex items-center justify-between p-2 bg-[#3d4d2a] rounded-lg">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{t(`tool_${tool.name}`)}</p>
                      </div>
                      <button 
                        onClick={() => setEnabledTools(prev => ({ ...prev, [tool.name]: enabledTools[tool.name] === false }))}
                        className={cn(
                          "w-8 h-4 rounded-full relative transition-colors",
                          enabledTools[tool.name] !== false ? "bg-green-500" : "bg-gray-600"
                        )}
                      >
                        <div className={cn(
                          "absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all",
                          enabledTools[tool.name] !== false ? "left-4.5" : "left-0.5"
                        )} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* API Keys */}
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t('apiKeys')}</h3>
                <div className="space-y-3">
                  {apiKeys.map(key => (
                    <div 
                      key={key.id}
                      onClick={() => setCurrentApiKeyId(key.id)}
                      className={cn(
                        "p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between group",
                        currentApiKeyId === key.id ? "bg-green-600/20 border-green-500" : "bg-[#3d4d2a] border-transparent hover:border-white/20"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{key.name}</p>
                        <p className="text-[10px] text-gray-400">••••••••{key.value.slice(-4)}</p>
                      </div>
                      {key.id !== 'default' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDeleteKey(key.id); }}
                          className="p-1 text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <div className="p-3 bg-[#3d4d2a] rounded-lg space-y-2">
                    <input 
                      type="text" 
                      placeholder={t('keyName')}
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      className="w-full bg-[#2d3a1d] border border-white/10 rounded p-2 text-xs focus:outline-none"
                    />
                    <input 
                      type="password" 
                      placeholder={t('keyValue')}
                      value={newKeyValue}
                      onChange={(e) => setNewKeyValue(e.target.value)}
                      className="w-full bg-[#2d3a1d] border border-white/10 rounded p-2 text-xs focus:outline-none"
                    />
                    <button 
                      onClick={handleAddKey}
                      className="w-full p-2 bg-green-600 hover:bg-green-500 rounded text-xs font-bold transition-all"
                    >
                      {t('addKey')}
                    </button>
                  </div>
                </div>
              </section>
            </div>
            
            <div className="mt-8 pt-6 border-t border-white/10 text-center">
              <p className="text-[10px] text-gray-500">{assistantName} v2.5 • {t('ai_agro_agent')}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
