export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4000';
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'contact@example.com';

export const BUCKETS = ['0-5', '6-10', '11+'];
export const CHAT_MAX_LENGTH = 280;
export const ASK_MAX_LENGTH = 200;
export const MAX_FEED_ROWS = 120;
export const DEMO_MATCH_ID = 'demo';

export const ASK_SUGGESTIONS = [
  'Who is the top scorer?',
  'What is the run rate?',
  'Who took the most wickets?'
];
