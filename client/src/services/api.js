import axios from 'axios';
import { API_URL } from '../utils/constants.js';

export const TOKEN_KEY = 'krikbuzz_token';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = 'Something went wrong.') {
  return err?.response?.data?.error?.message || fallback;
}
