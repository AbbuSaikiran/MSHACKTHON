import { loadRootEnv } from './env.js';
import { closeMongo, connectMongo, getMongoSummary } from './mongo.js';

loadRootEnv();

async function main() {
  const db = await connectMongo();
  if (!db) {
    console.error('MONGODB_URI is missing or invalid in .env');
    process.exit(1);
  }
  const summary = await getMongoSummary();
  console.log(`Connected to MongoDB Atlas database "${summary.dbName}":`);
  for (const col of summary.collections) {
    console.log(` - ${col.name}: ${col.count} docs (indexes: ${col.indexes.join(', ')})`);
  }
  await closeMongo();
}

main().catch((err) => {
  console.error('MongoDB initialization failed:', err?.message || err);
  process.exit(1);
});
