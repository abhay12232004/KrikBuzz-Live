import { SimulatorLease } from '../models/SimulatorLease.js';
import { env } from '../config/env.js';
import { DEMO_MATCH_ID, LEASE_TTL_MS } from '../config/constants.js';

let holdingLease = false;

export function isLeaseHolder() {
  return holdingLease;
}

export async function tryAcquireOrRenewLease() {
  if (!env.simulatorEnabled) {
    holdingLease = false;
    return false;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + LEASE_TTL_MS);

  try {
    const doc = await SimulatorLease.findOneAndUpdate(
      {
        _id: DEMO_MATCH_ID,
        $or: [{ owner: env.instanceId }, { expiresAt: { $lt: now } }]
      },
      { $set: { owner: env.instanceId, expiresAt } },
      { upsert: true, new: true }
    ).lean();

    holdingLease = Boolean(doc && doc.owner === env.instanceId);
    return holdingLease;
  } catch (err) {
    if (err && err.code === 11000) {
      holdingLease = false;
      return false;
    }
    holdingLease = false;
    return false;
  }
}

export async function releaseLease() {
  if (!holdingLease) return;
  holdingLease = false;
  try {
    await SimulatorLease.deleteOne({ _id: DEMO_MATCH_ID, owner: env.instanceId });
  } catch {
    // ignore
  }
}
