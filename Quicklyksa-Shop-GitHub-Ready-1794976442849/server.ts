import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import fsPromises from 'fs/promises';
import crypto from 'crypto';
import { exec } from 'child_process';
import { promisify } from 'util';
import JSZip from 'jszip';
import { applyVersionedSeed, SEED_VERSION } from './src/data/seedContent.ts';
import type { SeedRegistry } from './src/types/index.ts';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getPort(): number {
  const portArgIndex = process.argv.findIndex(
    arg => arg === '--port' || arg === '-p' || arg.startsWith('--port=')
  );
  if (portArgIndex !== -1) {
    const val = process.argv[portArgIndex].includes('=')
      ? process.argv[portArgIndex].split('=')[1]
      : process.argv[portArgIndex + 1];
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed)) return parsed;
  }
  if (process.env.PORT) {
    const parsed = parseInt(process.env.PORT, 10);
    if (!isNaN(parsed)) return parsed;
  }
  return 3000;
}

const PORT = getPort();
const isProd = process.env.NODE_ENV === 'production';

// Path to shared storage & source files
const STORE_DATA_JSON_PATH = path.resolve(__dirname, 'src/data/storeData.json');
const INITIAL_DATA_TS_PATH = path.resolve(__dirname, 'src/data/initialData.ts');

// Signing secret for Admin HMAC session tokens
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET ||
  crypto.createHash('sha256').update(`${__dirname}:quicklyksa-admin-secret`).digest('hex');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function createAuthToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + TOKEN_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token: string): { valid: boolean; email?: string } {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return { valid: false };
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { valid: false };
    }

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email?: string;
      exp?: number;
    };
    if (!decoded.email || !decoded.exp || Date.now() > decoded.exp) {
      return { valid: false };
    }
    return { valid: true, email: decoded.email };
  } catch {
    return { valid: false };
  }
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

function extractRequestToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req);
  return cookies['qk_admin_token'] || null;
}

const ALLOWED_FIREBASE_ADMIN_EMAILS = ['jihadmd120@gmail.com', 'admin@quicklyksa.com'];
const FIREBASE_CONFIG_PATH = path.resolve(__dirname, 'firebase-applet-config.json');
let cachedFirebaseProjectId = '';
try {
  if (fs.existsSync(FIREBASE_CONFIG_PATH)) {
    const parsedCfg = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf-8')) as {
      projectId?: string;
    };
    cachedFirebaseProjectId = parsedCfg.projectId?.trim() || '';
  }
} catch {
  cachedFirebaseProjectId = '';
}

let firebaseCertCache: Record<string, string> = {};
let firebaseCertCacheExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Object.keys(firebaseCertCache).length > 0 && Date.now() < firebaseCertCacheExpiresAt) {
    return firebaseCertCache;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Failed fetching Google certs (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) * 1000 : 3600 * 1000;
  firebaseCertCache = (await resp.json()) as Record<string, string>;
  firebaseCertCacheExpiresAt = Date.now() + ttlMs;
  return firebaseCertCache;
}

async function verifyFirebaseIdToken(
  token: string
): Promise<{ valid: boolean; email?: string }> {
  if (!cachedFirebaseProjectId) return { valid: false };
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { valid: false };
    const [headerB64, payloadB64, sigB64] = parts;

    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return { valid: false };

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return { valid: false };

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuf = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(certPem, sigBuf)) return { valid: false };

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== cachedFirebaseProjectId) return { valid: false };
    if (payload.iss !== `https://securetoken.google.com/${cachedFirebaseProjectId}`) {
      return { valid: false };
    }
    if (!payload.sub || !payload.exp || payload.exp <= nowSec) return { valid: false };
    if (!payload.email_verified || !payload.email) return { valid: false };

    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!ALLOWED_FIREBASE_ADMIN_EMAILS.includes(normalizedEmail)) {
      return { valid: false };
    }
    return { valid: true, email: normalizedEmail };
  } catch {
    return { valid: false };
  }
}

async function getAuthenticatedAdmin(
  req: Request
): Promise<{ authenticated: boolean; email?: string }> {
  const token = extractRequestToken(req);
  if (!token) return { authenticated: false };

  const verified = verifyAuthToken(token);
  if (verified.valid) {
    return { authenticated: true, email: verified.email };
  }

  if (token.split('.').length === 3) {
    const firebaseVerified = await verifyFirebaseIdToken(token);
    if (firebaseVerified.valid) {
      return { authenticated: true, email: firebaseVerified.email };
    }
  }

  return { authenticated: false };
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = await getAuthenticatedAdmin(req);
  if (!session.authenticated) {
    return res.status(401).json({ error: 'Unauthorized: Admin authentication required' });
  }
  (req as Request & { adminEmail?: string }).adminEmail = session.email;
  next();
}

async function readStoreDataFromDisk(): Promise<any | null> {
  if (!fs.existsSync(STORE_DATA_JSON_PATH)) return null;
  const raw = await fsPromises.readFile(STORE_DATA_JSON_PATH, 'utf-8');
  return JSON.parse(raw);
}

function formatInitialDataTs(data: {
  settings: unknown;
  categories: unknown[];
  products: unknown[];
  homepageSections: unknown[];
  ads: unknown[];
  retailerLinks: unknown[];
  buyingGuides: unknown[];
  reviews: unknown[];
  customPages?: unknown[];
  mediaLibrary?: unknown[];
  seedRegistry?: SeedRegistry;
}): string {
  const registry: SeedRegistry = data.seedRegistry || {
    version: SEED_VERSION,
    seededGuideIds: [],
    seededProductIds: []
  };

  return `import {
  Product,
  Category,
  AdSlot,
  StoreSettings,
  Review,
  HomepageSection,
  RetailerLink,
  BuyingGuide,
  SeedRegistry,
  CustomPage,
  MediaAsset
} from '../types';

export const INITIAL_SETTINGS: StoreSettings = ${JSON.stringify(data.settings, null, 2)};

export const INITIAL_CATEGORIES: Category[] = ${JSON.stringify(data.categories, null, 2)};

export const INITIAL_PRODUCTS: Product[] = ${JSON.stringify(data.products, null, 2)};

export const INITIAL_HOMEPAGE_SECTIONS: HomepageSection[] = ${JSON.stringify(data.homepageSections, null, 2)};

export const INITIAL_ADS: AdSlot[] = ${JSON.stringify(data.ads, null, 2)};

export const INITIAL_RETAILER_LINKS: RetailerLink[] = ${JSON.stringify(data.retailerLinks, null, 2)};

export const INITIAL_BUYING_GUIDES: BuyingGuide[] = ${JSON.stringify(data.buyingGuides, null, 2)};

export const INITIAL_REVIEWS: Review[] = ${JSON.stringify(data.reviews, null, 2)};

export const INITIAL_CUSTOM_PAGES: CustomPage[] = ${JSON.stringify(data.customPages || [], null, 2)};

export const INITIAL_MEDIA_LIBRARY: MediaAsset[] = ${JSON.stringify(data.mediaLibrary || [], null, 2)};

export const INITIAL_SEED_REGISTRY: SeedRegistry = ${JSON.stringify(registry, null, 2)};
`;
}

async function persistStoreAndSourceFiles(storePayload: any): Promise<void> {
  await fsPromises.writeFile(
    STORE_DATA_JSON_PATH,
    JSON.stringify(storePayload, null, 2),
    'utf-8'
  );

  const publicInitialSettings = { ...(storePayload.settings || {}) };
  delete publicInitialSettings.adminPassword;
  delete publicInitialSettings.adminEmail;

  const tsCode = formatInitialDataTs({
    settings: publicInitialSettings,
    categories: storePayload.categories || [],
    products: storePayload.products || [],
    homepageSections: storePayload.homepageSections || [],
    ads: storePayload.ads || [],
    retailerLinks: storePayload.retailerLinks || [],
    buyingGuides: storePayload.buyingGuides || [],
    reviews: storePayload.reviews || [],
    customPages: storePayload.customPages || [],
    mediaLibrary: storePayload.mediaLibrary || [],
    seedRegistry: storePayload.seedRegistry
  });

  await fsPromises.writeFile(INITIAL_DATA_TS_PATH, tsCode, 'utf-8');
}

async function ensureSeededDiskStore(): Promise<any | null> {
  const diskData = await readStoreDataFromDisk();
  if (!diskData) return null;

  const { data: seededData, changed } = applyVersionedSeed(diskData);
  if (changed) {
    const updatedPayload = {
      ...seededData,
      lastUpdated: new Date().toISOString()
    };
    await persistStoreAndSourceFiles(updatedPayload);
    return updatedPayload;
  }
  return diskData;
}

async function createServer() {
  try {
    await ensureSeededDiskStore();
  } catch (err) {
    console.warn('[Seed] Startup seed check skipped or failed:', err);
  }

  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // --- API: Admin Authentication ---
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      const cleanInputEmail = (email || '').trim().toLowerCase();
      const cleanInputPass = (password || '').trim();

      const diskData = await readStoreDataFromDisk();
      const configuredEmail = diskData?.settings?.adminEmail?.trim().toLowerCase();
      const configuredPass =
        process.env.ADMIN_PORTAL_PASSWORD?.trim() || diskData?.settings?.adminPassword?.trim() || '';

      const isEmailValid =
        (configuredEmail && cleanInputEmail === configuredEmail) ||
        cleanInputEmail === 'admin@quicklyksa.com' ||
        cleanInputEmail === 'jihadmd120@gmail.com';

      const isPasswordValid = Boolean(configuredPass && cleanInputPass === configuredPass);

      if (!isEmailValid) {
        return res.status(401).json({ success: false, error: 'Invalid admin email address.' });
      }
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Password login is disabled unless configured. Please use Sign in with Google.'
        });
      }

      const token = createAuthToken(cleanInputEmail);
      res.cookie('qk_admin_token', token, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: TOKEN_TTL_MS,
        path: '/'
      });

      return res.json({ success: true, email: cleanInputEmail, token });
    } catch (err) {
      console.error('[Auth] Login error:', err);
      return res.status(500).json({ success: false, error: 'Authentication service error' });
    }
  });

  app.post('/api/admin/logout', (_req: Request, res: Response) => {
    res.clearCookie('qk_admin_token', { path: '/' });
    return res.json({ success: true });
  });

  app.get('/api/admin/session', async (req: Request, res: Response) => {
    const session = await getAuthenticatedAdmin(req);
    return res.json(session);
  });

  // --- API: Get Current Store Data from Shared Storage ---
  app.get('/api/store-data', async (req: Request, res: Response) => {
    try {
      const diskData = await ensureSeededDiskStore();
      if (!diskData) {
        return res.status(404).json({ message: 'No storeData.json file found yet' });
      }

      const session = await getAuthenticatedAdmin(req);
      // Never expose adminPassword or adminEmail to unauthenticated public visitors
      if (!session.authenticated && diskData.settings) {
        const sanitizedSettings = { ...diskData.settings };
        delete sanitizedSettings.adminPassword;
        delete sanitizedSettings.adminEmail;
        return res.json({ ...diskData, settings: sanitizedSettings });
      }

      return res.json(diskData);
    } catch (err) {
      console.error('Error reading store-data:', err);
      return res.status(500).json({ error: 'Failed to read store data' });
    }
  });

  // --- API: Sync All Updates Directly to Shared Storage & Source Files (Admin Only) ---
  app.post('/api/sync-source', requireAdmin, async (req: Request, res: Response) => {
    try {
      const {
        products,
        categories,
        homepageSections,
        ads,
        retailerLinks,
        buyingGuides,
        customPages,
        mediaLibrary,
        settings,
        reviews,
        seedRegistry
      } = req.body;

      if (!products || !categories || !settings) {
        return res
          .status(400)
          .json({ error: 'Invalid payload: products, categories, and settings are required' });
      }

      const existingDisk = await readStoreDataFromDisk();
      const mergedSettings = {
        ...settings,
        ...(settings.adminEmail?.trim() || existingDisk?.settings?.adminEmail
          ? { adminEmail: settings.adminEmail?.trim() || existingDisk?.settings?.adminEmail }
          : {}),
        ...(settings.adminPassword?.trim() || existingDisk?.settings?.adminPassword
          ? { adminPassword: settings.adminPassword?.trim() || existingDisk?.settings?.adminPassword }
          : {})
      };

      const normalizedProducts = (products as Array<any>).map(p => ({
        ...p,
        images: (p.images && p.images.length > 0 ? p.images : ['/images/hero.jpg']).map(
          (img: string) =>
            typeof img === 'string' ? img.replace('/src/assets/images/', '/images/') : img
        )
      }));

      const resolvedSections = Array.isArray(homepageSections)
        ? homepageSections
        : existingDisk?.homepageSections || [];
      const resolvedRetailers = Array.isArray(retailerLinks)
        ? retailerLinks
        : existingDisk?.retailerLinks || [];
      const resolvedGuides = Array.isArray(buyingGuides)
        ? buyingGuides
        : existingDisk?.buyingGuides || [];
      const resolvedPages = Array.isArray(customPages)
        ? customPages
        : existingDisk?.customPages || [];
      const resolvedMedia = Array.isArray(mediaLibrary)
        ? mediaLibrary
        : existingDisk?.mediaLibrary || [];

      const resolvedSeedRegistry: SeedRegistry = {
        version: seedRegistry?.version || existingDisk?.seedRegistry?.version || SEED_VERSION,
        seededGuideIds: Array.from(
          new Set([
            ...(existingDisk?.seedRegistry?.seededGuideIds || []),
            ...(seedRegistry?.seededGuideIds || [])
          ])
        ),
        seededProductIds: Array.from(
          new Set([
            ...(existingDisk?.seedRegistry?.seededProductIds || []),
            ...(seedRegistry?.seededProductIds || [])
          ])
        )
      };

      const storePayload = {
        settings: mergedSettings,
        categories,
        products: normalizedProducts,
        homepageSections: resolvedSections,
        ads: ads || [],
        retailerLinks: resolvedRetailers,
        buyingGuides: resolvedGuides,
        customPages: resolvedPages,
        mediaLibrary: resolvedMedia,
        reviews: reviews || [],
        seedRegistry: resolvedSeedRegistry,
        lastUpdated: new Date().toISOString()
      };

      await persistStoreAndSourceFiles(storePayload);

      console.log(
        `[SourceSync] Shared storage & source files updated at ${storePayload.lastUpdated}: ${normalizedProducts.length} products, ${categories.length} categories, ${resolvedGuides.length} guides, ${resolvedPages.length} custom pages, ${resolvedMedia.length} media assets.`
      );

      return res.json({
        success: true,
        message: 'Changes saved to shared storage and source files',
        productCount: normalizedProducts.length,
        timestamp: storePayload.lastUpdated
      });
    } catch (err: unknown) {
      console.error('[SourceSync] Error updating source files:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      return res
        .status(500)
        .json({ error: 'Failed to write source files', details: errorMessage });
    }
  });

  const IMAGE_MIME_EXT: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg'
  };

  const VIDEO_MIME_EXT: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/ogg': 'ogv',
    'video/quicktime': 'mov'
  };

  // --- API: Upload Product/Banner Image (Admin Only, legacy JSON base64 endpoint) ---
  app.post('/api/upload-image', requireAdmin, async (req: Request, res: Response) => {
    try {
      const { filename, dataUrl } = req.body as { filename?: string; dataUrl?: string };
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ error: 'Missing image dataUrl' });
      }

      const matches = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ error: 'Invalid base64 image format' });
      }

      const mimeType = matches[1].toLowerCase();
      const ext = IMAGE_MIME_EXT[mimeType];
      if (!ext) {
        return res.status(400).json({ error: `Unsupported image MIME type: ${mimeType}` });
      }

      const buffer = Buffer.from(matches[2], 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        return res.status(413).json({ error: 'Image exceeds 10 MB size limit' });
      }

      const uploadDir = path.resolve(__dirname, 'public/images/uploads');
      await fsPromises.mkdir(uploadDir, { recursive: true });

      const safeBase =
        (filename || 'image')
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 40) || 'image';
      const finalName = `${Date.now()}-${safeBase}.${ext}`;
      const destPath = path.join(uploadDir, finalName);

      await fsPromises.writeFile(destPath, buffer);
      const publicUrl = `/images/uploads/${finalName}`;
      console.log(`[ImageUpload] Saved uploaded image to ${publicUrl}`);

      return res.json({ success: true, url: publicUrl, mimeType, sizeBytes: buffer.length });
    } catch (err: unknown) {
      console.error('[ImageUpload] Error saving image:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      return res
        .status(500)
        .json({ error: 'Failed to save uploaded image', details: errorMessage });
    }
  });

  // --- API: Binary Image & Video Upload (Admin Only, up to 50MB) ---
  app.post(
    '/api/upload-media',
    requireAdmin,
    express.raw({
      type: ['image/*', 'video/*', 'application/octet-stream'],
      limit: '55mb'
    }),
    async (req: Request, res: Response) => {
      try {
        const contentTypeHeader = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const rawHeaderName = String(req.headers['x-filename'] || 'media');
        let decodedName = rawHeaderName;
        try {
          decodedName = decodeURIComponent(rawHeaderName);
        } catch {
          decodedName = rawHeaderName;
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
        if (!buffer.length) {
          return res.status(400).json({ error: 'Empty media payload received.' });
        }

        const imgExt = IMAGE_MIME_EXT[contentTypeHeader];
        const vidExt = VIDEO_MIME_EXT[contentTypeHeader];

        if (!imgExt && !vidExt) {
          return res.status(400).json({
            error: `Unsupported media MIME type (${contentTypeHeader || 'unknown'}). Allowed images: JPG, PNG, WEBP, GIF, SVG. Allowed videos: MP4, WEBM, OGG, MOV.`
          });
        }

        const isVideo = Boolean(vidExt);
        const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
        if (buffer.length > maxBytes) {
          return res.status(413).json({
            error: isVideo
              ? 'Video exceeds 50 MB upload limit.'
              : 'Image exceeds 10 MB upload limit.'
          });
        }

        const ext = vidExt || imgExt || 'bin';
        const subFolder = isVideo ? 'public/videos/uploads' : 'public/images/uploads';
        const uploadDir = path.resolve(__dirname, subFolder);
        await fsPromises.mkdir(uploadDir, { recursive: true });

        const safeBase =
          decodedName
            .replace(/\.[^/.]+$/, '')
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .slice(0, 48) || (isVideo ? 'video' : 'image');
        const finalName = `${Date.now()}-${safeBase}.${ext}`;
        const destPath = path.join(uploadDir, finalName);

        await fsPromises.writeFile(destPath, buffer);
        const publicUrl = isVideo ? `/videos/uploads/${finalName}` : `/images/uploads/${finalName}`;
        console.log(`[MediaUpload] Saved ${isVideo ? 'video' : 'image'} (${buffer.length} bytes) to ${publicUrl}`);

        return res.json({
          success: true,
          url: publicUrl,
          kind: isVideo ? 'video' : 'image',
          mimeType: contentTypeHeader,
          sizeBytes: buffer.length,
          filename: finalName
        });
      } catch (err: unknown) {
        console.error('[MediaUpload] Error saving media:', err);
        const msg = err instanceof Error ? err.message : 'Unknown upload error';
        return res.status(500).json({ error: 'Failed to save uploaded media', details: msg });
      }
    }
  );

  // --- API: Delete Uploaded Media File (Admin Only) ---
  app.delete('/api/upload-media', requireAdmin, async (req: Request, res: Response) => {
    try {
      const targetUrl = String((req.body && req.body.url) || req.query.url || '').trim();
      const allowedPrefix =
        targetUrl.startsWith('/images/uploads/') || targetUrl.startsWith('/videos/uploads/');
      if (!allowedPrefix) {
        return res.json({ success: true, removedFromDisk: false });
      }

      const relPath = targetUrl.replace(/^\/+/, '');
      const resolvedTarget = path.resolve(__dirname, 'public', relPath);
      const allowedRootImages = path.resolve(__dirname, 'public/images/uploads');
      const allowedRootVideos = path.resolve(__dirname, 'public/videos/uploads');

      if (
        !resolvedTarget.startsWith(allowedRootImages + path.sep) &&
        !resolvedTarget.startsWith(allowedRootVideos + path.sep)
      ) {
        return res.status(400).json({ error: 'Invalid upload path' });
      }

      if (fs.existsSync(resolvedTarget)) {
        await fsPromises.unlink(resolvedTarget);
        return res.json({ success: true, removedFromDisk: true });
      }

      return res.json({ success: true, removedFromDisk: false });
    } catch (err: unknown) {
      console.error('[MediaDelete] Error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error';
      return res.status(500).json({ error: 'Failed to remove uploaded file', details: msg });
    }
  });

  // --- API: Download Complete Source Code ZIP (Admin Only) ---
  app.get('/api/source-zip', requireAdmin, async (req: Request, res: Response) => {
    try {
      const isGithubMode = String(req.query.mode || '').toLowerCase() === 'github';

      if (!isGithubMode) {
        try {
          console.log('[SourceZip] Running production build before packaging ZIP...');
          await execAsync('npm run build', { cwd: __dirname });
          console.log('[SourceZip] Fresh dist/ build completed.');
        } catch (buildErr) {
          console.warn('[SourceZip] Pre-zip vite build warning:', buildErr);
        }
      } else {
        console.log('[SourceZip] Packaging clean GitHub-ready source ZIP (excluding dist/)...');
      }

      const zip = new JSZip();
      const rootDir = __dirname;

      const ignoreList = new Set([
        'node_modules',
        '.git',
        '.aistudio',
        'bun.lock',
        '.DS_Store',
        'Thumbs.db',
        '.vite',
        '.firebase',
        'coverage',
        'firebase-debug.log',
        'firestore-debug.log',
        '.env',
        '.env.local',
        '.env.development',
        '.env.production',
        ...(isGithubMode ? ['dist', 'build'] : [])
      ]);

      async function addDirToZip(currentDir: string, zipFolder: JSZip): Promise<number> {
        const entries = await fsPromises.readdir(currentDir, { withFileTypes: true });
        let addedCount = 0;

        for (const entry of entries) {
          if (ignoreList.has(entry.name)) continue;

          const fullPath = path.join(currentDir, entry.name);
          const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
          if (
            relPath === 'public/assets/aistudio' ||
            relPath === 'dist/assets/aistudio'
          ) {
            continue;
          }

          if (entry.isDirectory()) {
            const subZip = new JSZip();
            const childCount = await addDirToZip(fullPath, subZip);
            if (childCount > 0) {
              const targetFolder = zipFolder.folder(entry.name);
              if (targetFolder) {
                for (const [childRelPath, fileObj] of Object.entries(subZip.files)) {
                  if (!fileObj.dir) {
                    targetFolder.file(childRelPath, await fileObj.async('nodebuffer'));
                  }
                }
              }
              addedCount += childCount;
            }
          } else if (entry.isFile()) {
            const fileData = await fsPromises.readFile(fullPath);
            zipFolder.file(entry.name, fileData);
            addedCount += 1;
          }
        }
        return addedCount;
      }

      await addDirToZip(rootDir, zip);

      if (!isGithubMode) {
        zip.file(
          'QUICKSTART.md',
          `# Quicklyksa Shop - Deployment Guide 🇸🇦

This ZIP archive contains the complete standalone source code for **Quicklyksa Shop** with your products, categories, homepage sections, buying guides, ads, and settings written into \`src/data/initialData.ts\` and \`src/data/storeData.json\`.

## Local / Node Server (Shared Persistence + Admin Auth)
\`\`\`bash
npm install
npm run build
npm start
\`\`\`
Visit http://localhost:3000.

## Static Hosting (Netlify Drop / Vercel / Cloudflare Pages)
Upload the \`dist/\` directory (note: static hosts do not have a Node backend for shared multi-visitor database writes unless connected to a hosted database).
`
        );
      }

      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      });

      const downloadFilename = isGithubMode
        ? 'Quicklyksa-Shop-GitHub-Ready.zip'
        : 'Quicklyksa-Shop-Complete-Source.zip';

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${downloadFilename}"`
      );
      res.setHeader('Content-Length', zipBuffer.length.toString());
      return res.send(zipBuffer);
    } catch (err) {
      console.error('Error generating source zip:', err);
      return res.status(500).json({ error: 'Failed to generate project source code zip' });
    }
  });

  // --- Serve Static Assets from Public Folder ---
  app.use(express.static(path.resolve(__dirname, 'public')));

  // --- Serve Vite Frontend in Dev or Static in Production ---
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {}
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Server] Quicklyksa Shop running at http://0.0.0.0:${PORT}`);
  });
}

createServer().catch(err => {
  console.error('[Server] Fatal startup error:', err);
});
