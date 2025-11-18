import React from 'react';
import { LucideProps } from 'lucide-react';

interface Tab {
  id: string;
  label: string;
  icon: React.ComponentType<LucideProps>;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  setActiveTab: (id: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, setActiveTab }) => {
  return (
    <div className="flex-shrink-0 px-2 sm:px-4">
      <nav className="flex justify-center space-x-2 sm:space-x-4" aria-label="Tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`${
              activeTab === tab.id
                ? 'bg-zinc-700/50 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
            } group flex items-center py-2 px-4 rounded-full font-medium text-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            <tab.icon className="mr-2 h-5 w-5" aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};