import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkBlocklist } from '../src/services/ai/moderation.js';
import { buildTemplateCommentary } from '../src/services/ai/templates.js';

describe('offline AI helpers', () => {
  it('blocks abusive terms including leetspeak swaps', () => {
    assert.equal(checkBlocklist('you are an idiot').abusive, true);
    assert.equal(checkBlocklist('you are a 1d10t').abusive, true);
    assert.equal(checkBlocklist('poor shot, bowl him out').abusive, false);
    assert.equal(checkBlocklist('what a great boundary').abusive, false);
  });

  it('generates template commentary deterministically by seq', () => {
    const fourBall = {
      seq: 3,
      strikerName: 'Arjun Rao',
      bowlerName: 'Kabir Sen',
      runs: { bat: 4, extras: 0, total: 4 },
      extraType: null,
      wicket: null
    };
    const line = buildTemplateCommentary(fourBall);
    assert.ok(line.includes('Arjun Rao'));
    assert.ok(line.includes('Kabir Sen'));
    assert.match(line, /four/i);

    const wicketBall = {
      seq: 4,
      strikerName: 'Arjun Rao',
      bowlerName: 'Kabir Sen',
      runs: { bat: 0, extras: 0, total: 0 },
      extraType: null,
      wicket: { type: 'bowled', playerOutName: 'Arjun Rao' }
    };
    const wLine = buildTemplateCommentary(wicketBall);
    assert.ok(wLine.includes('Arjun Rao'));
    assert.match(wLine, /bowled/i);
  });
});
