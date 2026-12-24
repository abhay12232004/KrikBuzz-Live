import Groq from 'groq-sdk';
import { env } from '../../config/env.js';
import { AI_TIMEOUT_MS } from '../../config/constants.js';
import { recordAiCall } from './budget.js';
import { logInfo, logWarn } from '../../utils/logger.js';

let client = null;

function getClient() {
  if (!env.groqApiKey) return null;
  if (!client) {
    client = new Groq({
      apiKey: env.groqApiKey,
      maxRetries: 0,
      fetch: (...args) => globalThis.fetch(...args)
    });
  }
  return client;
}

export function hasGroqKey() {
  return Boolean(env.groqApiKey);
}

/**
 * Call Groq chat completions with AbortController timeout, maxRetries: 0,
 * reasoning_effort: 'low' for gpt-oss models, and daily call counting.
 */
export async function callGroqJson({
  task,
  model,
  messages,
  temperature = 0.2,
  maxCompletionTokens = 600,
  timeoutMs = AI_TIMEOUT_MS
}) {
  const groq = getClient();
  if (!groq) {
    throw new Error('NO_GROQ_KEY');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startMs = Date.now();

  try {
    const params = {
      model,
      messages,
      temperature,
      max_completion_tokens: maxCompletionTokens,
      response_format: { type: 'json_object' }
    };
    if (String(model).includes('gpt-oss')) {
      params.reasoning_effort = 'low';
    }

    const res = await groq.chat.completions.create(params, { signal: controller.signal });
    const content = res?.choices?.[0]?.message?.content || '';
    const ms = Date.now() - startMs;
    await recordAiCall(task);
    logInfo('AI call ok', { task, model, ms });
    return { content, ms, raw: res };
  } catch (err) {
    const ms = Date.now() - startMs;
    const status = err?.status || err?.response?.status || null;
    const retryAfter = err?.headers?.['retry-after'] || err?.response?.headers?.['retry-after'] || null;
    logWarn('AI call failed', { task, model, ms, status, message: err?.message });
    const wrapped = new Error(err?.message || 'AI_CALL_FAILED');
    wrapped.status = status;
    wrapped.retryAfter = retryAfter ? Number(retryAfter) : null;
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}
