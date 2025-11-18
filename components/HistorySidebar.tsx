import React, { useState, useMemo } from 'react';
import { ChatSession } from '../types';
import { Plus, Search, Trash2, MessageSquare } from 'lucide-react';

interface HistorySidebarProps {
  history: ChatSession[];
  activeChatId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  history,
  activeChatId,
  isOpen,
  onClose,
  onSelectChat,
  onNewChat,
  onDeleteChat,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredHistory = useMemo(() => {
    if (!searchTerm) return history;
    return history.filter(chat =>
      chat.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chat.messages.some(msg => msg.text.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [history, searchTerm]);

  return (
    <>
      <div
        className={`fixed md:static inset-y-0 left-0 z-30 w-72 bg-[#1e1f20] flex flex-col p-2 space-y-2 flex-shrink-0 transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
      >
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center p-2 rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors text-sm font-semibold"
        >
          <Plus size={16} className="mr-2" />
          New Chat
        </button>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search history..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-zinc-800 rounded-full pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <div className="flex-grow overflow-y-auto pr-1">
          <p className="px-2 py-2 text-xs font-semibold text-zinc-500">Recent</p>
          {filteredHistory.map((chat) => (
            <div
              key={chat.id}
              onClick={() => onSelectChat(chat.id)}
              className={`group flex justify-between items-center p-2 my-1 rounded-full cursor-pointer transition-colors text-sm
                ${activeChatId === chat.id ? 'bg-zinc-700 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}
            >
              <MessageSquare size={16} className="mr-2 flex-shrink-0"/>
              <span className="truncate flex-grow">{chat.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="ml-2 p-1 rounded-full text-zinc-500 hover:text-white hover:bg-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
      {isOpen && <div onClick={onClose} className="fixed inset-0 bg-black/60 z-20 md:hidden"></div>}
    </>
  );
};