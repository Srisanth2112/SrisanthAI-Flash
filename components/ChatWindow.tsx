
import React, { useRef, useEffect, useState } from 'react';
import { ChatMessage } from '../types';
import { User, Pencil, Check, X } from 'lucide-react';
import { GroundingChunk } from '@google/genai';

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onUpdateMessage: (messageId: string, newText: string) => void;
}

const SpideyLogo: React.FC = () => (
    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L11.1716 2.82843L12 3.65685L12.8284 2.82843L12 2Z" fill="white"/>
            <path d="M22 12L21.1716 11.1716L20.3431 12L21.1716 12.8284L22 12Z" fill="white"/>
            <path d="M12 22L12.8284 21.1716L12 20.3431L11.1716 21.1716L12 22Z" fill="white"/>
            <path d="M2 12L2.82843 12.8284L3.65685 12L2.82843 11.1716L2 12Z" fill="white"/>
            <path d="M6.34315 6.34315L5.51472 7.17157L7.17157 5.51472L6.34315 6.34315Z" fill="white"/>
            <path d="M17.6569 6.34315L18.4853 5.51472L16.8284 7.17157L17.6569 6.34315Z" fill="white"/>
            <path d="M17.6569 17.6569L16.8284 16.8284L18.4853 18.4853L17.6569 17.6569Z" fill="white"/>
            <path d="M6.34315 17.6569L7.17157 16.8284L5.51472 18.4853L6.34315 17.6569Z" fill="white"/>
        </svg>
    </div>
);

const BlinkingCursor: React.FC = () => <span className="inline-block w-2 h-5 bg-zinc-400 animate-pulse"></span>;

const GroundingInfo: React.FC<{ chunks: GroundingChunk[] }> = ({ chunks }) => (
    <div className="mt-2 text-xs">
      <p className="font-semibold text-zinc-400 mb-1">Retrieved from:</p>
      <div className="flex flex-wrap gap-2">
        {chunks.map((chunk, index) => {
          const source = chunk.web || chunk.maps;
          if (source && source.uri) {
            return (
              <a
                key={index}
                href={source.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-1 rounded-md transition-colors text-ellipsis overflow-hidden whitespace-nowrap"
                title={source.title}
              >
                {source.title || new URL(source.uri).hostname}
              </a>
            );
          }
          return null;
        })}
      </div>
    </div>
);

export const ChatWindow: React.FC<ChatWindowProps> = ({ messages, isLoading, onUpdateMessage }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [editingMessage, setEditingMessage] = useState<{ id: string, text: string } | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSaveEdit = () => {
    if (editingMessage) {
        onUpdateMessage(editingMessage.id, editingMessage.text);
        setEditingMessage(null);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto">
      <div className="flex-grow overflow-y-auto pr-4 space-y-6">
        {messages.map((msg, index) => (
          <div key={msg.id} className={`flex items-start gap-4 animate-fade-in ${msg.role === 'user' ? 'justify-end' : ''}`}>
            {msg.role === 'model' && <SpideyLogo />}
            
            <div className={`rounded-2xl max-w-xl group relative ${msg.role === 'user' ? '' : 'bg-[#1e1f20]'}`}>
                {msg.imagePreview && (
                    <img src={msg.imagePreview} alt="User upload" className="rounded-t-lg mb-2 max-h-64" />
                )}
                
                {editingMessage?.id === msg.id ? (
                    <div className="p-2">
                        <textarea
                            value={editingMessage.text}
                            onChange={(e) => setEditingMessage({ ...editingMessage, text: e.target.value })}
                            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-white resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
                            rows={Math.max(3, editingMessage.text.split('\n').length)}
                            autoFocus
                        />
                        <div className="flex justify-end gap-2 mt-2">
                            <button onClick={() => setEditingMessage(null)} className="p-2 rounded-full bg-zinc-700 hover:bg-zinc-600 text-white"><X size={16} /></button>
                            <button onClick={handleSaveEdit} className="p-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white"><Check size={16} /></button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className={msg.role === 'user' ? 'p-1' : 'p-4'}>
                            <p className="whitespace-pre-wrap">{msg.text}{isLoading && msg.role === 'model' && index === messages.length - 1 && <BlinkingCursor />}</p>
                        </div>
                        {msg.groundingChunks && msg.groundingChunks.length > 0 && <div className="p-4 pt-0"><GroundingInfo chunks={msg.groundingChunks} /></div>}
                        
                        {msg.role === 'user' && !isLoading && (
                            <button 
                                onClick={() => setEditingMessage({ id: msg.id, text: msg.text })}
                                className="absolute top-1/2 -left-2 -translate-x-full -translate-y-1/2 p-1.5 rounded-full bg-zinc-700/80 text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                                title="Edit message"
                            >
                                <Pencil size={14} />
                            </button>
                        )}
                    </>
                )}
            </div>

            {msg.role === 'user' && (
                <div className="w-8 h-8 bg-zinc-700 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-zinc-300" />
                </div>
            )}
          </div>
        ))}
        {isLoading && messages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex items-start gap-4 animate-fade-in">
            <SpideyLogo />
            <div className="p-4 rounded-2xl bg-[#1e1f20] flex items-center">
              <BlinkingCursor />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <style>{`
        @keyframes fade-in {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
            animation: fade-in 0.3s ease-out forwards;
        }
        @keyframes pulse {
            50% { opacity: 0; }
        }
        .animate-pulse {
             animation: pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};
