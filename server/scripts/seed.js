import bcrypt from 'bcrypt';
import { env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { DEMO_MATCH_ID } from '../src/config/constants.js';
import { TEAMS } from '../src/config/teams.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { PredictionWindow } from '../src/models/PredictionWindow.js';
import { createInningsState } from '../src/services/scoring.js';
import { logInfo } from '../src/utils/logger.js';

async function seed() {
  await connectDb();

  // 1. Seed demo match if not present
  const existingMatch = await Match.findById(DEMO_MATCH_ID);
  if (!existingMatch) {
    await Match.create({
      _id: DEMO_MATCH_ID,
      title: `${TEAMS.MUM.name} vs ${TEAMS.DEL.name}`,
      teams: [
        { code: TEAMS.MUM.code, name: TEAMS.MUM.name },
        { code: TEAMS.DEL.code, name: TEAMS.DEL.name }
      ],
      oversPerInnings: env.matchOvers,
      cycle: 1,
      innings: createInningsState({
        number: 1,
        battingTeam: TEAMS.MUM.code,
        bowlingTeam: TEAMS.DEL.code,
        target: null
      }),
      firstInningsRuns: null,
      lastSeq: 0,
      simulator: { status: 'running' }
    });
    logInfo('Seeded demo match');
  } else {
    logInfo('Demo match already exists', { lastSeq: existingMatch.lastSeq });
  }

  // Ensure initial prediction window (cycle 1, innings 1, over 1) exists
  await PredictionWindow.updateOne(
    { matchId: DEMO_MATCH_ID, cycle: 1, innings: 1, over: 1 },
    { $setOnInsert: { status: 'open', entries: 0 } },
    { upsert: true }
  );

  // 2. Seed admin account from env if provided
  if (env.adminEmail && env.adminPassword) {
    const email = env.adminEmail.toLowerCase().trim();
    const existingAdmin = await User.findOne({ email });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await User.create({
        name: 'Match Admin',
        email,
        passwordHash,
        role: 'admin'
      });
      logInfo('Seeded admin user');
    } else if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      logInfo('Updated existing user to admin role');
    } else {
      logInfo('Admin user already exists');
    }
  } else {
    logInfo('ADMIN_EMAIL or ADMIN_PASSWORD empty; skipped admin seed');
  }

  await disconnectDb();
}

seed().catch((err) => {
  console.error('[ERROR] Seed failed:', err.message);
  process.exit(1);
});
