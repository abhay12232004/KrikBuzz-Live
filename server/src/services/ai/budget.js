import { AiUsage } from '../../models/AiUsage.js';

function todayKey(task) {
  const date = new Date().toISOString().slice(0, 10);
  return `${date}:${task}`;
}

export async function recordAiCall(task) {
  try {
    const id = todayKey(task);
    const doc = await AiUsage.findOneAndUpdate(
      { _id: id },
      { $inc: { calls: 1 } },
      { upsert: true, new: true }
    ).lean();
    return doc?.calls || 1;
  } catch {
    return 0;
  }
}

export async function getAiCallsToday(task = null) {
  try {
    const date = new Date().toISOString().slice(0, 10);
    if (task) {
      const doc = await AiUsage.findById(`${date}:${task}`).lean();
      return doc?.calls || 0;
    }
    const docs = await AiUsage.find({ _id: { $regex: `^${date}:` } }).lean();
    return docs.reduce((sum, d) => sum + (d.calls || 0), 0);
  } catch {
    return 0;
  }
}
