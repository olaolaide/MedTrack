/**
 * One-time importer: UKHospitalData.csv -> MongoDB (collection: PatientData).
 * Run with: npm run seed
 *
 * Drops the collection first so re-running gives a clean slate.
 */
import {connectDB, disconnectDB} from '../config/database.js';
import {CSV_PATH, resetPatientsFromCsv} from './seedHelper.js';

async function seed() {
  console.log('[data] reading', CSV_PATH);
  await connectDB();
  const count = await resetPatientsFromCsv();
  console.log(`[seed] inserted ${count} patients into PatientData`);
  await disconnectDB();
  process.exit(0);
}

seed().catch((err) => {
  console.error('[data] failed:', err);
  process.exit(1);
});
