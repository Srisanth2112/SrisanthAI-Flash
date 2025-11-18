
import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { Tabs } from './components/Tabs';
import { ChatWindow } from './components/ChatWindow';
import { ImageGenerator } from './components/ImageGenerator';
import { ImageEditor } from './components/ImageEditor';
import { VoiceAssistant } from './components/VoiceAssistant';
import { HistorySidebar } from './components/HistorySidebar';
import { LandingPage } from './components/LandingPage';
import { MessageInput } from './components/MessageInput';
import { generateTextStream, analyzeImage } from './services/geminiService';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ChatSession, ChatMessage } from './types';
import { Sparkles, MessageSquare, Image, Mic } from 'lucide-react';

const TABS = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'imageGen', label: 'Image Gen', icon: Image },
  { id: 'imageEdit', label: 'Image Edit', icon: Sparkles },
  { id: 'voice', label: 'Voice', icon: Mic },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('chat');
  const [chatHistory, setChatHistory] = useLocalStorage<ChatSession[]>('chatHistory', []);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const activeChat = useMemo(() => {
    return chatHistory.find(chat => chat.id === activeChatId) || null;
  }, [chatHistory, activeChatId]);

  const handleSelectChat = (id: string) => {
    setActiveTab('chat');
    setActiveChatId(id);
    setIsSidebarOpen(false);
  };

  const handleNewChat = () => {
    setActiveTab('chat');
    setActiveChatId(null);
    setIsSidebarOpen(false);
  };
  
  const handleDeleteChat = (id: string) => {
    setChatHistory(prev => prev.filter(chat => chat.id !== id));
    if (activeChatId === id) {
      setActiveChatId(null);
    }
  };

  const updateChatHistory = (chatId: string, message: Omit<ChatMessage, 'id'>) => {
    setChatHistory(prev => {
        const historyCopy = [...prev];
        const chatIndex = historyCopy.findIndex(c => c.id === chatId);
        if (chatIndex !== -1) {
            const currentMessages = historyCopy[chatIndex].messages;
            const lastMessage = currentMessages[currentMessages.length - 1];

            // If the last message is from the model, and the new chunk is also from the model, append.
            if (lastMessage?.role === 'model' && message.role === 'model') {
                lastMessage.text += message.text;
                if(message.groundingChunks) {
                    lastMessage.groundingChunks = (lastMessage.groundingChunks || []).concat(message.groundingChunks);
                }
            } else {
                // Otherwise, push a new message with a unique ID.
                currentMessages.push({ ...message, id: `${message.role}-${Date.now()}` });
            }
        }
        return historyCopy;
    });
  };

  const handleSendMessage = async (
    message: string,
    image: { data: string; mimeType: string } | null,
    useSearch: boolean,
    useMaps: boolean,
    location?: { latitude: number; longitude: number }
  ) => {
    if (!message.trim() && !image) return;

    setIsLoading(true);
    
    const userMessage: ChatMessage = { 
        id: `user-${Date.now()}`,
        role: 'user', 
        text: message,
        imagePreview: image?.data
    };
    let currentChatId = activeChatId;

    if (!currentChatId) {
        const newChat: ChatSession = {
            id: `chat-${Date.now()}`,
            title: message.substring(0, 40) || (image ? "Image Analysis" : "New Chat"),
            messages: [userMessage],
            timestamp: Date.now(),
        };
        setChatHistory(prev => [newChat, ...prev]);
        currentChatId = newChat.id;
        setActiveChatId(currentChatId);
    } else {
        setChatHistory(prev => {
            const historyCopy = [...prev];
            const chatIndex = historyCopy.findIndex(c => c.id === currentChatId);
            if(chatIndex !== -1) {
                historyCopy[chatIndex].messages.push(userMessage);
            }
            return historyCopy;
        });
    }

    try {
        if (image) {
            const base64 = image.data.split(',')[1];
            const prompt = message || "What do you see in this image?";
            const result = await analyzeImage(prompt, base64, image.mimeType);
            const modelResponse: Omit<ChatMessage, 'id'> = { role: 'model', text: result };
            updateChatHistory(currentChatId!, modelResponse);
        } else {
            const chatSession = chatHistory.find(c => c.id === currentChatId);
            const historyForApi = chatSession?.messages
                .slice(0, -1) 
                .map(msg => ({
                    role: msg.role,
                    parts: [{ text: msg.text }]
                })) || [];
            
            const stream = await generateTextStream(message, historyForApi, useSearch, useMaps, location);
            
            for await (const chunk of stream) {
                const text = chunk.text;
                const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
                updateChatHistory(currentChatId!, { role: 'model', text: text, groundingChunks });
            }
        }
    } catch (error) {
        console.error(error);
        const errorResponse: Omit<ChatMessage, 'id'> = { role: 'model', text: 'Sorry, something went wrong. Please try again.' };
        updateChatHistory(currentChatId!, errorResponse);
    } finally {
       setIsLoading(false);
    }
  };
  
  const handleUpdateMessage = async (chatId: string, messageId: string, newText: string) => {
    setIsLoading(true);

    let updatedMessages: ChatMessage[] = [];
    setChatHistory(prev => {
        const historyCopy = [...prev];
        const chatIndex = historyCopy.findIndex(c => c.id === chatId);
        if (chatIndex === -1) {
            setIsLoading(false);
            return prev;
        }

        const messages = historyCopy[chatIndex].messages;
        const messageIndex = messages.findIndex(m => m.id === messageId);
        if (messageIndex === -1) {
            setIsLoading(false);
            return prev;
        }
        
        updatedMessages = messages.slice(0, messageIndex + 1);
        updatedMessages[messageIndex] = { ...updatedMessages[messageIndex], text: newText };
        
        historyCopy[chatIndex].messages = updatedMessages;
        return historyCopy;
    });

    try {
        const historyForApi = updatedMessages
            .slice(0, -1)
            .map(msg => ({
                role: msg.role,
                parts: [{ text: msg.text }]
            }));
        
        const stream = await generateTextStream(newText, historyForApi, false, false, undefined);

        for await (const chunk of stream) {
            const text = chunk.text;
            const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
            updateChatHistory(chatId, { role: 'model', text: text, groundingChunks });
        }
    } catch (error) {
        console.error("Error regenerating response:", error);
        updateChatHistory(chatId, { role: 'model', text: "Sorry, I couldn't process that edit. Please try again." });
    } finally {
        setIsLoading(false);
    }
  };

  const renderMainContent = () => {
      switch (activeTab) {
        case 'imageGen':
          return <ImageGenerator />;
        case 'imageEdit':
          return <ImageEditor />;
        case 'voice':
          return <VoiceAssistant />;
        case 'chat':
        default:
          return activeChat ? (
            <ChatWindow
              key={activeChat.id}
              messages={activeChat.messages}
              isLoading={isLoading}
              onUpdateMessage={(messageId, newText) => handleUpdateMessage(activeChat.id, messageId, newText)}
            />
          ) : (
            <LandingPage />
          );
      }
  };

  return (
    <div className="flex h-screen bg-[#131314] text-[#e3e3e3] font-sans">
        <HistorySidebar
            history={chatHistory}
            activeChatId={activeChatId}
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            onSelectChat={handleSelectChat}
            onNewChat={handleNewChat}
            onDeleteChat={handleDeleteChat}
        />
        <div className="flex flex-col flex-1 h-full">
            <Header onMenuClick={() => setIsSidebarOpen(true)} />
            <Tabs tabs={TABS} activeTab={activeTab} setActiveTab={setActiveTab} />
            <div className="flex-1 flex flex-col overflow-hidden">
              <main className="flex-1 overflow-y-auto p-1 sm:p-2 md:p-6">
                  {renderMainContent()}
              </main>
              {activeTab === 'chat' && (
                  <div className="p-2 md:p-4 flex-shrink-0">
                      <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
                  </div>
              )}
            </div>
            <footer className="text-center p-2 text-xs text-gray-500 flex-shrink-0 bg-[#131314]">
              <p>Powered by K.G.Srisanth. An AI experiment.</p>
            </footer>
        </div>
    </div>
  );
};

export default App;
