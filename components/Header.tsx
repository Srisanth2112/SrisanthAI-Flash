import React from 'react';
import { User, Menu } from 'lucide-react';

interface HeaderProps {
    onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  return (
    <header className="py-4 px-4 md:px-6 flex-shrink-0">
      <div className="container mx-auto flex items-center justify-between max-w-5xl">
        <div className="flex items-center gap-2">
            <button onClick={onMenuClick} className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white">
                <Menu size={24} />
            </button>
            <h1 className="text-xl font-medium tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                SrisanthAi-Flash
            </h1>
        </div>
        <div className="w-8 h-8 bg-zinc-700 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-zinc-300" />
        </div>
      </div>
    </header>
  );
};