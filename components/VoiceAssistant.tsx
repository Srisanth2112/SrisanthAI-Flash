import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAiBlob, LiveSession } from '@google/genai';
import { encode, decode, decodeAudioData } from '../utils/audioUtils';
import { MODELS } from '../constants';
import { Power } from 'lucide-react';

enum ConnectionState {
  DISCONNECTED,
  CONNECTING,
  CONNECTED,
  ERROR,
}

const SiriOrb: React.FC<{ isListening: boolean, isSpeaking: boolean }> = ({ isListening, isSpeaking }) => {
    const scale = isSpeaking ? 1.2 : isListening ? 1.1 : 1;
    const opacity = isListening || isSpeaking ? 1 : 0.7;

    return (
        <div className="absolute inset-0 flex items-center justify-center transition-transform duration-500" style={{ transform: `scale(${scale})` }}>
            <div className="w-full h-full bg-blue-500 rounded-full transition-opacity duration-500" style={{ opacity }}>
                {isListening && !isSpeaking && (
                    <div className="w-full h-full rounded-full border-4 border-blue-300 animate-pulse-slow"></div>
                )}
                {isSpeaking && (
                    <>
                        <div className="absolute inset-0 rounded-full bg-purple-500/50 animate-siri-speak-1"></div>
                        <div className="absolute inset-0 rounded-full bg-blue-300/50 animate-siri-speak-2"></div>
                    </>
                )}
            </div>
            {/* FIX: Removed 'jsx' attribute from style tag as it's not standard React and was causing a type error. The styles are now global but scoped by their usage within this component. */}
            <style>{`
                @keyframes pulse-slow {
                    0%, 100% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.05); opacity: 0.7; }
                }
                .animate-pulse-slow {
                    animation: pulse-slow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                }
                @keyframes siri-speak-1 {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.15); }
                }
                .animate-siri-speak-1 {
                    animation: siri-speak-1 1.5s ease-in-out infinite;
                }
                @keyframes siri-speak-2 {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.2); }
                }
                .animate-siri-speak-2 {
                    animation: siri-speak-2 2s ease-in-out infinite alternate;
                }
            `}</style>
        </div>
    );
};


export const VoiceAssistant: React.FC = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const sessionRef = useRef<Promise<LiveSession> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const [statusText, setStatusText] = useState("Tap to start conversation");

  useEffect(() => {
    let text = "";
    switch(connectionState) {
        case ConnectionState.CONNECTED:
            if (isSpeaking) text = "Assistant is speaking...";
            else if (isListening) text = "Listening...";
            else text = "Connected";
            break;
        case ConnectionState.CONNECTING:
            text = "Connecting...";
            break;
        case ConnectionState.ERROR:
            text = "Connection Error. Tap to reconnect.";
            break;
        case ConnectionState.DISCONNECTED:
        default:
            text = "Tap to start conversation";
            break;
    }
    setStatusText(text);
  }, [connectionState, isListening, isSpeaking]);


  const connect = async () => {
    setConnectionState(ConnectionState.CONNECTING);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const sessionPromise = ai.live.connect({
        model: MODELS.live,
        callbacks: {
          onopen: () => {
            console.log('Connection opened.');
            setConnectionState(ConnectionState.CONNECTED);
            setIsListening(true);
            startMicrophone();
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              setIsSpeaking(true);
              await playAudio(base64Audio);
              setIsSpeaking(false);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Connection error:', e);
            setConnectionState(ConnectionState.ERROR);
            disconnect();
          },
          onclose: (e: CloseEvent) => {
            console.log('Connection closed.');
            disconnect();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
        },
      });
      sessionRef.current = sessionPromise;
    } catch (error) {
      console.error('Failed to start voice session:', error);
      setConnectionState(ConnectionState.ERROR);
    }
  };

  const startMicrophone = () => {
    if (!mediaStreamRef.current) return;
    const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    audioContextRef.current = inputAudioContext;
    
    const source = inputAudioContext.createMediaStreamSource(mediaStreamRef.current);
    mediaStreamSourceRef.current = source;
    
    const processor = inputAudioContext.createScriptProcessor(4096, 1, 1);
    scriptProcessorRef.current = processor;

    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob: GenAiBlob = {
        data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
        mimeType: 'audio/pcm;rate=16000',
      };
      sessionRef.current?.then((session) => {
        session.sendRealtimeInput({ media: pcmBlob });
      });
    };
    source.connect(processor);
    processor.connect(inputAudioContext.destination);
  };
  
  const playAudio = async (base64String: string) => {
    if (!outputAudioContextRef.current) {
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    const ctx = outputAudioContextRef.current;
    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
    const audioBuffer = await decodeAudioData(decode(base64String), ctx, 24000, 1);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;
  };

  const disconnect = () => {
    sessionRef.current?.then(session => session.close());
    sessionRef.current = null;
    
    scriptProcessorRef.current?.disconnect();
    mediaStreamSourceRef.current?.disconnect();
    audioContextRef.current?.close();

    mediaStreamRef.current?.getTracks().forEach(track => track.stop());
    mediaStreamRef.current = null;
    
    setConnectionState(ConnectionState.DISCONNECTED);
    setIsListening(false);
    setIsSpeaking(false);
  };
  
  useEffect(() => {
    return () => {
      if (connectionState !== ConnectionState.DISCONNECTED) {
        disconnect();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleConnection = () => {
    if (connectionState === ConnectionState.DISCONNECTED || connectionState === ConnectionState.ERROR) {
      connect();
    } else {
      disconnect();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-4">
      <div className="relative flex items-center justify-center w-48 h-48 md:w-64 md:h-64">
        <button
          onClick={handleToggleConnection}
          className="relative w-full h-full rounded-full flex items-center justify-center text-white transition-colors duration-300 bg-[#1e1f20] hover:bg-zinc-700"
        >
          <SiriOrb isListening={isListening} isSpeaking={isSpeaking} />
          {connectionState === ConnectionState.DISCONNECTED && <Power size={48} />}
        </button>
      </div>
      <div className="mt-8 text-lg text-zinc-400 h-8">
        <div
            key={statusText}
            className="animate-fade-in-up"
        >
          {statusText}
        </div>
      </div>
       {connectionState === ConnectionState.DISCONNECTED && (
          <p className="mt-2 text-sm text-zinc-600">Requires microphone permission</p>
      )}
       {/* FIX: Removed 'jsx' attribute from style tag as it's not standard React and was causing a type error. The styles are now global but scoped by their usage within this component. */}
       <style>{`
        @keyframes fade-in-up {
            0% { opacity: 0; transform: translateY(10px); }
            100% { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
            animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};