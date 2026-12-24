import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { CommentaryCache } from '../../models/CommentaryCache.js';
import { callGroqJson, hasGroqKey } from './groqClient.js';
import { getAiCallsToday } from './budget.js';
import { buildTemplateCommentary } from './templates.js';
import { getAllPlayerNames } from '../../config/teams.js';

const SYSTEM_PROMPT = [
  'You write one line of cricket commentary for each delivery in the input JSON.',
  'Use only the fields given. Do not describe shot direction, field positions, ball speed,',
  'crowd, weather, or the score. Do not add names or numbers that are not in the input.',
  'Each line: at most 18 words, plain English, no emoji, no dashes as punctuation.',
  'Return JSON {"lines":[{"ref":<number>,"text":<string>}]}.'
].join('\n');

const ALL_PLAYERS = getAllPlayerNames();
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

export function buildFacts(ball) {
  return {
    ref: ball.seq,
    batter: ball.strikerName,
    bowler: ball.bowlerName,
    batRuns: ball.runs?.bat ?? 0,
    extraType: ball.extraType ?? null,
    extraRuns: ball.runs?.extras ?? 0,
    wicketType: ball.wicket?.type ?? null,
    playerOut: ball.wicket?.playerOutName ?? null,
    freeHit: Boolean(ball.isFreeHit)
  };
}

export function hashFacts(facts) {
  const { ref: _ref, ...withoutRef } = facts;
  return crypto.createHash('sha256').update(JSON.stringify(withoutRef)).digest('hex');
}

function validateLine(text, facts) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (trimmed.length < 1 || trimmed.length > 160) return false;
  if (EMOJI_RE.test(trimmed)) return false;

  // Every digit sequence in the text must appear in the ball's facts
  const allowedDigits = new Set();
  for (const val of [facts.batRuns, facts.extraRuns]) {
    if (typeof val === 'number') allowedDigits.add(String(val));
  }
  const nums = trimmed.match(/\d+/g) || [];
  for (const n of nums) {
    if (!allowedDigits.has(n)) return false;
  }

  // No player name other than those supplied
  const allowedNames = new Set(
    [facts.batter, facts.bowler, facts.playerOut].filter(Boolean).map((s) => s.toLowerCase())
  );
  const lower = trimmed.toLowerCase();
  for (const pName of ALL_PLAYERS) {
    if (lower.includes(pName.toLowerCase()) && !allowedNames.has(pName.toLowerCase())) {
      return false;
    }
  }

  // Outcome word agreement
  if (/\bfour\b/i.test(trimmed) && facts.batRuns !== 4) return false;
  if (/\bsix\b/i.test(trimmed) && facts.batRuns !== 6) return false;
  if (/\b(wicket|out)\b/i.test(trimmed) && !facts.wicketType) return false;

  return true;
}

let rateLimitUntil = 0;

export async function generateCommentaryBatch(balls, { roomHasListeners = false } = {}) {
  const results = new Map(); // seq -> { text, source }
  const toAsk = [];

  for (const ball of balls) {
    const facts = buildFacts(ball);
    const cacheKey = hashFacts(facts);
    const cached = await CommentaryCache.findById(cacheKey).lean().catch(() => null);
    if (cached?.text && validateLine(cached.text, facts)) {
      results.set(ball.seq, { text: cached.text, source: 'cache' });
    } else {
      toAsk.push({ ball, facts, cacheKey });
    }
  }

  if (toAsk.length === 0) return results;

  const canCallAi =
    env.aiCommentaryEnabled &&
    hasGroqKey() &&
    Date.now() >= rateLimitUntil &&
    (roomHasListeners || Boolean(env.redisUrl));

  if (canCallAi) {
    const callsToday = await getAiCallsToday('commentary');
    if (callsToday < env.aiCommentaryDailyCallCap) {
      try {
        const input = toAsk.map((t) => t.facts);
        const { content } = await callGroqJson({
          task: 'commentary',
          model: env.groqCommentaryModel,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: JSON.stringify(input) }
          ],
          temperature: 0.6,
          maxCompletionTokens: 700
        });
        const parsed = JSON.parse(content);
        const lines = Array.isArray(parsed?.lines) ? parsed.lines : [];
        const byRef = new Map(lines.map((l) => [Number(l.ref), l.text]));

        for (const item of toAsk) {
          const text = byRef.get(item.facts.ref);
          if (text && validateLine(text, item.facts)) {
            const clean = text.trim();
            results.set(item.ball.seq, { text: clean, source: 'ai' });
            CommentaryCache.updateOne(
              { _id: item.cacheKey },
              { $set: { text: clean } },
              { upsert: true }
            ).catch(() => {});
          }
        }
      } catch (err) {
        if (err?.status === 429) {
          const waitSec = err.retryAfter || 30;
          rateLimitUntil = Date.now() + waitSec * 1000;
        }
      }
    }
  }

  // Fallback to templates for any ball not yet filled
  for (const item of toAsk) {
    if (!results.has(item.ball.seq)) {
      results.set(item.ball.seq, {
        text: buildTemplateCommentary(item.ball),
        source: 'template'
      });
    }
  }

  return results;
}
