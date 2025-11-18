
import React from 'react';
import { Code, Feather, Compass, BookOpen } from 'lucide-react';
import { useTypingEffect } from '../hooks/useTypingEffect';

const suggestions = [
  {
    icon: Feather,
    title: 'Write a thank-you note',
    prompt: 'Write a professional thank-you note to a recruiter after a job interview.',
  },
  {
    icon: Code,
    title: 'Explain a code snippet',
    prompt: 'Explain this Python code snippet: `print([i for i in range(10) if i % 2 == 0])`',
  },
  {
    icon: Compass,
    title: 'Plan a trip',
    prompt: 'I want to plan a 3-day trip to New York City. Can you suggest an itinerary?',
  },
  {
    icon: BookOpen,
    title: 'Summarize a topic',
    prompt: 'Summarize the main causes of World War I in a few paragraphs.',
  },
];


export const LandingPage: React.FC = () => {
  const { displayText, isFinished } = useTypingEffect(
    "Hello,\nHow can I help you today?", 
    1500
  );
  
  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto justify-between p-4">
        <div>
            <div style={{minHeight: '100px'}}>
                <h1 className="text-5xl font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-br from-zinc-200 to-zinc-500 mb-4 whitespace-pre-wrap">
                    {displayText}
                    {!isFinished && <span className="inline-block w-[3px] h-12 bg-zinc-400 animate-pulse ml-1"></span>}
                </h1>
            </div>
            <div className={`transition-opacity duration-1000 ${isFinished ? 'opacity-100' : 'opacity-0'}`}>
                <p className="text-zinc-400">This AI was created by ;- K.G.Srisanth</p>
            </div>
        </div>
      
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            {suggestions.map((item, index) => (
            <div
                key={index}
                className="bg-[#1e1f20] p-4 rounded-xl relative"
            >
                <p className="text-zinc-300">{item.title}</p>
                <div className="absolute bottom-3 right-3 bg-zinc-700 p-2 rounded-full">
                    <item.icon size={20} className="text-zinc-300" />
                </div>
            </div>
            ))}
        </div>
    </div>
  );
};
