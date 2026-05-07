import React, { useEffect, useRef } from 'react';
import { TranscriptItem } from '../types';

interface TranscriptProps {
  items: TranscriptItem[];
}

const Transcript: React.FC<TranscriptProps> = ({ items }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500 italic text-center p-4">
        La trascrizione della conversazione apparirà qui...
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      {items.map((item) => (
        <div 
          key={item.id} 
          className={`flex ${item.speaker === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div 
            className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed ${
              item.speaker === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-slate-700 text-slate-200 rounded-bl-none'
            }`}
          >
            <p>{item.text}</p>
            <span className="text-xs opacity-50 mt-1 block">
              {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};

export default Transcript;