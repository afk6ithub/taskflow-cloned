const createApp = require('./app');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3000;

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const app = createApp();

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║                                               ║
  ║   🚀 TaskFlow Server is running!              ║
  ║                                               ║
  ║   Local:  http://localhost:${PORT}               ║
  ║                                               ║
  ║   Test Commands:                               ║
  ║   npm run test:unit         (Unit tests)       ║
  ║   npm run test:integration  (Integration)      ║
  ║   npm run test:functional   (E2E / Playwright) ║
  ║   npm test                  (All Jest tests)   ║
  ║                                               ║
  ╚═══════════════════════════════════════════════╝
  `);
});

