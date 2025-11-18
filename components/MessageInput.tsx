
import React, { useState, useEffect, useCallback } from 'react';
import { Send, Paperclip, X, MapPin, Search } from 'lucide-react';
import { useGeolocation } from '../hooks/useGeolocation';
import { analyzeQueryForTools } from '../services/geminiService';

interface MessageInputProps {
  onSendMessage: (
    message: string,
    image: { data: string; mimeType: string } | null,
    useSearch: boolean,
    useMaps: boolean,
    location?: { latitude: number, longitude: number }
  ) => void;
  isLoading: boolean;
}

const debounce = <F extends (...args: any[]) => any>(func: F, waitFor: number) => {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<F>) => {
    if (timeout !== null) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), waitFor);
  };
};

export const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [image, setImage] = useState<{ data: string; mimeType: string; } | null>(null);
  const [useSearch, setUseSearch] = useState(false);
  const [useMaps, setUseMaps] = useState(false);
  const [toolSuggestions, setToolSuggestions] = useState({ search: false, maps: false });

  const { data: location } = useGeolocation();
  
  const analyzeQuery = useCallback(
    debounce(async (query: string) => {
      const suggestions = await analyzeQueryForTools(query);
      setToolSuggestions({ search: suggestions.useSearch, maps: suggestions.useMaps });
    }, 500),
    []
  );

  useEffect(() => {
    analyzeQuery(input);
  }, [input, analyzeQuery]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
          const base64Data = reader.result as string;
          setImage({ data: base64Data, mimeType: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || (!input.trim() && !image)) return;
    
    onSendMessage(input, image, useSearch, useMaps, location ?? undefined);

    setInput('');
    removeImage();
    setUseSearch(false);
    setUseMaps(false);
    setToolSuggestions({ search: false, maps: false });
  };

  return (
    <div className="w-full max-w-4xl mx-auto relative">
      <form onSubmit={handleSubmit} className="relative">
        {image && (
          <div className="absolute bottom-full mb-2 bg-[#2a2b2e] p-2 rounded-lg animate-fade-in-up">
            <img src={image.data} alt="Preview" className="h-20 w-20 object-cover rounded" />
            <button type="button" onClick={removeImage} className="absolute -top-2 -right-2 bg-black/50 rounded-full p-1 text-white">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex items-center bg-[#1e1f20] rounded-full p-2.5 shadow-lg">
          <label htmlFor="file-upload" className="p-2 text-zinc-400 hover:text-white cursor-pointer transition-colors">
              <Paperclip size={20} />
          </label>
          <input id="file-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message SrisanthAi-Flash..."
            className="flex-grow bg-transparent focus:outline-none px-2 text-white placeholder-zinc-500"
            disabled={isLoading}
          />
          <div className="flex items-center space-x-1">
            {toolSuggestions.search && (
              <button type="button" onClick={() => setUseSearch(!useSearch)} className={`p-2 rounded-full transition-all animate-fade-in ${useSearch ? 'bg-blue-500/50 text-white' : 'text-zinc-400 hover:text-white'}`} title="Use Google Search">
                <Search size={20} />
              </button>
            )}
            {toolSuggestions.maps && (
              <button type="button" onClick={() => setUseMaps(!useMaps)} className={`p-2 rounded-full transition-all animate-fade-in ${useMaps ? 'bg-blue-500/50 text-white' : 'text-zinc-400 hover:text-white'}`} title="Use Google Maps">
                <MapPin size={20} />
              </button>
            )}
            <button type="submit" disabled={isLoading || (!input.trim() && !image)} className="p-2 rounded-full bg-zinc-700 text-white hover:bg-zinc-600 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed transition-colors">
              <Send size={20} />
            </button>
          </div>
        </div>
      </form>
      <style>{`
        @keyframes fade-in {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
            animation: fade-in 0.2s ease-out forwards;
        }
         @keyframes fade-in-up {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
            animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};
