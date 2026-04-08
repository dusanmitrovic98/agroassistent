import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp, AppProvider } from './context/AppContext';
import { useFields } from './hooks/useFields';
import { useChat } from './hooks/useChat';
import { useLiveSession } from './hooks/useLiveSession';
import { useToolHandlers } from './hooks/useToolHandlers';
import { NotificationContainer } from './components/NotificationContainer';
import { HistorySidebar } from './components/HistorySidebar';
import { SettingsSidebar } from './components/SettingsSidebar';
import { Header } from './components/Header';
import { ChatView } from './components/ChatView';
import { MapView } from './components/MapView';
import { LiveMode, LiveBubble } from './components/LiveMode';
import { CameraModal } from './components/CameraModal';
import { ToolIndicator } from './components/ToolIndicator';
import { OnboardingGuide } from './components/OnboardingGuide';
import { ViewType } from './types';
import { setupLeafletIcons } from './constants';

// Error Boundary Component
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen flex flex-col items-center justify-center p-6 text-center bg-[#f4f7f1]">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Ups! Nešto nije u redu. / Oops! Something went wrong.</h1>
          <p className="text-gray-600 mb-6">Došlo je do neočekivane greške u aplikaciji. / An unexpected error occurred in the application.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-2 bg-[#2d3a1d] text-white rounded-full font-bold"
          >
            Osveži stranicu / Refresh page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppContent = () => {
  const { t, language, isAgentMode, setIsAgentMode, addNotification, assistantName, voiceName } = useApp();
  
  // View State
  const [activeView, setActiveView] = useState<ViewType>('chat');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [isLiveMinimized, setIsLiveMinimized] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);

  // Hooks
  const { fields, setFields, fieldsRef, addField, updateField, deleteField, clearAllFields } = useFields();
  const { handleFunctionCall } = useToolHandlers(fieldsRef, setFields);
  
  const { 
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
    createNewChat,
    chatSessions,
    loadChatSession,
    deleteChatSession,
    renameChatSession,
    currentChatId
  } = useChat(isAgentMode, handleFunctionCall, fields);

  const {
    isLiveActive,
    isSpeaking,
    liveTranscript,
    liveError,
    isLiveVideoActive,
    isLiveScreenActive,
    startLiveSession,
    stopLiveSession,
    toggleLiveVideo,
    toggleLiveScreen
  } = useLiveSession(
    fields,
    handleFunctionCall,
    isLiveMode,
    liveVideoRef
  );

  // Effects
  useEffect(() => {
    setupLeafletIcons();
  }, []);

  // Camera Logic
  const openCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      addNotification(t('cameraError'), "error");
      setIsCameraOpen(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        const base64 = dataUrl.split(',')[1];
        
        sendMessage("", [{
          data: base64,
          mimeType: 'image/jpeg',
          preview: dataUrl
        }]);

        const stream = videoRef.current.srcObject as MediaStream;
        stream?.getTracks().forEach(track => track.stop());
        setIsCameraOpen(false);
      }
    }
  };

  const handleStartLiveMode = () => {
    setIsLiveMode(true);
    setIsLiveMinimized(false);
    startLiveSession();
  };

  const handleCloseLiveMode = () => {
    setIsLiveMode(false);
    stopLiveSession();
  };

  const handleMinimizeLiveMode = () => {
    setIsLiveMinimized(true);
  };

  return (
    <div className="h-screen w-full bg-[#f4f7f1] text-[#2d3a1d] font-sans selection:bg-green-200 overflow-hidden flex flex-col">
      <Header 
        activeView={activeView}
        isLiveMode={isLiveMode}
        isLiveMinimized={isLiveMinimized}
        assistantName={assistantName}
        isAgentMode={isAgentMode}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSettings={() => setIsSidebarOpen(true)}
        onSetView={setActiveView}
        onToggleLiveMode={(minimize) => {
          if (minimize) {
            setIsLiveMinimized(true);
          } else {
            handleStartLiveMode();
          }
        }}
        onToggleAgentMode={() => {
          const newMode = !isAgentMode;
          setIsAgentMode(newMode);
          addNotification(newMode ? t('agentModeActive') : t('normalModeActive'), "success", 2000);
        }}
        onCreateNewChat={createNewChat}
      />

      <main className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {activeView === 'chat' ? (
            <motion.div 
              key="chat-view"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="absolute inset-0"
            >
              <ChatView 
                messages={messages}
                isLoading={isLoading}
                quickActions={quickActions}
                assistantName={assistantName}
                onSendMessage={sendMessage}
                onCopyMessage={copyMessage}
                onDeleteMessage={deleteMessage}
                onBranchChat={branchChat}
                onRegenerateMessage={regenerateMessage}
                onEditMessage={editMessage}
                onCancelRequest={cancelRequest}
                onStartLiveMode={handleStartLiveMode}
                onOpenCamera={openCamera}
              />
            </motion.div>
          ) : (
            <motion.div 
              key="map-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute inset-0"
            >
              <MapView 
                fields={fields}
                onAddField={addField}
                onUpdateField={updateField}
                onDeleteField={deleteField}
                onClearAllFields={clearAllFields}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Overlays & Modals */}
      <HistorySidebar 
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        chatSessions={chatSessions}
        currentChatId={currentChatId}
        onLoadChat={loadChatSession}
        onDeleteChat={deleteChatSession}
        onRenameChat={renameChatSession}
        onNewChat={createNewChat}
      />

      <SettingsSidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <CameraModal 
        isOpen={isCameraOpen}
        onClose={() => {
          const stream = videoRef.current?.srcObject as MediaStream;
          stream?.getTracks().forEach(track => track.stop());
          setIsCameraOpen(false);
        }}
        onCapture={capturePhoto}
        videoRef={videoRef}
        canvasRef={canvasRef}
      />

      <AnimatePresence>
        {isLiveMode && !isLiveMinimized && (
          <LiveMode 
            isLiveActive={isLiveActive}
            isSpeaking={isSpeaking}
            liveTranscript={liveTranscript}
            liveError={liveError}
            isLiveVideoActive={isLiveVideoActive}
            isLiveScreenActive={isLiveScreenActive}
            liveVideoRef={liveVideoRef}
            onToggleVideo={toggleLiveVideo}
            onToggleScreen={toggleLiveScreen}
            onMinimize={handleMinimizeLiveMode}
            onClose={handleCloseLiveMode}
            assistantName={assistantName}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isLiveMode && isLiveMinimized && (
          <LiveBubble 
            isSpeaking={isSpeaking}
            liveTranscript={liveTranscript}
            isLiveVideoActive={isLiveVideoActive}
            isLiveScreenActive={isLiveScreenActive}
            liveVideoRef={liveVideoRef}
            assistantName={assistantName}
            onClick={() => setIsLiveMinimized(false)}
          />
        )}
      </AnimatePresence>

      <ToolIndicator />
      <NotificationContainer />
      <OnboardingGuide />
    </div>
  );
};

const App = () => (
  <AppProvider>
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  </AppProvider>
);

export default App;
