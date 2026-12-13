import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

interface VerifiedAdmin {
  uid: string;
  email: string;
}

interface AuthenticatedRequest extends Request {
  adminUser?: VerifiedAdmin;
}

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const PRIMARY_ADMIN_EMAIL = 'me592308@gmail.com';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const firebaseConfig: FirebaseAppletConfig = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf-8')
) as FirebaseAppletConfig;

let cachedCerts: { certs: Record<string, string>; expiresAt: number } = {
  certs: {},
  expiresAt: 0,
};

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts.expiresAt > now && Object.keys(cachedCerts.certs).length > 0) {
    return cachedCerts.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error('Failed to fetch Firebase token verification certificates');
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCerts = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
}> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token header');
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureValid = verifier.verify(certPem, base64UrlDecode(signatureB64));
  if (!signatureValid) {
    throw new Error('Invalid token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${firebaseConfig.projectId}`;
  if (payload.aud !== firebaseConfig.projectId || payload.iss !== expectedIssuer) {
    throw new Error('Invalid token audience or issuer');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Missing subject');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (payload.iat && payload.iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified: payload.email_verified === true,
  };
}

async function isAuthorizedAdmin(uid: string, email: string, idToken: string): Promise<boolean> {
  if (email === PRIMARY_ADMIN_EMAIL) return true;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return false;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId
  )}/documents/admins/${encodeURIComponent(uid)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return res.ok;
}

async function requireVerifiedAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const idToken = match[1].trim();
  try {
    const decoded = await verifyFirebaseIdToken(idToken);
    if (!decoded.emailVerified) {
      res.status(403).json({ error: 'Verified email required' });
      return;
    }

    const allowed = await isAuthorizedAdmin(decoded.uid, decoded.email, idToken);
    if (!allowed) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }

    req.adminUser = { uid: decoded.uid, email: decoded.email };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

function getCloudinaryConfig(): CloudinaryConfig | null {
  const rawUrl = (process.env.CLOUDINARY_URL || '').trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'cloudinary:' && parsed.hostname && parsed.username && parsed.password) {
        const cloudName = parsed.hostname.trim();
        if (/^[a-zA-Z0-9_-]{2,80}$/.test(cloudName)) {
          return {
            cloudName,
            apiKey: decodeURIComponent(parsed.username),
            apiSecret: decodeURIComponent(parsed.password),
          };
        }
      }
    } catch {
      // fall through to discrete env vars
    }
  }

  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) return null;
  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(cloudName)) return null;

  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): string {
  const serialized = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
}

const ALLOWED_MEDIA_RULES: Record<
  'image' | 'video' | 'pdf',
  {
    resourceType: 'image' | 'video' | 'raw';
    folder: string;
    mimes: Set<string>;
    maxBytes: number;
  }
> = {
  image: {
    resourceType: 'image',
    folder: 'portfolio/images',
    mimes: new Set(['image/jpeg', 'image/png', 'image/webp']),
    maxBytes: 10 * 1024 * 1024,
  },
  video: {
    resourceType: 'video',
    folder: 'portfolio/videos',
    mimes: new Set(['video/mp4', 'video/webm']),
    maxBytes: 25 * 1024 * 1024,
  },
  pdf: {
    resourceType: 'raw',
    folder: 'portfolio/cv',
    mimes: new Set(['application/pdf']),
    maxBytes: 10 * 1024 * 1024,
  },
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/cloudinary/status', requireVerifiedAdmin, (_req, res) => {
    const cfg = getCloudinaryConfig();
    res.json({
      configured: Boolean(cfg),
    });
  });

  app.post(
    '/api/cloudinary/upload',
    requireVerifiedAdmin,
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf'],
      limit: '26mb',
    }),
    async (req: AuthenticatedRequest, res: Response) => {
      const cfg = getCloudinaryConfig();
      if (!cfg) {
        res.status(503).json({
          code: 'CLOUDINARY_NOT_CONFIGURED',
          error:
            'Cloudinary কনফিগার করা হয়নি। Settings → Secrets-এ CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY এবং CLOUDINARY_API_SECRET যোগ করুন।',
        });
        return;
      }

      const rawKind = String(req.headers['x-media-kind'] || '').trim().toLowerCase();
      if (rawKind !== 'image' && rawKind !== 'video' && rawKind !== 'pdf') {
        res.status(400).json({ error: 'Invalid media kind' });
        return;
      }
      const rule = ALLOWED_MEDIA_RULES[rawKind];

      const contentType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      if (!rule.mimes.has(contentType)) {
        res.status(400).json({ error: 'Unsupported media file type' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty upload payload' });
        return;
      }
      if (req.body.length > rule.maxBytes) {
        res.status(413).json({ error: 'File size exceeds allowed limit' });
        return;
      }

      const rawName = String(req.headers['x-file-name'] || 'upload')
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(0, 60);
      const baseName = rawName.replace(/\.[^.]+$/, '') || 'asset';
      const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const publicId =
        rawKind === 'pdf'
          ? `${uniqueSuffix}_${baseName}.pdf`
          : `${uniqueSuffix}_${baseName}`;

      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signCloudinaryParams(
        {
          folder: rule.folder,
          public_id: publicId,
          timestamp,
        },
        cfg.apiSecret
      );

      const form = new FormData();
      const fileBlob = new Blob([new Uint8Array(req.body)], { type: contentType });
      form.append('file', fileBlob, rawName || 'upload');
      form.append('api_key', cfg.apiKey);
      form.append('timestamp', String(timestamp));
      form.append('folder', rule.folder);
      form.append('public_id', publicId);
      form.append('signature', signature);

      try {
        const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          cfg.cloudName
        )}/${rule.resourceType}/upload`;
        const upstream = await fetch(endpoint, {
          method: 'POST',
          body: form,
        });

        const data = (await upstream.json()) as {
          secure_url?: string;
          public_id?: string;
          bytes?: number;
          error?: { message?: string };
        };

        if (!upstream.ok || !data.secure_url || !data.public_id) {
          res.status(502).json({
            error: data.error?.message || 'Cloudinary upload failed',
          });
          return;
        }

        res.json({
          url: data.secure_url,
          storagePath: `cloudinary:${rule.resourceType}:${data.public_id}`,
          publicId: data.public_id,
          resourceType: rule.resourceType,
          bytes: data.bytes ?? req.body.length,
          provider: 'cloudinary',
        });
      } catch {
        res.status(502).json({ error: 'Cloudinary network error' });
      }
    }
  );

  app.post(
    '/api/cloudinary/destroy',
    requireVerifiedAdmin,
    express.json({ limit: '16kb' }),
    async (req: AuthenticatedRequest, res: Response) => {
      const cfg = getCloudinaryConfig();
      if (!cfg) {
        res.status(503).json({
          code: 'CLOUDINARY_NOT_CONFIGURED',
          error: 'Cloudinary is not configured',
        });
        return;
      }

      const storagePath = typeof req.body?.storagePath === 'string' ? req.body.storagePath.trim() : '';
      const match = storagePath.match(
        /^cloudinary:(image|video|raw):(portfolio\/(?:images|videos|cv)\/[a-zA-Z0-9._-]+)$/
      );
      if (!match) {
        res.status(400).json({ error: 'Invalid Cloudinary asset reference' });
        return;
      }

      const resourceType = match[1] as 'image' | 'video' | 'raw';
      const publicId = match[2];
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signCloudinaryParams(
        {
          public_id: publicId,
          timestamp,
        },
        cfg.apiSecret
      );

      const form = new FormData();
      form.append('public_id', publicId);
      form.append('api_key', cfg.apiKey);
      form.append('timestamp', String(timestamp));
      form.append('signature', signature);

      try {
        const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          cfg.cloudName
        )}/${resourceType}/destroy`;
        const upstream = await fetch(endpoint, {
          method: 'POST',
          body: form,
        });
        const data = (await upstream.json()) as { result?: string };
        res.json({ ok: upstream.ok, result: data.result || 'unknown' });
      } catch {
        res.status(502).json({ error: 'Failed to delete Cloudinary asset' });
      }
    }
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
