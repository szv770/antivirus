import { readFile, writeFile, rename, copyFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(PROJECT_ROOT, 'data');

/**
 * Ensure the data/ and data/uploads/ directories exist.
 */
export async function ensureDataDir() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(path.join(DATA_DIR, 'uploads'), { recursive: true });
}

/**
 * Read and parse a JSON file from the data/ directory.
 * @param {string} filename — file name relative to data/
 * @returns {Promise<any|null>} parsed JSON, or null if the file doesn't exist
 */
export async function readJSON(filename) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/**
 * Atomically write JSON to a file in the data/ directory.
 * Before overwriting, copies the existing file to {filename}.bak.
 * Writes to a .tmp file first, then renames for crash safety.
 * @param {string} filename — file name relative to data/
 * @param {any} data — value to JSON-serialize
 */
export async function writeJSON(filename, data) {
  await ensureDataDir();

  const filePath = path.join(DATA_DIR, filename);
  const tmpPath = filePath + '.tmp';
  const bakPath = filePath + '.bak';

  // Back up the existing file if it exists
  if (existsSync(filePath)) {
    await copyFile(filePath, bakPath);
  }

  // Write to temp file, then atomically rename
  await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await rename(tmpPath, filePath);
}
