import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Paperclip, X, Loader2, Zap, MessageSquare, Cloud, Fuel, Sprout, Camera, Mic, MicOff, Headphones } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Message, QuickAction } from '../types';
import { MessageItem } from './MessageItem';
import { TourButton } from './OnboardingGuide';
import { cn } from '../lib/utils';

interface ChatViewProps {
  messages: Message[];
  isLoading: boolean;
  quickActions: QuickAction[];
  assistantName: string;
  onSendMessage: (text: string, attachments?: any[]) => void;
  onCopyMessage: (text: string) => void;
  onDeleteMessage: (id: string) => void;
  onBranchChat: (id: string) => void;
  onRegenerateMessage: (id: string) => void;
  onEditMessage: (id: string, newText: string) => void;
  onCancelRequest: () => void;
  onStartLiveMode: () => void;
  onOpenCamera: () => void;
}

export const ChatView = ({
  messages,
  isLoading,
  quickActions,
  assistantName,
  onSendMessage,
  onCopyMessage,
  onDeleteMessage,
  onBranchChat,
  onRegenerateMessage,
  onEditMessage,
  onCancelRequest,
  onStartLiveMode,
  onOpenCamera
}: ChatViewProps) => {
  const { t, executingTool, language } = useApp();
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language === 'sr' ? 'sr-RS' : 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev ? " " : "") + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() && selectedFiles.length === 0) return;
    onSendMessage(input, selectedFiles);
    setInput("");
    setSelectedFiles([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = ev.target?.result as string;
        const base64 = data.split(',')[1];
        setSelectedFiles(prev => [...prev, {
          data: base64,
          mimeType: file.type,
          preview: data
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 no-scrollbar"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-20 h-20 bg-green-100 rounded-3xl flex items-center justify-center mb-6"
            >
              <Sprout size={40} className="text-green-600" />
            </motion.div>
            <h2 className="text-2xl font-bold text-[#2d3a1d] mb-2">{t('welcomeTitle')}</h2>
            <p className="text-gray-500 max-w-sm mb-8">{t('welcomeSubtitle')}</p>
            
            <div className="grid grid-cols-2 gap-2 w-full max-w-lg max-h-[40vh] overflow-y-auto p-1 scrollbar-hide">
              {quickActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => onSendMessage(action.query)}
                  className="flex items-center gap-2 p-3 bg-white hover:bg-green-50 rounded-xl text-left transition-all group border border-gray-100 hover:border-green-200 shadow-sm"
                >
                  <div className="w-8 h-8 bg-[#f4f7f1] rounded-lg flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    {action.icon === 'Cloud' && <Cloud size={16} className="text-blue-500" />}
                    {action.icon === 'Fuel' && <Fuel size={16} className="text-orange-500" />}
                    {action.icon === 'Sprout' && <Sprout size={16} className="text-green-500" />}
                    {!action.icon && <MessageSquare size={16} className="text-gray-400" />}
                  </div>
                  <span className="text-[11px] sm:text-xs font-medium text-[#2d3a1d] line-clamp-2 leading-tight">{action.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
            {messages.filter(msg => msg.text.trim() || (msg.attachments && msg.attachments.length > 0) || (msg.functionCalls && msg.functionCalls.length > 0)).map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                assistantName={assistantName}
                onCopy={onCopyMessage}
                onDelete={onDeleteMessage}
                onBranch={onBranchChat}
                onRegenerate={onRegenerateMessage}
                onEdit={onEditMessage}
              />
            ))}
            {isLoading && (
              <div className="self-start flex items-center gap-3 text-gray-400 italic text-sm">
                <Loader2 size={16} className="animate-spin" />
                {executingTool ? `${t('executing')} ${t(`tool_${executingTool}`)}...` : `${assistantName} ${t('thinking')}...`}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 sm:p-6 bg-white border-t border-gray-100 relative">
        {/* Tour Button */}
        <div className="absolute -top-12 right-4 sm:right-6 z-20">
          <TourButton />
        </div>
        <div className="max-w-4xl mx-auto w-full space-y-4">
          {/* File Previews */}
          <AnimatePresence>
            {selectedFiles.length > 0 && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex flex-wrap gap-2 pb-2"
              >
                {selectedFiles.map((file, i) => (
                  <div key={i} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                    <img src={file.preview} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => setSelectedFiles(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative flex items-end gap-2 bg-[#f4f7f1] rounded-2xl p-2 focus-within:ring-2 focus-within:ring-green-500/20 transition-all">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-gray-400 hover:text-green-600 transition-colors"
              title={t('attach')}
            >
              <Paperclip size={20} />
            </button>
            <button 
              onClick={onOpenCamera}
              className="p-3 text-gray-400 hover:text-green-600 transition-colors"
              title={t('cameraTitle')}
            >
              <Camera size={20} />
            </button>
            <button 
              id="tour-voice-input"
              onClick={toggleListening}
              className={cn(
                "p-3 transition-colors",
                isListening ? "text-red-500 animate-pulse" : "text-gray-400 hover:text-green-600"
              )}
              title={t('voiceInput')}
            >
              {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              multiple 
              className="hidden" 
              accept="image/*"
            />
            
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={`${t('ask')} ${assistantName}...`}
              className="flex-1 bg-transparent border-none focus:ring-0 p-3 text-[#2d3a1d] placeholder-gray-400 resize-none max-h-32 min-h-[48px] no-scrollbar"
              rows={1}
            />

            <button 
              onClick={isLoading ? onCancelRequest : handleSend}
              disabled={!isLoading && (!input.trim() && selectedFiles.length === 0)}
              className={cn(
                "p-3 rounded-xl transition-all shadow-md",
                !isLoading && (!input.trim() && selectedFiles.length === 0)
                  ? "bg-gray-200 text-gray-400"
                  : isLoading 
                    ? "bg-red-600 text-white hover:bg-red-500 active:scale-95"
                    : "bg-green-600 text-white hover:bg-green-500 active:scale-95"
              )}
            >
              {isLoading ? <X size={20} /> : <Send size={20} />}
            </button>
          </div>

          <div className="hidden sm:flex items-center justify-end px-2">
            <p className="text-[10px] text-gray-400">
              {t('shiftEnter')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
