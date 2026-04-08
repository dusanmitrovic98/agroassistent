import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MessageSquare, Plus, Edit2, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { ChatSession } from '../types';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  chatSessions: ChatSession[];
  currentChatId: string | null;
  onLoadChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
}

export const HistorySidebar = ({
  isOpen,
  onClose,
  chatSessions,
  currentChatId,
  onLoadChat,
  onNewChat,
  onDeleteChat,
  onRenameChat
}: HistorySidebarProps) => {
  const { t, language } = useApp();
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatTitle, setEditingChatTitle] = useState("");

  const handleRename = (id: string) => {
    if (editingChatTitle.trim()) {
      onRenameChat(id, editingChatTitle);
    }
    setEditingChatId(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[1999]"
          />
          <motion.div 
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: 'tween', ease: 'easeOut', duration: 0.25 }}
            className="fixed inset-y-0 left-0 z-[2000] w-72 bg-[#2d3a1d] text-white shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-[#3d4d2a] flex items-center justify-between">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <MessageSquare size={20} /> {t('history')}
              </h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-[#3d4d2a] rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <button 
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 p-3 bg-green-600 hover:bg-green-500 rounded-lg font-bold transition-all shadow-lg"
              >
                <Plus size={18} /> {t('newChat')}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
              {chatSessions.map(chat => (
                <div 
                  key={chat.id}
                  onClick={() => {
                    onLoadChat(chat.id);
                    onClose();
                  }}
                  className={cn(
                    "group relative p-3 rounded-lg cursor-pointer transition-all border border-transparent",
                    currentChatId === chat.id ? "bg-[#3d4d2a] border-green-500/30" : "hover:bg-[#3d4d2a]/50"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <MessageSquare size={16} className="mt-1 text-gray-400" />
                    <div className="flex-1 min-w-0">
                      {editingChatId === chat.id ? (
                        <input
                          type="text"
                          value={editingChatTitle}
                          onChange={(e) => setEditingChatTitle(e.target.value)}
                          onBlur={() => handleRename(chat.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename(chat.id);
                            if (e.key === 'Escape') setEditingChatId(null);
                          }}
                          className="w-full bg-[#3d4d2a] text-sm font-medium p-1 rounded border border-green-500/30 focus:outline-none"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <p className="text-sm font-medium truncate">{chat.title}</p>
                      )}
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(chat.timestamp).toLocaleDateString(language === 'sr' ? 'sr-RS' : 'en-US')}
                      </p>
                    </div>
                  </div>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center opacity-0 group-hover:opacity-100 transition-all">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingChatId(chat.id);
                        setEditingChatTitle(chat.title);
                      }}
                      className="p-1.5 hover:bg-green-500/20 hover:text-green-400 rounded transition-all"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(chat.id);
                      }}
                      className="p-1.5 hover:bg-red-500/20 hover:text-red-400 rounded transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-6 border-t border-[#3d4d2a] text-[10px] text-gray-400 text-center">
              {t('localSavedChats')}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
