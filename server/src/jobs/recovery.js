import { PredictionWindow } from '../models/PredictionWindow.js';
import { evaluateWindow } from '../services/predictionService.js';
import { sweepPendingCommentary } from './commentaryWorker.js';
import { logWarn } from '../utils/logger.js';

let timer = null;

export async function runRecoveryPass() {
  try {
    const completeWindows = await PredictionWindow.find({ status: 'complete' }).limit(20).lean();
    for (const win of completeWindows) {
      await evaluateWindow(win);
    }
    await sweepPendingCommentary();
  } catch (err) {
    logWarn('Recovery pass failed', { message: err.message });
  }
}

export function startRecoveryJob() {
  runRecoveryPass();
  timer = setInterval(runRecoveryPass, 30_000);
}

export function stopRecoveryJob() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
