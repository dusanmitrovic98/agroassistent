import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Copy, Trash2, GitBranch, RotateCw, Edit2, Check, X, Wrench, Brain, ArrowRight } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message } from '../types';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';

interface MessageItemProps {
  message: Message;
  assistantName: string;
  onCopy: (text: string) => void;
  onDelete: (id: string) => void;
  onBranch: (id: string) => void;
  onRegenerate: (id: string) => void;
  onEdit: (id: string, newText: string) => void;
}

export const MessageItem = ({
  message,
  assistantName,
  onCopy,
  onDelete,
  onBranch,
  onRegenerate,
  onEdit
}: MessageItemProps) => {
  const { t, language } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text);

  const handleSave = () => {
    onEdit(message.id, editText);
    setIsEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col gap-2 max-w-[85%] sm:max-w-[75%]",
        message.role === 'user' ? "self-end items-end" : "self-start items-start"
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
          {message.role === 'user' ? t('you') : assistantName}
        </span>
        {message.isAgentic && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-green-600 bg-green-100 px-1.5 py-0.5 rounded">
            Agentic
          </span>
        )}
        <span className="text-[10px] text-gray-300">
          {new Date(message.timestamp).toLocaleTimeString(language === 'sr' ? 'sr-RS' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      <div className={cn(
        "relative group p-4 rounded-2xl shadow-sm border transition-all",
        message.role === 'user' 
          ? "bg-green-600 border-green-500 text-white rounded-tr-none" 
          : "bg-white border-gray-100 text-[#2d3a1d] rounded-tl-none"
      )}>
        {isEditing ? (
          <div className="space-y-2 min-w-[200px]">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full bg-black/10 border-none rounded p-2 text-sm focus:ring-1 focus:ring-white/50 outline-none min-h-[100px]"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsEditing(false)} className="p-1 hover:bg-white/10 rounded"><X size={16} /></button>
              <button onClick={handleSave} className="p-1 hover:bg-white/10 rounded"><Check size={16} /></button>
            </div>
          </div>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-[#1a240f] prose-pre:text-gray-100">
            <Markdown remarkPlugins={[remarkGfm]}>{message.text}</Markdown>
          </div>
        )}

        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.attachments.map((att, i) => (
              <img 
                key={i} 
                src={att.preview} 
                alt="Attachment" 
                className="w-20 h-20 object-cover rounded-lg border border-white/20"
                referrerPolicy="no-referrer"
              />
            ))}
          </div>
        )}

        {message.functionCalls && message.functionCalls.length > 0 && (
          <div className="mt-3 flex flex-col gap-2">
            {message.functionCalls.map((fc, i) => {
              if (fc.name === 'control_loop') {
                const thought = fc.args?.thought;
                const continueLoop = fc.args?.continueLoop;
                
                return (
                  <div key={i} className="bg-green-50/50 border border-green-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-green-700 uppercase tracking-widest">
                      <Brain size={14} />
                      {t('agentThinking')}
                    </div>
                    {thought && (
                      <p className="text-sm text-[#2d3a1d] italic leading-relaxed">
                        "{thought}"
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-[10px] text-green-600 font-medium bg-white/50 w-fit px-2 py-1 rounded-full border border-green-100">
                      <ArrowRight size={12} />
                      {continueLoop ? t('continueLoop') : t('stopLoop')}
                    </div>
                  </div>
                );
              }
              
              return (
                <div key={i} className="flex items-center gap-2 text-xs bg-black/5 text-gray-600 px-3 py-2 rounded-lg border border-black/5">
                  <Wrench size={14} className="text-gray-500" />
                  <span className="font-mono">
                    {t('executing') || 'Executing'}: <strong>{t(`tool_${fc.name}`)}</strong>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Message Actions */}
        {!isEditing && (
          <div className={cn(
            "absolute top-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all z-20",
            message.role === 'user' ? "right-full mr-3" : "left-full ml-3"
          )}>
            <button 
              onClick={() => onCopy(message.text)}
              className="p-1.5 bg-white border border-gray-100 rounded-lg shadow-md text-gray-400 hover:text-green-600 transition-all"
              title={t('copy')}
            >
              <Copy size={14} />
            </button>
            {message.role === 'user' && (
              <button 
                onClick={() => setIsEditing(true)}
                className="p-1.5 bg-white border border-gray-100 rounded-lg shadow-md text-gray-400 hover:text-blue-600 transition-all"
                title={t('edit')}
              >
                <Edit2 size={14} />
              </button>
            )}
            <button 
              onClick={() => onRegenerate(message.id)}
              className="p-1.5 bg-white border border-gray-100 rounded-lg shadow-md text-gray-400 hover:text-orange-600 transition-all"
              title={t('regenerate')}
            >
              <RotateCw size={14} />
            </button>
            <button 
              onClick={() => onBranch(message.id)}
              className="p-1.5 bg-white border border-gray-100 rounded-lg shadow-md text-gray-400 hover:text-purple-600 transition-all"
              title={t('branch')}
            >
              <GitBranch size={14} />
            </button>
            <button 
              onClick={() => onDelete(message.id)}
              className="p-1.5 bg-white border border-gray-100 rounded-lg shadow-md text-gray-400 hover:text-red-600 transition-all"
              title={t('delete')}
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
