import { Language } from './i18n';

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isAgent?: boolean;
  isAgentic?: boolean;
  attachments?: { data: string, mimeType: string, preview: string }[];
  functionCalls?: any[];
  functionResponses?: any[];
}

export interface QuickAction {
  id: string;
  title: string;
  query: string;
  icon?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  timestamp: Date;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Notification {
  id: string;
  type: 'error' | 'success' | 'info';
  message: string;
  duration: number;
}

export type FieldStatus = string;

export interface FieldActivity {
  id: string;
  date: string;
  type: string;
  description: string;
}

export interface Field {
  id: string;
  name: string;
  crop: string;
  area: number; // in hectares
  latitude: number;
  longitude: number;
  polygon?: [number, number][]; // Array of [lat, lng] coordinates
  notes?: string;
  costs?: { type: string; amount: number; date: string }[];
  status?: FieldStatus;
  elevation?: number;
  activities?: FieldActivity[];
}

export interface ApiKey {
  id: string;
  name: string;
  value: string;
}

export type ViewType = 'chat' | 'map';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}
