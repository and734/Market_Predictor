import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { AnalysisView } from './components/AnalysisView';
import { AnalysisResult } from './types';
import { analyzeMarket } from './services/geminiService';
import { signIn, subscribeToAuth, subscribeToHistory, saveAnalysis } from './services/firebase';
import { User } from 'firebase/auth';
import { Search, Menu, Sparkles, LogIn } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputTicker, setInputTicker] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Auth Logic
  useEffect(() => {
    const unsubscribe = subscribeToAuth((u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // Auto-login anonymously if not logged in (simplifies UX for this demo)
  useEffect(() => {
    if (!user) {
      signIn().catch(console.error);
    }
  }, [user]);

  // History Logic
  useEffect(() => {
    if (user) {
      const unsubscribe = subscribeToHistory(user.uid, (items) => {
        setHistory(items);
      });
      return () => unsubscribe();
    } else {
      setHistory([]);
    }
  }, [user]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputTicker.trim() || !user) return;
    
    setLoading(true);
    setError(null);
    setCurrentAnalysis(null); // Clear current view while loading
    
    try {
      const { content, sources } = await analyzeMarket(inputTicker);
      
      const newAnalysis = {
        ticker: inputTicker.toUpperCase(),
        date: new Date().toISOString(),
        content,
        sources,
      };

      // Save to Firestore
      await saveAnalysis(user.uid, newAnalysis);
      
      // We don't need to manually set current analysis here if we want to rely on the sidebar update,
      // but for immediate feedback, we can construct the full object. 
      // However, Firestore `onSnapshot` is fast. 
      // Let's set it immediately for better UX, assuming success.
      setCurrentAnalysis({ ...newAnalysis, id: 'temp-id', userId: user.uid });
      setInputTicker(''); // Clear input
    } catch (err: any) {
      setError(err.message || "Si è verificato un errore durante l'analisi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectHistory = (item: AnalysisResult) => {
    setCurrentAnalysis(item);
    setError(null);
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      <Sidebar 
        history={history} 
        onSelect={handleSelectHistory} 
        selectedId={currentAnalysis?.id}
        isOpen={sidebarOpen}
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Top Bar */}
        <header className="h-16 bg-gray-800/80 backdrop-blur-md border-b border-gray-700 flex items-center justify-between px-4 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-gray-700 rounded-lg md:hidden text-gray-400 hover:text-white transition-colors"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-medium hidden sm:block opacity-80">Financial Intelligence Unit</h1>
          </div>

          {/* Search/Input Area */}
          <form onSubmit={handleAnalyze} className="flex-1 max-w-2xl mx-auto flex items-center gap-2 px-4">
             <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search size={18} className="text-gray-500" />
                </div>
                <input
                  type="text"
                  value={inputTicker}
                  onChange={(e) => setInputTicker(e.target.value)}
                  placeholder="Inserisci Ticker (es. NVDA, BTC-USD)..."
                  className="w-full bg-gray-950 border border-gray-700 text-white text-sm rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 block pl-10 p-2.5 placeholder-gray-500 transition-all"
                  disabled={loading || !user}
                />
             </div>
             <button
               type="submit"
               disabled={loading || !inputTicker.trim() || !user}
               className={`
                 flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all
                 ${loading || !inputTicker.trim() 
                   ? 'bg-gray-700 text-gray-500 cursor-not-allowed' 
                   : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20 active:scale-95'}
               `}
             >
               {loading ? (
                 <span className="animate-pulse">Analisi...</span>
               ) : (
                 <>
                   <Sparkles size={16} />
                   <span className="hidden sm:inline">Analizza</span>
                 </>
               )}
             </button>
          </form>

          <div className="flex items-center gap-4 w-20 justify-end">
             {!user && <div className="text-xs text-yellow-500 animate-pulse">Connessione...</div>}
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth relative">
          <div className="max-w-4xl mx-auto">
            <AnalysisView 
              analysis={currentAnalysis} 
              loading={loading} 
              error={error}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
