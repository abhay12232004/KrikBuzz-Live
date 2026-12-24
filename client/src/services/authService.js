import { api } from './api.js';

export async function signupApi({ name, email, password }) {
  const { data } = await api.post('/api/auth/signup', { name, email, password });
  return data;
}

export async function loginApi({ email, password }) {
  const { data } = await api.post('/api/auth/login', { email, password });
  return data;
}

export async function fetchMeApi() {
  const { data } = await api.get('/api/me');
  return data;
}

export async function fetchMyAchievementsApi() {
  const { data } = await api.get('/api/me/achievements');
  return data;
}

export async function issueWsTicketApi() {
  const { data } = await api.post('/api/ws-ticket');
  return data;
}
