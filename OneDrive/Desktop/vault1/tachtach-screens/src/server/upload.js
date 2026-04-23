import multer from 'multer';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdir, unlink, readdir } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../data/uploads');

await mkdir(UPLOAD_DIR, { recursive: true });

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
  },
});

export async function processImage(buffer, mimetype) {
  const id = uuidv4();
  const ext = mimetype === 'image/png' ? 'png' : mimetype === 'image/webp' ? 'webp' : 'jpg';
  const image = sharp(buffer);
  const metadata = await image.metadata();
  const { dominant } = await image.stats();
  const dominantColor = `rgb(${dominant.r},${dominant.g},${dominant.b})`;

  const filename = `${id}.${ext}`;
  await sharp(buffer)
    .resize(1920, 1080, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toFile(path.join(UPLOAD_DIR, filename));

  const blurFilename = `${id}-blur.jpg`;
  await sharp(buffer)
    .resize(64, 36, { fit: 'cover' })
    .blur(8)
    .jpeg({ quality: 60 })
    .toFile(path.join(UPLOAD_DIR, blurFilename));

  return { id, filename, blurFilename, width: metadata.width, height: metadata.height, dominantColor };
}

export async function deleteImage(id) {
  const files = await readdir(UPLOAD_DIR);
  for (const file of files) {
    if (file.startsWith(id)) {
      await unlink(path.join(UPLOAD_DIR, file)).catch(() => {});
    }
  }
}
