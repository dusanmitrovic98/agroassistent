import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { useApp } from '../context/AppContext';
import { Field } from '../types';
import { ALL_TOOLS } from '../constants';

export const useLiveSession = (
  fields: Field[],
  handleFunctionCall: (call: any) => Promise<any>,
  isLiveMode: boolean,
  liveVideoRef: React.RefObject<HTMLVideoElement | null>
) => {
  const { currentApiKey, t, addNotification, personality, isAgentMode, assistantName, voiceName, enabledTools } = useApp();
  
  const activeTools = ALL_TOOLS.filter(tool => enabledTools[tool.name] !== false);
  
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [liveError, setLiveError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLiveMinimized, setIsLiveMinimized] = useState(false);
  const [isLiveVideoActive, setIsLiveVideoActive] = useState(false);
  const [isLiveScreenActive, setIsLiveScreenActive] = useState(false);
  const [liveChatId, setLiveChatId] = useState<string | null>(null);

  const liveSessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const liveAudioNodesRef = useRef<AudioBufferSourceNode[]>([]);
  const liveTranscriptRef = useRef("");
  const isLiveTurnActiveRef = useRef(false);
  const liveChatIdRef = useRef<string | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);
  
  const isLiveActiveRef = useRef(false);
  const isLiveVideoActiveRef = useRef(false);
  const isLiveScreenActiveRef = useRef(false);

  useEffect(() => { isLiveActiveRef.current = isLiveActive; }, [isLiveActive]);
  useEffect(() => { isLiveVideoActiveRef.current = isLiveVideoActive; }, [isLiveVideoActive]);
  useEffect(() => { isLiveScreenActiveRef.current = isLiveScreenActive; }, [isLiveScreenActive]);

  // Sync live stream to video element
  useLayoutEffect(() => {
    const syncStream = () => {
      if (liveVideoRef.current && liveStreamRef.current) {
        liveVideoRef.current.srcObject = liveStreamRef.current;
      }
    };
    syncStream();
    const timer = setTimeout(syncStream, 100);
    return () => clearTimeout(timer);
  }, [isLiveMode, isLiveMinimized, isLiveVideoActive, isLiveScreenActive, liveVideoRef]);

  const base64ToUint8Array = (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };

  const float32ToInt16 = (buffer: Float32Array) => {
    const l = buffer.length;
    const buf = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      buf[i] = Math.min(1, buffer[i]) * 0x7fff;
    }
    return buf.buffer;
  };

  const stopAllAudio = () => {
    liveAudioNodesRef.current.forEach(node => {
      try { node.stop(); } catch (e) {}
    });
    liveAudioNodesRef.current = [];
  };

  const startLiveSession = async () => {
    if (!currentApiKey) {
      addNotification(t('apiKeyNotFound'), 'error');
      return;
    }
    
    setLiveError(null);
    const ai = new GoogleGenAI({ apiKey: currentApiKey });
    
    try {
      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      
      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      let nextStartTime = 0;
      const playPcmChunk = (base64Data: string) => {
        if (!audioContextRef.current) return;
        const bytes = base64ToUint8Array(base64Data);
        const int16 = new Int16Array(bytes.buffer);
        const float32 = new Float32Array(int16.length);
        for (let i = 0; i < int16.length; i++) {
          float32[i] = int16[i] / 32768.0;
        }

        const buffer = audioContext.createBuffer(1, float32.length, 24000);
        buffer.getChannelData(0).set(float32);
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        
        const startTime = Math.max(audioContext.currentTime, nextStartTime);
        source.start(startTime);
        nextStartTime = startTime + buffer.duration;

        liveAudioNodesRef.current.push(source);
        source.onended = () => {
          liveAudioNodesRef.current = liveAudioNodesRef.current.filter(n => n !== source);
        };
      };

      const sessionPromise = ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName as any } },
          },
          systemInstruction: `Ti si ${assistantName}. ${personality}
          Uvek koristiš srpski jezik. 
          Ovo je razgovor uživo (Live Mode), budi proaktivan, ali kratak i jasan.
          Režim rada: ${isAgentMode ? 'Agentic Mode (Autonomno izvršavanje zadataka, proaktivan, duboka analiza, optimizacije. Radiš autonomno dok ne rešiš zadatak ili ne zatražiš pomoć korisnika. Koristi alat "control_loop" da odlučiš da li nastavljaš ili staješ.)' : 'Live Mode (Direktna komunikacija)'}.
          
          Kada započneš razgovor, korisnik ima ove njive: ${JSON.stringify(fields)}.
          VAŽNO: Pošto se podaci mogu menjati tokom razgovora, UVEK koristi alat 'get_fields' da proveriš najnovije stanje njiva pre nego što radiš proračune ili odgovaraš na pitanja o njima.
          
          Možeš da vidiš korisnikovu kameru ili ekran ako su uključeni. 
          Ako vidiš ekran, pomozi mu sa onim što je na ekranu (mape, podaci, aplikacije).
          Ako vidiš kameru, Mile, ti si poljoprivredni stručnjak, analiziraj ono što korisnik pokazuje (biljke, zemljište, mehanizaciju).
          
          Imaš pristup alatima za:
          1. Vreme (get_weather) - koristi koordinate.
          2. Lokaciju (get_location, search_location) - ako ne znaš gde je korisnik, pitaj za ime mesta i koristi 'search_location'.
          3. Cene goriva (get_fuel_prices) - u Srbiji.
          4. Upravljanje njivama:
             - 'get_fields': da vidiš sve njive i njihove najnovije podatke (ID, ime, kultura, površina, beleške/renta).
             - 'update_field': da promeniš podatke o njivi (npr. ako korisnik kaže da je renta skočila).
             - 'add_field': da dodaš novu njivu.
             - 'delete_field': da obrišeš njivu.
          
          Budi transparentan: reci korisniku šta radiš (npr. "Samo trenutak da ažuriram podatke...").`,
          tools: [{ functionDeclarations: activeTools }],
        },
        callbacks: {
          onopen: async () => {
            setIsLiveActive(true);
            isLiveActiveRef.current = true;
            setIsSpeaking(false);
            
            try {
              const session = await sessionPromise;
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              const source = audioContext.createMediaStreamSource(stream);
              const processor = audioContext.createScriptProcessor(4096, 1, 1);
              
              processor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcmBuffer = float32ToInt16(inputData);
                const uint8 = new Uint8Array(pcmBuffer);
                let binary = '';
                for (let i = 0; i < uint8.length; i++) {
                  binary += String.fromCharCode(uint8[i]);
                }
                const base64 = btoa(binary);
                
                session.sendRealtimeInput({
                  audio: { data: base64, mimeType: 'audio/pcm;rate=16000' }
                });
              };
              
              source.connect(processor);
              processor.connect(audioContext.destination);
              (session as any)._stream = stream;
              (session as any)._processor = processor;

              const videoCanvas = document.createElement('canvas');
              const videoCtx = videoCanvas.getContext('2d');
              const sendVideoFrame = () => {
                if (!isLiveActiveRef.current || !videoCtx) return;
                
                if (liveStreamRef.current && (isLiveVideoActiveRef.current || isLiveScreenActiveRef.current)) {
                  if (liveVideoRef.current && liveVideoRef.current.readyState >= 2) {
                    videoCanvas.width = 320;
                    videoCanvas.height = 240;
                    videoCtx.drawImage(liveVideoRef.current, 0, 0, 320, 240);
                    const base64 = videoCanvas.toDataURL('image/jpeg', 0.5).split(',')[1];
                    
                    session.sendRealtimeInput({
                      video: { data: base64, mimeType: 'image/jpeg' }
                    });
                  }
                }
                setTimeout(sendVideoFrame, 500);
              };
              sendVideoFrame();
            } catch (micErr: any) {
              addNotification(`${t('micAccessError')}: ${micErr.message}`, 'error');
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn) {
              if (!isLiveTurnActiveRef.current) {
                stopAllAudio();
                isLiveTurnActiveRef.current = true;
                setLiveTranscript("");
                liveTranscriptRef.current = "";
              }

              if (message.serverContent.modelTurn.parts) {
                for (const part of message.serverContent.modelTurn.parts) {
                  if (part.inlineData?.data) {
                    setIsSpeaking(true);
                    playPcmChunk(part.inlineData.data);
                  }
                  if (part.text) {
                    setLiveTranscript(prev => prev + part.text);
                    liveTranscriptRef.current += part.text;
                  }
                }
              }
            }

            if (message.serverContent?.turnComplete) {
              isLiveTurnActiveRef.current = false;
              setIsSpeaking(false);
              liveTranscriptRef.current = "";
            }
            if (message.serverContent?.interrupted) {
              stopAllAudio();
              isLiveTurnActiveRef.current = false;
              nextStartTime = audioContext.currentTime;
            }
            if (message.toolCall) {
              try {
                const session = await sessionPromise;
                const functionResponses = await Promise.all(message.toolCall.functionCalls.map(async (call) => {
                  const result = await handleFunctionCall(call);
                  return { name: call.name, response: result, id: call.id };
                }));
                session.sendToolResponse({ functionResponses });
              } catch (toolErr) {
                console.error("Live Tool Call Error:", toolErr);
              }
            }
          },
          onclose: () => stopLiveSession(),
          onerror: (err: any) => {
            let msg = t('liveApiError');
            if (err.message?.includes("quota") || err.message?.includes("429") || err.message?.includes("RESOURCE_EXHAUSTED")) {
              msg = t('voiceLimitError');
            }
            addNotification(msg, 'error');
            stopLiveSession();
          }
        }
      });

      const session = await sessionPromise;
      liveSessionRef.current = session;
    } catch (err: any) {
      let msg = t('connectionFailed');
      if (err.message?.includes("quota") || err.message?.includes("429") || err.message?.includes("RESOURCE_EXHAUSTED")) {
        msg = t('voiceLimitError');
      } else {
        msg = `${t('connectionFailed')}: ${err.message}`;
      }
      setLiveError(msg);
      setIsLiveActive(false);
    }
  };

  const stopLiveSession = () => {
    if (liveSessionRef.current) {
      const session = liveSessionRef.current;
      if (session._stream) {
        session._stream.getTracks().forEach((t: any) => t.stop());
      }
      if (session._processor) {
        session._processor.disconnect();
      }
      session.close();
      liveSessionRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsLiveActive(false);
    isLiveActiveRef.current = false;
    setIsSpeaking(false);
    setLiveChatId(null);
    liveChatIdRef.current = null;
    setIsLiveMinimized(false);
    liveStreamRef.current?.getTracks().forEach(track => track.stop());
    liveStreamRef.current = null;
    setIsLiveVideoActive(false);
    isLiveVideoActiveRef.current = false;
    setIsLiveScreenActive(false);
    isLiveScreenActiveRef.current = false;
  };

  useEffect(() => {
    if (isLiveMode) {
      startLiveSession();
    } else {
      stopLiveSession();
    }
    return () => stopLiveSession();
  }, [isLiveMode]);

  const toggleLiveVideo = async () => {
    if (isLiveVideoActive) {
      liveStreamRef.current?.getTracks().forEach(track => track.stop());
      liveStreamRef.current = null;
      setIsLiveVideoActive(false);
      isLiveVideoActiveRef.current = false;
    } else {
      try {
        if (liveStreamRef.current) {
          liveStreamRef.current.getTracks().forEach(track => track.stop());
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
        liveStreamRef.current = stream;
        if (liveVideoRef.current) liveVideoRef.current.srcObject = stream;
        setIsLiveVideoActive(true);
        isLiveVideoActiveRef.current = true;
        setIsLiveScreenActive(false);
        isLiveScreenActiveRef.current = false;
      } catch (err) {
        addNotification(t('cameraAccessError'), 'error');
      }
    }
  };

  const toggleLiveScreen = async () => {
    if (isLiveScreenActive) {
      liveStreamRef.current?.getTracks().forEach(track => track.stop());
      liveStreamRef.current = null;
      setIsLiveScreenActive(false);
      isLiveScreenActiveRef.current = false;
    } else {
      try {
        if (liveStreamRef.current) {
          liveStreamRef.current.getTracks().forEach(track => track.stop());
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        liveStreamRef.current = stream;
        if (liveVideoRef.current) liveVideoRef.current.srcObject = stream;
        setIsLiveScreenActive(true);
        isLiveScreenActiveRef.current = true;
        setIsLiveVideoActive(false);
        isLiveVideoActiveRef.current = false;
      } catch (err) {
        addNotification(t('screenShareError'), 'error');
      }
    }
  };

  return {
    isLiveActive,
    liveTranscript,
    liveError,
    isSpeaking,
    isLiveVideoActive,
    isLiveScreenActive,
    liveVideoRef,
    startLiveSession,
    stopLiveSession,
    toggleLiveVideo,
    toggleLiveScreen
  };
};
