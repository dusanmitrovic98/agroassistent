import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Message, ChatSession, QuickAction, Field } from '../types';
import { useApp } from '../context/AppContext';
import { ALL_TOOLS } from '../constants';

export const useChat = (isAgentMode: boolean, handleFunctionCall: (call: any) => Promise<any>, fields: Field[] = []) => {
  const { currentApiKey, addNotification, t, currentModel, quickActions, setQuickActions, personality, assistantName, enabledTools, setExecutingTool } = useApp();

  const activeTools = ALL_TOOLS.filter(tool => enabledTools[tool.name] !== false);
  
  const initialSessions = (() => {
    const saved = localStorage.getItem('mile_chat_sessions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse chat sessions", e);
      }
    }
    return [];
  })();

  const [chatSessions, setChatSessions] = useState<ChatSession[]>(initialSessions);
  const [currentChatId, setCurrentChatId] = useState<string | null>(initialSessions.length > 0 ? initialSessions[0].id : null);
  const [messages, setMessages] = useState<Message[]>(initialSessions.length > 0 ? initialSessions[0].messages : []);
  const [isLoading, setIsLoading] = useState(false);
  const isSendingRef = useRef(false);

  useEffect(() => {
    localStorage.setItem('mile_chat_sessions', JSON.stringify(chatSessions));
  }, [chatSessions]);

  const startNewChat = () => {
    const newChat: ChatSession = {
      id: crypto.randomUUID(),
      title: t('newChat'),
      messages: [],
      timestamp: new Date()
    };
    setChatSessions(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
    setMessages([]);
  };

  const loadChat = (id: string) => {
    const chat = chatSessions.find(s => s.id === id);
    if (chat) {
      setCurrentChatId(id);
      setMessages(chat.messages);
    }
  };

  const deleteChat = (id: string) => {
    setChatSessions(prev => prev.filter(s => s.id !== id));
    if (currentChatId === id) {
      setCurrentChatId(null);
      setMessages([]);
    }
  };

  const abortControllerRef = useRef<AbortController | null>(null);

  const cancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
      isSendingRef.current = false;
    }
  };

  const sendMessage = async (text: string, attachments: any[] = [], baseMessages?: Message[]) => {
    if (isLoading || isSendingRef.current) return;
    if (!text.trim() && attachments.length === 0) return;
    if (!currentApiKey) {
      addNotification(t('apiKeyNotFound'), 'error');
      return;
    }

    isSendingRef.current = true;
    abortControllerRef.current = new AbortController();

    let activeChatId = currentChatId;
    if (!activeChatId) {
      activeChatId = crypto.randomUUID();
      const newChat: ChatSession = {
        id: activeChatId,
        title: text.trim() ? (text.slice(0, 30) + (text.length > 30 ? '...' : '')) : t('newChat'),
        messages: [],
        timestamp: new Date()
      };
      setChatSessions(prev => [newChat, ...prev]);
      setCurrentChatId(activeChatId);
    }

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      text,
      timestamp: new Date(),
      attachments
    };

    const currentMessages = baseMessages || messages;
    const updatedMessages = [...currentMessages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: currentApiKey });
      
      let isAgentic = false;
      let contents: any[] = updatedMessages.map(m => {
        const parts: any[] = [];
        if (m.attachments && m.attachments.length > 0) {
          parts.push(...m.attachments.map(a => ({
            inlineData: { data: a.data, mimeType: a.mimeType }
          })));
        }
        if (m.text) {
          parts.push({ text: m.text });
        }
        if (m.functionCalls && m.functionCalls.length > 0) {
          parts.push(...m.functionCalls.map(fc => ({ functionCall: fc })));
        }
        if (m.functionResponses && m.functionResponses.length > 0) {
          parts.push(...m.functionResponses.map(fr => ({ functionResponse: fr })));
        }
        if (parts.length === 0) {
          parts.push({ text: " " });
        }
        return {
          role: m.role === 'user' ? 'user' : 'model',
          parts
        };
      });

      let loopCount = 0;
      const MAX_LOOPS = isAgentMode ? 5 : 3;

      while (loopCount < MAX_LOOPS) {
        loopCount++;
        if (abortControllerRef.current?.signal.aborted) break;

        const fetchPromise = ai.models.generateContent({
          model: currentModel,
          contents: contents,
          config: {
            tools: isAgentMode ? [{ functionDeclarations: activeTools }] : undefined,
            systemInstruction: `Ti si ${assistantName}. ${personality}
            Uvek koristiš srpski jezik. 
            Pomažeš korisniku sa savetima o poljoprivredi.
            
            TRENUTNE NJIVE KORISNIKA (samo za tvoj uvid):
            ${JSON.stringify(fields, null, 2)}
            
            ${isAgentMode 
              ? `REŽIM RADA: AGENT MODE
              Ti si autonomni agent sa pristupom alatima. Tvoj zadatak je da izvršavaš akcije. 
              Koristi alat "control_loop" da odlučiš da li nastavljaš ili staješ. 
              KADA ODLUČIŠ DA STANEŠ (continueLoop: false), OBAVEZNO U ISTOM ILI SLEDEĆEM KORAKU DAJ FINALNI ODGOVOR KORISNIKU NA SRPSKOM JEZIKU.
              VAŽNO: Imaš pristup alatima, koristi ih! Nemoj govoriti korisniku da nemaš pristup alatima.`
              : `REŽIM RADA: NORMAL MODE
              Ti si običan AI asistent. NEMAS pristup alatima. Tvoj zadatak je da odgovaraš na pitanja koristeći svoje znanje i podatke o njivama koje vidiš gore. 
              Ako korisnik zatraži akciju koja zahteva alate (npr. "dodaj njivu", "proveri vreme", "ažuriraj status", "proveri cene goriva"), OBAVEZNO mu reci da prebaci na "Agent" režim rada u zaglavlju aplikacije kako bi mogao da izvršiš taj zadatak.`
            }`
          }
        });

        const timeoutPromise = new Promise<any>((_, reject) => {
          setTimeout(() => reject(new Error("Request timed out after 30 seconds")), 30000);
        });

        const response = await Promise.race([fetchPromise, timeoutPromise]);

        if (response.functionCalls && response.functionCalls.length > 0) {
          isAgentMode && (isAgentic = true);
          const functionResponses = await Promise.all(response.functionCalls.map(async (call) => {
            const result = await handleFunctionCall(call);
            return { name: call.name, response: result, id: call.id };
          }));

          const modelTurn = response.candidates?.[0]?.content;
          if (!modelTurn) throw new Error("No model turn found in response");
          
          const text = modelTurn.parts?.filter(p => p.text).map(p => p.text).join("") || "";
          const functionCalls = modelTurn.parts?.filter(p => p.functionCall).map(p => p.functionCall) || [];

          // Append model's turn to contents
          contents.push(modelTurn);
          
          // Add model message to UI with functionCalls
          setMessages(prev => [...prev, { 
            role: 'model', 
            text: text, 
            timestamp: new Date(), 
            id: crypto.randomUUID(), 
            isAgentic,
            functionCalls: functionCalls
          }]);
          
          // Append user's turn with functionResponses to contents
          const functionResponseParts = functionResponses.map(fr => ({
            functionResponse: {
              name: fr.name,
              response: fr.response,
              id: fr.id
            }
          }));
          
          contents.push({
            role: 'user',
            parts: functionResponseParts
          });
          
          // Add user message to UI with functionResponses (hidden from UI)
          setMessages(prev => [...prev, {
            role: 'user',
            text: '',
            timestamp: new Date(),
            id: crypto.randomUUID(),
            functionResponses: functionResponseParts.map(p => p.functionResponse)
          }]);
          
          // If the model called control_loop with continueLoop: false, 
          // we don't break here anymore. We let the loop run one more time 
          // so the model can provide the final natural language response 
          // after seeing the tool results.
          
          // If not in agent mode, we still need to send the function response back to get the final text,
          // but we shouldn't allow it to make *another* round of function calls after that.
          // However, the simplest fix is to just let it loop to get the final response.
          // The model usually stops after getting the function response anyway unless it's explicitly told to loop.
        } else {
          // Update UI with the model's turn (no function calls)
          setMessages(prev => [...prev, { role: 'model', text: response.text || "", timestamp: new Date(), id: crypto.randomUUID(), isAgentic }]);
          break;
        }
      }
      
      if (loopCount >= MAX_LOOPS) {
        setMessages(prev => [...prev, { role: 'model', text: t('maxLoopsReached'), timestamp: new Date(), id: crypto.randomUUID(), isAgentic }]);
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        addNotification(t('requestCancelled'), 'info');
      } else {
        console.error("Chat error:", err);
        addNotification(err.message || t('chatError'), 'error');
      }
    } finally {
      setIsLoading(false);
      setExecutingTool(null);
      isSendingRef.current = false;
    }
  };

  const copyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    addNotification(t('copied'), 'success');
  };

  const deleteMessage = (id: string) => {
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const branchChat = (id: string) => {
    const index = messages.findIndex(m => m.id === id);
    if (index !== -1) {
      const branchedMessages = messages.slice(0, index + 1);
      const newChat: ChatSession = {
        id: crypto.randomUUID(),
        title: `${t('branchedFrom')} ${new Date().toLocaleTimeString()}`,
        messages: branchedMessages,
        timestamp: new Date()
      };
      setChatSessions(prev => [newChat, ...prev]);
      setCurrentChatId(newChat.id);
      setMessages(branchedMessages);
    }
  };

  const regenerateMessage = (id: string) => {
    const index = messages.findIndex(m => m.id === id);
    if (index !== -1) {
      const targetMessage = messages[index];
      let messagesToKeep: Message[];
      let userMsgToResend: Message | undefined;

      if (targetMessage.role === 'user') {
        // If regenerating a user message, keep everything before it, and resend it
        messagesToKeep = messages.slice(0, index);
        userMsgToResend = targetMessage;
      } else {
        // If regenerating a model message, keep everything before it, and resend the last user message
        messagesToKeep = messages.slice(0, index);
        userMsgToResend = [...messagesToKeep].reverse().find(m => m.role === 'user');
      }

      if (userMsgToResend) {
        setMessages(messagesToKeep);
        sendMessage(userMsgToResend.text, userMsgToResend.attachments, messagesToKeep);
      }
    }
  };

  const editMessage = (id: string, newText: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, text: newText } : m));
  };

  const renameChat = (id: string, newTitle: string) => {
    setChatSessions(prev => prev.map(s => s.id === id ? { ...s, title: newTitle } : s));
  };

  useEffect(() => {
    if (currentChatId) {
      setChatSessions(prev => prev.map(s => 
        s.id === currentChatId ? { ...s, messages, timestamp: new Date() } : s
      ));
    }
  }, [messages, currentChatId]);

  return {
    messages,
    isLoading,
    quickActions,
    sendMessage,
    copyMessage,
    deleteMessage,
    branchChat,
    regenerateMessage,
    editMessage,
    cancelRequest,
    createNewChat: startNewChat,
    chatSessions,
    loadChatSession: loadChat,
    deleteChatSession: deleteChat,
    renameChatSession: renameChat,
    currentChatId
  };
};
