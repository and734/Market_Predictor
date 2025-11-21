import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ExternalLink, FileText, AlertCircle } from 'lucide-react';
import { AnalysisResult, Source } from '../types';

interface AnalysisViewProps {
  analysis: AnalysisResult | null;
  loading: boolean;
  error: string | null;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ analysis, loading, error }) => {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-gray-400 animate-pulse space-y-4">
        <div className="relative w-16 h-16">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-emerald-500/30 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-lg font-medium text-emerald-400">Analisi di mercato in corso...</p>
        <p className="text-sm text-gray-500">Consultazione fonti Google Search</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-red-400 bg-red-900/10 rounded-xl border border-red-900/50 p-8">
        <AlertCircle size={48} className="mb-4 opacity-80" />
        <h3 className="text-xl font-bold mb-2">Errore di Analisi</h3>
        <p className="text-center max-w-md opacity-90">{error}</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-gray-500 border-2 border-dashed border-gray-700 rounded-2xl bg-gray-800/30">
        <FileText size={48} className="mb-4 opacity-30" />
        <p className="text-lg">Inserisci un ticker per visualizzare l'analisi.</p>
        <p className="text-sm opacity-60 mt-2">Esempio: AAPL, BTC-USD, TSLA</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="bg-gray-900/50 border-b border-gray-700 p-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
            {analysis.ticker} 
            <span className="text-xs bg-emerald-900 text-emerald-300 px-2 py-1 rounded border border-emerald-700/50 normal-case tracking-normal">Market Analysis</span>
          </h2>
          <p className="text-sm text-gray-400 mt-1">Generato: {new Date(analysis.date).toLocaleString()}</p>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 md:p-8 space-y-6">
        <div className="prose prose-invert prose-emerald max-w-none">
          <ReactMarkdown
            components={{
              h1: ({node, ...props}) => <h1 className="text-2xl font-bold text-emerald-400 mb-4 pb-2 border-b border-gray-700" {...props} />,
              h2: ({node, ...props}) => <h2 className="text-xl font-semibold text-white mt-6 mb-3" {...props} />,
              strong: ({node, ...props}) => <strong className="text-emerald-300 font-bold" {...props} />,
              ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-2 my-4 text-gray-300" {...props} />,
              li: ({node, ...props}) => <li className="pl-1" {...props} />,
              p: ({node, ...props}) => <p className="leading-relaxed text-gray-300 mb-4" {...props} />,
            }}
          >
            {analysis.content}
          </ReactMarkdown>
        </div>

        {/* Sources */}
        {analysis.sources.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-700">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <ExternalLink size={14} />
              Fonti Verificate (Google Search)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.sources.map((source, index) => (
                <a 
                  key={index} 
                  href={source.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-900/50 border border-gray-700 hover:bg-gray-700 hover:border-emerald-500/50 transition-all group"
                >
                  <div className="w-8 h-8 rounded bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-500 group-hover:text-emerald-400 group-hover:bg-gray-900 transition-colors">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-300 truncate group-hover:text-white">{source.title}</p>
                    <p className="text-xs text-gray-500 truncate opacity-60">{new URL(source.uri).hostname}</p>
                  </div>
                  <ExternalLink size={14} className="text-gray-600 group-hover:text-emerald-400 opacity-0 group-hover:opacity-100 transition-all" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
