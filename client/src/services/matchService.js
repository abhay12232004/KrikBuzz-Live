import { api } from './api.js';

export async function listMatchesApi() {
  const { data } = await api.get('/api/matches');
  return data;
}

export async function getMatchApi(id) {
  const { data } = await api.get(`/api/matches/${id}`);
  return data;
}

export async function getBallsSinceApi(id, since = 0, limit = 200) {
  const { data } = await api.get(`/api/matches/${id}/balls`, { params: { since, limit } });
  return data;
}

export async function getBallsBeforeApi(id, seq, limit = 30) {
  const { data } = await api.get(`/api/matches/${id}/balls/before`, { params: { seq, limit } });
  return data;
}

export async function getLeaderboardApi(id, limit = 50) {
  const { data } = await api.get(`/api/matches/${id}/leaderboard`, { params: { limit } });
  return data;
}

export async function submitPredictionApi(id, { innings, over, bucket }) {
  const { data } = await api.post(`/api/matches/${id}/predictions`, { innings, over, bucket });
  return data;
}

export async function getMyPredictionsApi(id) {
  const { data } = await api.get(`/api/matches/${id}/predictions/me`);
  return data;
}

export async function getChatApi(id) {
  const { data } = await api.get(`/api/matches/${id}/chat`);
  return data;
}

export async function postChatApi(id, text) {
  const { data } = await api.post(`/api/matches/${id}/chat`, { text });
  return data;
}

export async function askMatchApi(id, question) {
  const { data } = await api.post(`/api/matches/${id}/ask`, { question });
  return data;
}

export async function getSummariesApi(id) {
  const { data } = await api.get(`/api/matches/${id}/summaries`);
  return data;
}

export async function simulateApi(id, action) {
  const { data } = await api.post(`/api/matches/${id}/simulate`, { action });
  return data;
}

export async function getAdminStatusApi(id) {
  const { data } = await api.get(`/api/matches/${id}/admin-status`);
  return data;
}
