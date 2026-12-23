const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  const configuredUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skilllink';
  const allowFallback = process.env.USE_EMBEDDED_MONGO_FALLBACK !== 'false';

  try {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: allowFallback ? 2500 : 10000,
    });
    console.log(`MongoDB connected: ${configuredUri}`);
    return { uri: configuredUri, mode: 'external' };
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }
    console.warn(
      `External MongoDB not reachable at ${configuredUri}. Starting local embedded MongoDB...`
    );
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  const dbPath = path.resolve(__dirname, '../../.mongodb-data');
  fs.mkdirSync(dbPath, { recursive: true });

  try {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'skilllink',
        dbPath,
        storageEngine: 'wiredTiger',
        launchTimeout: 30000,
      },
    });
  } catch (persistErr) {
    console.warn('Persistent embedded MongoDB startup fallback to ephemeral:', persistErr.message);
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'skilllink', launchTimeout: 30000 },
    });
  }

  const uri = memoryServer.getUri('skilllink');
  await mongoose.connect(uri);
  console.log(`Embedded MongoDB started and connected: ${uri}`);
  return { uri, mode: 'embedded' };
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
