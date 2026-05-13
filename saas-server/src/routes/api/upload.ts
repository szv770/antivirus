import path from 'path';
import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { withTenantTx, requireTenantAdmin } from '../../middleware/tenantAuth.js';
import { db } from '../../db/index.js';
import { mediaFiles } from '../../db/schema.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image/* and video/* files are accepted'));
    }
  },
});

function getS3Client(): S3Client {
  return new S3Client({
    endpoint: process.env.R2_ENDPOINT,
    region: 'auto',
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    },
  });
}

function sanitizeFilename(name: string): string {
  // Strip path traversal: keep only the basename
  const base = path.basename(name);
  // Strip everything except alphanumeric, dash, underscore, dot; limit length
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 255);
}

// POST / — upload a file to R2 and record it in media_files
router.post(
  '/',
  requireTenantAdmin,
  upload.single('file'),
  async (req: Request, res: Response): Promise<void> => {
    const tenantId = req.tenantId!;

    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    // Validate MIME type from multer field (not just extension)
    const { mimetype, originalname, size, buffer } = req.file;
    if (!mimetype.startsWith('image/') && !mimetype.startsWith('video/')) {
      res.status(400).json({ error: 'Only image/* and video/* files are accepted' });
      return;
    }

    const r2Bucket = process.env.R2_BUCKET;
    const r2PublicUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, '');

    if (!r2Bucket || !r2PublicUrl) {
      res.status(500).json({ error: 'Storage not configured' });
      return;
    }

    const sanitized = sanitizeFilename(originalname);
    const key = `tenants/${tenantId}/${Date.now()}-${sanitized}`;

    try {
      const s3 = getS3Client();
      await s3.send(
        new PutObjectCommand({
          Bucket: r2Bucket,
          Key: key,
          Body: buffer,
          ContentType: mimetype,
          ContentLength: size,
        }),
      );
    } catch (err) {
      console.error('[upload] R2 upload failed:', err);
      res.status(502).json({ error: 'Upload to storage failed' });
      return;
    }

    const url = `${r2PublicUrl}/${key}`;

    const [file] = await withTenantTx(tenantId, async (tx) =>
      tx
        .insert(mediaFiles)
        .values({
          tenantId,
          r2Key: key,
          filename: sanitized,
          mimeType: mimetype,
          sizeBytes: size,
        })
        .returning(),
    );

    res.status(201).json({
      ok: true,
      file: {
        id: file.id,
        url,
        filename: file.filename,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
      },
    });
  },
);

export default router;
