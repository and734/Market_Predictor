import React from 'react';
import { Clock, TrendingUp, ChevronRight } from 'lucide-react';
import { AnalysisResult } from '../types';

interface SidebarProps {
  history: AnalysisResult[];
  onSelect: (item: AnalysisResult) => void;
  selectedId?: string;
  isOpen: boolean;
  toggleSidebar: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ history, onSelect, selectedId, isOpen, toggleSidebar }) => {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-30
        w-72 bg-gray-800 border-r border-gray-700 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        flex flex-col h-full
      `}>
        <div className="p-6 border-b border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-400">
            <TrendingUp size={24} />
            <span className="font-bold text-xl text-white tracking-tight">Market<span className="text-emerald-400">Predictor</span></span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="flex items-center gap-2 text-gray-400 text-xs uppercase font-semibold mb-4 pl-2">
            <Clock size={14} />
            <span>Cronologia Analisi</span>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-10 px-4 text-gray-500 text-sm">
              Nessuna analisi recente.<br/>Inserisci un ticker per iniziare.
            </div>
          ) : (
            history.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onSelect(item);
                  if (window.innerWidth < 768) toggleSidebar();
                }}
                className={`
                  w-full text-left p-3 rounded-lg transition-all duration-200 group relative
                  flex items-center justify-between
                  ${selectedId === item.id 
                    ? 'bg-emerald-500/10 border border-emerald-500/50 text-white shadow-lg shadow-emerald-900/20' 
                    : 'bg-gray-750 text-gray-300 hover:bg-gray-700 hover:text-white border border-transparent'}
                `}
              >
                <div>
                  <div className="font-bold uppercase text-sm">{item.ticker}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(item.date).toLocaleDateString()} • {new Date(item.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </div>
                </div>
                {selectedId === item.id && <ChevronRight size={16} className="text-emerald-400" />}
              </button>
            ))
          )}
        </div>
        
        <div className="p-4 border-t border-gray-700 text-xs text-gray-500 text-center">
          Powered by Gemini 2.5 & Google Search
        </div>
      </div>
    </>
  );
};
