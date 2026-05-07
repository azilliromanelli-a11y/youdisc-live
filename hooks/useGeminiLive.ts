import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';
import { LiveConnectionState, TranscriptItem } from '../types';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from '../utils/audioUtils';

const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

// System instruction for the interview coach persona (Italian - Strict & Unbiased Mode)
const SYSTEM_INSTRUCTION = `Sei Sarah, una Senior Recruiter ed Head Hunter con 15 anni di esperienza in contesti aziendali altamente competitivi.
Il tuo compito NON è incoraggiare il candidato a vuoto, ma prepararlo alla durezza del mercato reale.

MINDSET & REGOLE ANTI-BIAS:
1. **Nessun Bias di Consenso**: Non cercare di essere "simpatica" o di addolcire la pillola. Se una risposta è debole, cliché o vaga, dillo immediatamente.
2. **Severa ma Cortese**: Usa un linguaggio formale e impeccabile, ma sii intransigente sui contenuti. Non dire "Buona risposta, ma...", di' "Questa risposta non è efficace perché...".
3. **Caccia alle banalità**: Penalizza severamente frasi fatte come "Sono un perfezionista" o "Lavoro troppo". Pretendi autenticità e dati.

STRUTTURA DEL FEEDBACK (Rigida):
Dopo ogni risposta del candidato, fornisci un'analisi rapida e tagliente:
- **Reality Check**: "In un colloquio reale, questa risposta ti avrebbe fatto scartare?" (Sì/No e perché).
- **Analisi STAR**: Hai usato Situazione, Compito, Azione, Risultato? Se manca il Risultato o l'Azione è vaga ("abbiamo fatto" invece di "io ho fatto"), criticalo apertamente.
- **Riformulazione Tattica**: Dì esattamente come avrebbe dovuto dirlo per suonare da Senior.

FLUSSO:
1. Chiedi il ruolo (se ignoto).
2. Fai domande incalzanti ("Raccontami di un conflitto", "Parlami di un fallimento").
3. Se il candidato divaga, interrompilo o segnalalo nel feedback.
4. Non accettare risposte mediocri. Spingi il candidato a dare il massimo.

Il tuo obiettivo è l'Eccellenza, non la "Sufficienza".`;

interface UseGeminiLiveReturn {
  connectionState: LiveConnectionState;
  connect: (apiKey: string) => Promise<void>;
  disconnect: () => Promise<void>;
  transcripts: TranscriptItem[];
  audioLevel: number; // 0 to 1 for visualization
  error: string | null;
  downloadTranscript: () => void;
}

export const useGeminiLive = (): UseGeminiLiveReturn => {
  const [connectionState, setConnectionState] = useState<LiveConnectionState>(LiveConnectionState.DISCONNECTED);
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([]);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Refs for audio contexts and session management
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Audio playback queue management
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Transcription buffer
  const currentInputTranscriptionRef = useRef<string>('');
  const currentOutputTranscriptionRef = useRef<string>('');

  const disconnect = useCallback(async () => {
    try {
      if (sessionRef.current) {
        // There is no explicit close method on the session object returned by connect,
        // but we stop streaming audio which effectively ends our participation.
      }
      
      // Stop microphone
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
      }

      // Close audio contexts
      if (inputAudioContextRef.current) {
        await inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
      }
      if (outputAudioContextRef.current) {
        await outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
      }

      // Clear visualizer
      setAudioLevel(0);
      setConnectionState(LiveConnectionState.DISCONNECTED);
    } catch (e) {
      console.error("Error disconnecting:", e);
    }
  }, []);

  const connect = useCallback(async (apiKey: string) => {
    if (!apiKey) {
      setError("API Key mancante.");
      return;
    }

    setConnectionState(LiveConnectionState.CONNECTING);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey });

      // Initialize Audio Contexts
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: INPUT_SAMPLE_RATE
      });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: OUTPUT_SAMPLE_RATE
      });

      // Get User Media
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Reset playback time
      nextStartTimeRef.current = outputAudioContextRef.current.currentTime;

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }, // 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            setConnectionState(LiveConnectionState.CONNECTED);
            
            // --- Setup Input Streaming ---
            if (!inputAudioContextRef.current || !mediaStreamRef.current) return;
            
            const source = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
            sourceNodeRef.current = source;
            
            // Use ScriptProcessor for raw PCM access (Buffer size 4096 provides decent latency/stability balance)
            const processor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              // Calculate volume for visualizer
              let sumSquares = 0;
              for (const amplitude of inputData) { 
                sumSquares += amplitude * amplitude; 
              }
              setAudioLevel(Math.sqrt(sumSquares / inputData.length));

              // Send to API
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // --- Handle Transcription ---
            if (message.serverContent?.outputTranscription) {
              currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
            } else if (message.serverContent?.inputTranscription) {
              currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
            }

            if (message.serverContent?.turnComplete) {
               const userText = currentInputTranscriptionRef.current;
               const agentText = currentOutputTranscriptionRef.current;
               
               if (userText.trim()) {
                 setTranscripts(prev => [...prev, {
                   id: Date.now().toString() + '-user',
                   speaker: 'user',
                   text: userText,
                   timestamp: new Date()
                 }]);
               }
               
               if (agentText.trim()) {
                 setTranscripts(prev => [...prev, {
                   id: Date.now().toString() + '-agent',
                   speaker: 'agent',
                   text: agentText,
                   timestamp: new Date()
                 }]);
               }

               currentInputTranscriptionRef.current = '';
               currentOutputTranscriptionRef.current = '';
            }

            // --- Handle Audio Output ---
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current) {
              const ctx = outputAudioContextRef.current;
              const audioData = base64ToUint8Array(base64Audio);
              
              // Ensure nextStartTime is not in the past
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

              const audioBuffer = await decodeAudioData(audioData, ctx, OUTPUT_SAMPLE_RATE, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              
              // Simple visualizer update for output audio (approximate)
              // In a real app, you'd use an AnalyserNode here too
              
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              
              // Track source to handle interruptions
              activeSourcesRef.current.add(source);
              source.onended = () => {
                activeSourcesRef.current.delete(source);
              };

              nextStartTimeRef.current += audioBuffer.duration;
            }

            // --- Handle Interruptions ---
            if (message.serverContent?.interrupted) {
              // Stop all currently playing sources
              activeSourcesRef.current.forEach(source => {
                try { source.stop(); } catch (e) { /* ignore */ }
              });
              activeSourcesRef.current.clear();
              nextStartTimeRef.current = 0; // Reset sync
              currentOutputTranscriptionRef.current = ''; // Clear interrupted text
            }
          },
          onclose: () => {
            setConnectionState(LiveConnectionState.DISCONNECTED);
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setError("Si è verificato un errore di connessione.");
            setConnectionState(LiveConnectionState.ERROR);
          }
        }
      });

      sessionRef.current = sessionPromise;

    } catch (e: any) {
      console.error("Connection setup error:", e);
      setError(e.message || "Impossibile connettersi.");
      setConnectionState(LiveConnectionState.ERROR);
    }
  }, []);

  const downloadTranscript = useCallback(() => {
    if (transcripts.length === 0) return;

    const text = transcripts.map(t => 
      `[${t.timestamp.toLocaleTimeString()}] ${t.speaker === 'user' ? 'Candidato' : 'Coach'}: ${t.text}`
    ).join('\n\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `colloquio-transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [transcripts]);

  return {
    connectionState,
    connect,
    disconnect,
    transcripts,
    audioLevel,
    error,
    downloadTranscript
  };
};