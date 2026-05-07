export interface AudioConfig {
  inputSampleRate: number;
  outputSampleRate: number;
}

export enum LiveConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
}

export interface TranscriptItem {
  id: string;
  speaker: 'user' | 'agent';
  text: string;
  timestamp: Date;
}
