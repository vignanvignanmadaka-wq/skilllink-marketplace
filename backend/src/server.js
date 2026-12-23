require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();
    const seedRes = await seedDatabase();
    if (seedRes.seeded) {
      console.log('Seeded SkillLink sample dataset.');
    }

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`SkillLink backend listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      console.log('Shutting down SkillLink server...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start SkillLink server:', err);
    process.exit(1);
  }
}

start();
