import { MongoClient } from 'mongodb';
import { CROP_CATALOG, createSeedDatabase } from './seedData.js';

const COLLECTION_SPECS = [
  {
    name: 'accounts',
    seedKey: 'accounts',
    required: ['id', 'name', 'email', 'role'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { email: 1 }, unique: true },
      { key: { phone: 1 } },
    ],
  },
  {
    name: 'farmer_crops',
    seedKey: 'farmerCrops',
    required: ['id', 'cropId', 'name', 'quantity', 'price'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { cropId: 1 } },
      { key: { status: 1 } },
    ],
  },
  {
    name: 'marketplace_supply',
    seedKey: 'marketplaceSupply',
    required: ['id', 'cropId', 'name', 'quantity', 'price'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { cropId: 1 } },
      { key: { category: 1 } },
    ],
  },
  {
    name: 'orders',
    seedKey: 'orders',
    required: ['id', 'cropId', 'quantity', 'totalAmount', 'status'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { cropId: 1 } },
      { key: { status: 1 } },
      { key: { buyerName: 1 } },
    ],
  },
  {
    name: 'deliveries',
    seedKey: 'deliveries',
    required: ['id', 'cropId', 'quantity', 'orderId', 'status'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { orderId: 1 } },
      { key: { status: 1 } },
    ],
  },
  {
    name: 'inventory',
    seedKey: 'inventory',
    required: ['id', 'cropId', 'cropName', 'quantity'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { cropId: 1 } },
    ],
  },
  {
    name: 'admin_users',
    seedKey: 'adminUsers',
    required: ['id', 'name', 'role'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { role: 1 } },
    ],
  },
  {
    name: 'translation_history',
    seedKey: 'translationHistory',
    required: ['id', 'sourceText', 'translatedText', 'targetLang'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { starred: 1 } },
      { key: { targetLang: 1 } },
    ],
  },
  {
    name: 'crop_catalog',
    seedKey: null,
    required: ['id', 'name', 'category', 'avgPrice'],
    indexes: [
      { key: { id: 1 }, unique: true },
      { key: { category: 1 } },
    ],
  },
];

let client = null;
let dbInstance = null;
let syncChain = Promise.resolve();

function buildValidator(requiredFields) {
  return {
    $jsonSchema: {
      bsonType: 'object',
      required: requiredFields,
    },
  };
}

function getSeedDocsForSpec(spec, seedData) {
  if (spec.name === 'crop_catalog') {
    return CROP_CATALOG.map((item) => ({ ...item }));
  }
  return Array.isArray(seedData[spec.seedKey]) ? seedData[spec.seedKey] : [];
}

/**
 * Ensures all MongoDB collections, JSON schema validators, and indexes exist.
 */
export async function ensureMongoSchemaAndSeed(db) {
  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = new Set(existing.map((c) => c.name));
  const seed = createSeedDatabase();

  for (const spec of COLLECTION_SPECS) {
    const validator = buildValidator(spec.required);
    if (!existingNames.has(spec.name)) {
      await db.createCollection(spec.name, {
        validator,
        validationLevel: 'moderate',
      });
    } else {
      await db
        .command({
          collMod: spec.name,
          validator,
          validationLevel: 'moderate',
        })
        .catch(() => {});
    }

    const col = db.collection(spec.name);
    for (const idx of spec.indexes) {
      await col.createIndex(idx.key, { unique: Boolean(idx.unique) }).catch(() => {});
    }

    const count = await col.countDocuments();
    if (count === 0) {
      const docs = getSeedDocsForSpec(spec, seed);
      if (docs.length > 0) {
        await col.insertMany(docs.map((d) => ({ ...d })));
      }
    }
  }
}

/**
 * Connects to MongoDB Atlas using `MONGODB_URI` and initializes collections/indexes.
 */
export async function connectMongo() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes('your_')) {
    return null;
  }
  if (dbInstance) return dbInstance;

  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'panta_setu';
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  dbInstance = client.db(dbName);
  await ensureMongoSchemaAndSeed(dbInstance);
  return dbInstance;
}

export async function closeMongo() {
  if (client) {
    await client.close().catch(() => {});
    client = null;
    dbInstance = null;
  }
}

/**
 * Reads all stateful Panta Setu collections from MongoDB into app state shape.
 */
export async function loadAllFromMongo() {
  if (!dbInstance) return null;
  const result = {};
  for (const spec of COLLECTION_SPECS) {
    if (!spec.seedKey) continue;
    result[spec.seedKey] = await dbInstance
      .collection(spec.name)
      .find({}, { projection: { _id: 0 } })
      .toArray();
  }
  return result;
}

/**
 * Replaces stateful collection contents cleanly inside a serialized write queue.
 */
export function syncDataToMongo(data) {
  if (!dbInstance) return Promise.resolve(false);
  syncChain = syncChain
    .then(async () => {
      for (const spec of COLLECTION_SPECS) {
        if (!spec.seedKey || !Array.isArray(data[spec.seedKey])) continue;
        const col = dbInstance.collection(spec.name);
        const docs = data[spec.seedKey].map((d) => ({ ...d }));
        await col.deleteMany({});
        if (docs.length > 0) {
          await col.insertMany(docs);
        }
      }
      return true;
    })
    .catch((err) => {
      console.error('[MongoDB Sync Error]', err?.message || err);
      return false;
    });
  return syncChain;
}

/**
 * Restores all MongoDB collections (including crop_catalog) to clean seed defaults.
 */
export async function resetMongoData() {
  if (!dbInstance) return false;
  const seed = createSeedDatabase();
  for (const spec of COLLECTION_SPECS) {
    const col = dbInstance.collection(spec.name);
    const docs = getSeedDocsForSpec(spec, seed).map((d) => ({ ...d }));
    await col.deleteMany({});
    if (docs.length > 0) {
      await col.insertMany(docs);
    }
  }
  return true;
}

/**
 * Returns live MongoDB connection health, database name, and per-collection counts/indexes.
 */
export async function getMongoSummary() {
  if (!dbInstance) {
    return {
      connected: false,
      dbName: process.env.MONGODB_DB_NAME?.trim() || 'panta_setu',
      collections: [],
    };
  }
  const collections = [];
  for (const spec of COLLECTION_SPECS) {
    const col = dbInstance.collection(spec.name);
    const count = await col.countDocuments();
    const indexList = await col.indexes();
    collections.push({
      name: spec.name,
      count,
      indexes: indexList.map((i) => i.name),
    });
  }
  return {
    connected: true,
    dbName: dbInstance.databaseName,
    collections,
  };
}
