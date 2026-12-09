import 'dotenv/config';
import { db } from './db';

async function runSeed() {
  console.log('Initializing Smart Quiz Generator database...');
  await db.init();
  await db.ensureDemoSeed();
  console.log(`Seed complete! Active storage mode: ${db.getMode()}`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
