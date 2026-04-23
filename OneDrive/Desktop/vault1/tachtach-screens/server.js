import { createApp } from './src/server/app.js';
import { ensureDataDir } from './src/server/storage.js';

const PORT = process.env.PORT || 3000;

await ensureDataDir();
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TachTach-Screens running on http://0.0.0.0:${PORT}`);
  console.log(`  Kiosk:  http://localhost:${PORT}/screen`);
  console.log(`  Admin:  http://localhost:${PORT}/admin`);
});
