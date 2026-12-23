require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('./seed');

async function run() {
  try {
    await connectDB();
    const force = process.argv.includes('--force');
    const result = await seedDatabase({ force });
    console.log(result);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
