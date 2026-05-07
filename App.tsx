import React, { useState, useEffect } from 'react';
import { useGeminiLive } from './hooks/useGeminiLive';
import { LiveConnectionState } from './types';
import AudioVisualizer from './components/AudioVisualizer';
import Transcript from './components/Transcript';

const App: React.FC = () => {
  // Initialize from localStorage to improve UX (users don't have to re-enter key on refresh)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [isKeySet, setIsKeySet] = useState(() => !!localStorage.getItem('gemini_api_key'));
  
  const { 
    connectionState, 
    connect, 
    disconnect, 
    transcripts, 
    audioLevel, 
    error,
    downloadTranscript
  } = useGeminiLive();

  const isConnected = connectionState === LiveConnectionState.CONNECTED;
  const isConnecting = connectionState === LiveConnectionState.CONNECTING;

  const handleToggleConnection = () => {
    if (isConnected) {
      disconnect();
    } else {
      connect(apiKey);
    }
  };

  const handleSetKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKey.trim().length > 10) {
        localStorage.setItem('gemini_api_key', apiKey);
        setIsKeySet(true);
    }
  };

  const handleResetKey = () => {
    setIsKeySet(false);
    setApiKey('');
    localStorage.removeItem('gemini_api_key');
  };

  const connectionStatusLabels = {
    [LiveConnectionState.DISCONNECTED]: 'Disconnesso',
    [LiveConnectionState.CONNECTING]: 'Connessione...',
    [LiveConnectionState.CONNECTED]: 'Connesso',
    [LiveConnectionState.ERROR]: 'Errore',
  };

  if (!isKeySet) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 rounded-2xl border border-slate-700 p-8 shadow-2xl">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20 mx-auto mb-6">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-white">
                  <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM8.25 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75ZM12 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75ZM15.75 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Z" clipRule="evenodd" />
              </svg>
          </div>
          
          <h1 className="text-2xl font-bold text-center mb-2">Interview Coach AI</h1>
          <p className="text-slate-400 text-center mb-8 text-sm">
            Inserisci la tua chiave API per iniziare la sessione di training.
          </p>

          <form onSubmit={handleSetKey} className="space-y-4">
            <div>
              <label htmlFor="apiKey" className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                Gemini API Key
              </label>
              <input
                id="apiKey"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>
            
            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/25"
            >
              Accedi al Training
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-700/50 text-center">
            <p className="text-xs text-slate-500 mb-2">Non hai una chiave?</p>
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-sm text-blue-400 hover:text-blue-300 font-medium flex items-center justify-center gap-1"
            >
              Ottieni una API Key gratuita qui
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path fillRule="evenodd" d="M4.25 5.5a.75.75 0 0 0-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 0 0 .75-.75v-4a.75.75 0 0 1 1.5 0v4A2.25 2.25 0 0 1 12.75 18h-8.5A2.25 2.25 0 0 1 2 15.75v-8.5A2.25 2.25 0 0 1 4.25 5h5a.75.75 0 0 1 0 1.5h-5Z" clipRule="evenodd" />
                <path fillRule="evenodd" d="M6.194 12.753a.75.75 0 0 0 1.06.053L16.5 4.44v2.81a.75.75 0 0 0 1.5 0v-4.5a.75.75 0 0 0-.75-.75h-4.5a.75.75 0 0 0 0 1.5h2.553l-9.056 8.194a.75.75 0 0 0-.053 1.06Z" clipRule="evenodd" />
              </svg>
            </a>
            <p className="text-[10px] text-slate-600 mt-4">
              La tua chiave viene salvata localmente nel tuo browser per comodità.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 p-4 bg-slate-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
               {/* Icon */}
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-white">
                  <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM8.25 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75ZM12 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75ZM15.75 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Interview Coach AI</h1>
              <p className="text-xs text-slate-400 font-medium">Basato su Gemini 2.5 Live</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             <button 
               onClick={handleResetKey}
               className="text-xs text-slate-500 hover:text-slate-300 underline decoration-slate-700"
             >
               Cambia Chiave
             </button>

             {/* Status Indicator */}
             <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-full text-xs font-medium border border-slate-700">
                <span className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500 animate-pulse' : 
                  isConnecting ? 'bg-yellow-500 animate-pulse' : 'bg-slate-500'
                }`} />
                <span className="uppercase tracking-wider opacity-80">
                  {connectionStatusLabels[connectionState]}
                </span>
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full p-4 flex flex-col md:flex-row gap-6 h-[calc(100vh-80px)]">
        
        {/* Left Panel: Controls & Visuals */}
        <div className="w-full md:w-1/3 flex flex-col gap-4 shrink-0">
          
          {/* Card: Coach Info */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 flex flex-col items-center text-center shadow-xl relative overflow-hidden">
             {/* Strict Mode Badge */}
             <div className="absolute top-4 right-4 bg-red-500/20 text-red-300 text-[10px] px-2 py-0.5 rounded border border-red-500/30 font-semibold tracking-wider uppercase">
               Modalità Severa
             </div>

            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-slate-700 to-slate-600 p-1 mb-4">
               <img 
                 src="https://picsum.photos/200/200" 
                 alt="Coach" 
                 className="w-full h-full rounded-full object-cover border-4 border-slate-800 grayscale contrast-125"
               />
            </div>
            <h2 className="text-xl font-semibold text-white">Sarah Jenkins</h2>
            <p className="text-sm text-slate-400 mb-6">Head Hunter (No Bias)</p>
            
            <div className="w-full bg-slate-900/50 rounded-xl p-4 mb-6 min-h-[100px] flex items-center justify-center border border-slate-700/50">
               <AudioVisualizer level={audioLevel} isActive={isConnected} />
            </div>

            {error && (
              <div className="mb-4 text-xs text-red-400 bg-red-900/20 p-2 rounded border border-red-900/50 w-full">
                {error}
              </div>
            )}

            <button
              onClick={handleToggleConnection}
              disabled={isConnecting}
              className={`w-full py-3.5 px-6 rounded-xl font-bold shadow-lg transition-all duration-200 flex items-center justify-center gap-2 ${
                isConnected 
                  ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/50' 
                  : 'bg-blue-600 text-white hover:bg-blue-500 hover:shadow-blue-500/25 hover:-translate-y-0.5'
              } ${isConnecting ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isConnecting ? (
                <span>Connessione...</span>
              ) : isConnected ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path fillRule="evenodd" d="M4.5 7.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-9Z" clipRule="evenodd" />
                  </svg>
                  Termina
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
                  </svg>
                  Inizia Training
                </>
              )}
            </button>
            
            <p className="text-xs text-slate-500 mt-4 px-2">
              {isConnected 
                ? "Ascolta con attenzione. Sarah non accetta risposte vaghe." 
                : "Preparati a un feedback rigoroso e onesto."}
            </p>
          </div>

          {/* Tips Card */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-2xl p-5 hidden md:block">
             <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-red-400">
                 <path fillRule="evenodd" d="M9 4.5a.75.75 0 0 1 .721.544l.813 2.846a3.75 3.75 0 0 0 2.576 2.576l2.846.813a.75.75 0 0 1 0 1.442l-2.846.813a3.75 3.75 0 0 0-2.576 2.576l-.813 2.846a.75.75 0 0 1-1.442 0l-.813-2.846a3.75 3.75 0 0 0-2.576-2.576l-2.846-.813a.75.75 0 0 1 0-1.442l2.846-.813a3.75 3.75 0 0 0 2.576-2.576l.813-2.846A.75.75 0 0 1 9 4.5ZM9 15a.75.75 0 0 1 .75.75v1.5h1.5a.75.75 0 0 1 0 1.5h-1.5v1.5a.75.75 0 0 1-1.5 0v-1.5h-1.5a.75.75 0 0 1 0-1.5h1.5v-1.5A.75.75 0 0 1 9 15Z" clipRule="evenodd" />
               </svg>
               Standard Elevati
             </h3>
             <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4">
               <li>Niente risposte generiche o cliché.</li>
               <li>Evita bias di cortesia: aspettati critiche dirette.</li>
               <li>Usa dati concreti: numeri, % e fatti.</li>
               <li>Focus sull'<strong>IO</strong>, non sul "Noi".</li>
             </ul>
          </div>
        </div>

        {/* Right Panel: Transcript */}
        <div className="flex-1 bg-slate-800/30 border border-slate-700/50 rounded-2xl flex flex-col overflow-hidden relative shadow-inner">
          <div className="absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-slate-900/10 to-transparent pointer-events-none" />
          
          <div className="flex-1 overflow-y-auto p-2">
            <Transcript items={transcripts} />
          </div>
          
          {/* Status bar at bottom of transcript */}
          <div className="bg-slate-800 border-t border-slate-700 p-3 flex justify-between items-center text-xs text-slate-500">
             <span>{transcripts.length} messaggi</span>
             
             {transcripts.length > 0 && (
                <button 
                  onClick={downloadTranscript}
                  className="flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                    <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                  </svg>
                  Scarica Trascrizione
                </button>
             )}
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;