import { Match } from '../../models/Match.js';
import { InningsSummary } from '../../models/InningsSummary.js';
import { computeInningsStats } from '../statsService.js';
import { callGroqJson, hasGroqKey } from './groqClient.js';
import { env } from '../../config/env.js';
import { publish } from '../eventBus.js';
import { logInfo, logWarn } from '../../utils/logger.js';

function numbersMatch(text, facts) {
  const allowed = new Set((JSON.stringify(facts).match(/\d+/g) || []));
  const found = String(text || '').match(/\d+/g) || [];
  return found.every((n) => allowed.has(n));
}

export async function generateInningsSummary({ matchId, cycle, innings }) {
  try {
    const existing = await InningsSummary.findOne({ matchId, cycle, innings }).lean();
    if (existing) return existing;

    const match = await Match.findById(matchId).lean();
    if (!match) return null;

    const stats = await computeInningsStats(match, cycle, innings);
    if (stats.empty) return null;

    const topBatter = stats.batters[0];
    const bestBowler =
      stats.bowlers[0] && stats.bowlers[0].wickets > 0
        ? stats.bowlers[0]
        : [...stats.bowlers].sort((a, b) => a.economy - b.economy)[0];
    const turn = stats.turningPointOver;

    const templates = [
      topBatter
        ? `Top scorer: ${topBatter.name} made ${topBatter.runs} runs off ${topBatter.balls} balls.`
        : `Total posted: ${stats.runs}/${stats.wickets} in ${stats.overs} overs.`,
      bestBowler
        ? bestBowler.wickets > 0
          ? `Best bowling: ${bestBowler.name} took ${bestBowler.wickets} wickets for ${bestBowler.runs} runs.`
          : `Most economical: ${bestBowler.name} conceded ${bestBowler.runs} runs in ${bestBowler.overs} overs.`
        : `Batting side scored at ${stats.runRate} runs per over.`,
      turn
        ? `Turning point: over ${turn.over} produced ${turn.runs} runs and ${turn.wickets} wickets.`
        : `Boundary count: ${stats.fours} fours and ${stats.sixes} sixes.`
    ];

    let highlights = templates;
    let source = 'template';

    if (hasGroqKey()) {
      const facts = {
        total: `${stats.runs}/${stats.wickets}`,
        overs: stats.overs,
        topBatter: topBatter ? { name: topBatter.name, runs: topBatter.runs, balls: topBatter.balls } : null,
        bestBowler: bestBowler
          ? { name: bestBowler.name, wickets: bestBowler.wickets, runs: bestBowler.runs, overs: bestBowler.overs }
          : null,
        turningPoint: turn ? { over: turn.over, runs: turn.runs, wickets: turn.wickets } : null
      };
      try {
        const { content } = await callGroqJson({
          task: 'summary',
          model: env.groqAnswerModel,
          messages: [
            {
              role: 'system',
              content:
                'Rewrite the 3 cricket innings highlights into crisp one-line sentences using only the facts JSON. ' +
                'Return JSON {"highlights":["...","...","..."]} with exactly 3 non-empty strings. No emoji.'
            },
            { role: 'user', content: JSON.stringify({ facts, templates }) }
          ],
          temperature: 0.3,
          maxCompletionTokens: 350
        });
        const parsed = JSON.parse(content);
        if (
          Array.isArray(parsed?.highlights) &&
          parsed.highlights.length === 3 &&
          parsed.highlights.every((s) => typeof s === 'string' && s.trim().length > 0 && numbersMatch(s, facts))
        ) {
          highlights = parsed.highlights.map((s) => s.trim());
          source = 'ai';
        }
      } catch (err) {
        logWarn('Summary AI fallback to template', { message: err.message });
      }
    }

    const doc = await InningsSummary.findOneAndUpdate(
      { matchId, cycle, innings },
      { $setOnInsert: { highlights, source } },
      { upsert: true, new: true }
    ).lean();

    await publish(matchId, {
      type: 'innings_summary',
      cycle: doc.cycle,
      innings: doc.innings,
      highlights: doc.highlights,
      source: doc.source
    });
    logInfo('Innings summary saved', { matchId, cycle, innings, source: doc.source });
    return doc;
  } catch (err) {
    logWarn('generateInningsSummary failed', { message: err.message });
    return null;
  }
}
