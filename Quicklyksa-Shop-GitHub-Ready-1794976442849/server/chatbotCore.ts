import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';

export type ChatbotMode = 'test' | 'production';
export type ChatbotConnectionStatus = 'not_configured' | 'not_tested' | 'connected' | 'error';

export interface ChatbotAdminSettings {
  enabled: boolean;
  mode: ChatbotMode;
  testWebhookUrl: string;
  productionWebhookUrl: string;
  allowedHosts: string[];
  authHeaderName: string;
  authHeaderValue: string;
  chatbotName: string;
  welcomeMessage: string;
  connectionStatus: ChatbotConnectionStatus;
  lastSuccessAt: string | null;
  lastTestedAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  updatedAt: string;
}

export interface ChatbotAdminPublicView {
  enabled: boolean;
  mode: ChatbotMode;
  testWebhookUrl: string;
  productionWebhookUrl: string;
  allowedHosts: string[];
  authHeaderName: string;
  hasAuthHeaderValue: boolean;
  chatbotName: string;
  welcomeMessage: string;
  connectionStatus: ChatbotConnectionStatus;
  lastSuccessAt: string | null;
  lastTestedAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  updatedAt: string;
  storageBackend: 'netlify-blobs' | 'express-file' | 'env-only' | 'unavailable';
  envOverridesActive: boolean;
}

export interface ChatbotVisitorStatus {
  enabled: boolean;
  configured: boolean;
  mode: ChatbotMode;
  chatbotName: string;
  welcomeMessage: string;
  connectionStatus: ChatbotConnectionStatus;
}

export interface ChatbotImageAttachment {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
}

export const DEFAULT_CHATBOT_NAME = 'Quickly Shop AI Assistant';
export const DEFAULT_WELCOME_MESSAGE =
  'Hello! Welcome to Quickly Shop. How can I help you find the right product today?';

export const MAX_CHAT_MESSAGE_LENGTH = 4000;
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB raw image cap
export const WEBHOOK_TIMEOUT_MS = 25_000;

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

export function getDefaultChatbotSettings(): ChatbotAdminSettings {
  return {
    enabled: true,
    mode: 'test',
    testWebhookUrl: '',
    productionWebhookUrl: '',
    allowedHosts: [],
    authHeaderName: '',
    authHeaderValue: '',
    chatbotName: DEFAULT_CHATBOT_NAME,
    welcomeMessage: DEFAULT_WELCOME_MESSAGE,
    connectionStatus: 'not_configured',
    lastSuccessAt: null,
    lastTestedAt: null,
    lastError: null,
    lastHttpStatus: null,
    updatedAt: new Date().toISOString()
  };
}

export function applyEnvConfigFallback(base: ChatbotAdminSettings): {
  settings: ChatbotAdminSettings;
  envOverridesActive: boolean;
} {
  const envTestUrl = (process.env.N8N_WEBHOOK_TEST_URL || '').trim();
  const envProdUrl = (
    process.env.N8N_WEBHOOK_PROD_URL ||
    process.env.N8N_WEBHOOK_URL ||
    ''
  ).trim();
  const envModeRaw = (process.env.N8N_WEBHOOK_MODE || '').trim().toLowerCase();
  const envEnabledRaw = (process.env.CHATBOT_ENABLED || '').trim().toLowerCase();
  const envAuthName = (process.env.N8N_WEBHOOK_AUTH_HEADER_NAME || '').trim();
  const envAuthValue = (process.env.N8N_WEBHOOK_AUTH_HEADER_VALUE || '').trim();
  const envAllowedHosts = (process.env.N8N_ALLOWED_HOSTS || '')
    .split(',')
    .map(h => h.trim().toLowerCase())
    .filter(Boolean);

  const merged: ChatbotAdminSettings = {
    ...base,
    testWebhookUrl: base.testWebhookUrl || envTestUrl,
    productionWebhookUrl: base.productionWebhookUrl || envProdUrl,
    mode:
      base.testWebhookUrl || base.productionWebhookUrl
        ? base.mode
        : envModeRaw === 'production' || envModeRaw === 'test'
        ? envModeRaw
        : base.mode,
    enabled:
      base.testWebhookUrl || base.productionWebhookUrl
        ? base.enabled
        : envEnabledRaw === 'true'
        ? true
        : envEnabledRaw === 'false'
        ? false
        : base.enabled,
    authHeaderName: base.authHeaderName || envAuthName,
    authHeaderValue: base.authHeaderValue || envAuthValue,
    allowedHosts: Array.from(new Set([...(base.allowedHosts || []), ...envAllowedHosts]))
  };

  const activeUrl =
    merged.mode === 'production' ? merged.productionWebhookUrl : merged.testWebhookUrl;
  if (!activeUrl) {
    merged.connectionStatus = 'not_configured';
  }

  return {
    settings: merged,
    envOverridesActive: Boolean(
      envTestUrl || envProdUrl || envAuthName || envAuthValue || envAllowedHosts.length > 0
    )
  };
}

export function toAdminPublicView(
  settings: ChatbotAdminSettings,
  storageBackend: ChatbotAdminPublicView['storageBackend'],
  envOverridesActive: boolean
): ChatbotAdminPublicView {
  const activeUrl =
    settings.mode === 'production' ? settings.productionWebhookUrl : settings.testWebhookUrl;
  return {
    enabled: settings.enabled,
    mode: settings.mode,
    testWebhookUrl: settings.testWebhookUrl,
    productionWebhookUrl: settings.productionWebhookUrl,
    allowedHosts: settings.allowedHosts,
    authHeaderName: settings.authHeaderName,
    hasAuthHeaderValue: Boolean(settings.authHeaderValue),
    chatbotName: settings.chatbotName || DEFAULT_CHATBOT_NAME,
    welcomeMessage: settings.welcomeMessage || DEFAULT_WELCOME_MESSAGE,
    connectionStatus: activeUrl ? settings.connectionStatus : 'not_configured',
    lastSuccessAt: settings.lastSuccessAt,
    lastTestedAt: settings.lastTestedAt,
    lastError: settings.lastError,
    lastHttpStatus: settings.lastHttpStatus,
    updatedAt: settings.updatedAt,
    storageBackend,
    envOverridesActive
  };
}

export function toVisitorStatus(settings: ChatbotAdminSettings): ChatbotVisitorStatus {
  const activeUrl =
    settings.mode === 'production' ? settings.productionWebhookUrl : settings.testWebhookUrl;
  return {
    enabled: Boolean(settings.enabled),
    configured: Boolean(activeUrl && activeUrl.trim().length > 0),
    mode: settings.mode,
    chatbotName: settings.chatbotName || DEFAULT_CHATBOT_NAME,
    welcomeMessage: settings.welcomeMessage || DEFAULT_WELCOME_MESSAGE,
    connectionStatus: activeUrl ? settings.connectionStatus : 'not_configured'
  };
}

// ---------------------------------------------------------------------------
// SSRF & Private IP Blocking
// ---------------------------------------------------------------------------

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark testing
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateOrReservedIpv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
    if (normalized.startsWith('fe80:') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    if (normalized.startsWith('::ffff:')) {
      const v4 = normalized.slice(7);
      if (net.isIPv4(v4)) return isPrivateOrReservedIpv4(v4);
    }
    return false;
  }
  return true;
}

function isHostMatch(hostname: string, allowPattern: string): boolean {
  const h = hostname.toLowerCase();
  const p = allowPattern.trim().toLowerCase();
  if (!p) return false;
  if (p.startsWith('*.')) {
    const suffix = p.slice(1); // .example.com
    return h.endsWith(suffix) && h.length > suffix.length;
  }
  return h === p;
}

export async function validateWebhookUrl(
  rawUrl: string,
  allowedHosts: string[] = []
): Promise<{ valid: boolean; parsedUrl?: URL; error?: string }> {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Webhook URL is empty. Please configure an n8n webhook URL.' };
  }
  if (trimmed.length > 1024) {
    return { valid: false, error: 'Webhook URL exceeds maximum allowed length (1024 chars).' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid webhook URL format. Must be a valid https:// URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Only HTTPS webhook URLs are allowed for secure communication.'
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: 'Webhook URL must not contain embedded username or password credentials.'
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return { valid: false, error: 'Local or internal hostnames are not permitted.' };
  }

  if (net.isIP(host)) {
    return {
      valid: false,
      error: 'Direct IP addresses are blocked. Please use a trusted HTTPS domain name.'
    };
  }

  if (parsed.pathname.includes('..')) {
    return { valid: false, error: 'Invalid webhook URL path.' };
  }

  // Enforce global env N8N_ALLOWED_HOSTS first if configured
  const envAllowed = (process.env.N8N_ALLOWED_HOSTS || '')
    .split(',')
    .map(h => h.trim().toLowerCase())
    .filter(Boolean);

  if (envAllowed.length > 0 && !envAllowed.some(p => isHostMatch(host, p))) {
    return {
      valid: false,
      error: `Host "${host}" is not listed in N8N_ALLOWED_HOSTS.`
    };
  }

  // Enforce admin-configured trusted hosts allowlist when populated
  const cleanAllowlist = allowedHosts.map(h => h.trim().toLowerCase()).filter(Boolean);
  if (cleanAllowlist.length > 0 && !cleanAllowlist.some(p => isHostMatch(host, p))) {
    return {
      valid: false,
      error: `Host "${host}" is not in the trusted allowed webhook hosts list.`
    };
  }

  // Resolve DNS and block any private/loopback/link-local IP targets
  try {
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) {
      return { valid: false, error: `Could not resolve hostname "${host}".` };
    }
    for (const addr of resolved) {
      if (isPrivateOrReservedIp(addr.address)) {
        return {
          valid: false,
          error: `Webhook host "${host}" resolved to a restricted private or metadata IP address.`
        };
      }
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    return {
      valid: false,
      error: `DNS lookup failed for "${host}"${code ? ` (${code})` : ''}. Verify the domain exists.`
    };
  }

  return { valid: true, parsedUrl: parsed };
}

// ---------------------------------------------------------------------------
// Rate Limiting & Duplicate Request Deduplication
// ---------------------------------------------------------------------------

const rateBuckets = new Map<string, number[]>();
const recentMessageIds = new Map<string, { expiresAt: number; reply: string }>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter(ts => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      if (list.every(ts => now - ts >= windowMs)) {
        rateBuckets.delete(k);
      }
    }
  }
  return true;
}

export function getDuplicateReply(clientMessageId?: string): string | null {
  if (!clientMessageId) return null;
  const now = Date.now();
  const cached = recentMessageIds.get(clientMessageId);
  if (cached && cached.expiresAt > now) {
    return cached.reply;
  }
  if (recentMessageIds.size > 1000) {
    for (const [k, v] of recentMessageIds.entries()) {
      if (v.expiresAt <= now) recentMessageIds.delete(k);
    }
  }
  return null;
}

export function rememberMessageReply(clientMessageId: string | undefined, reply: string): void {
  if (!clientMessageId) return;
  recentMessageIds.set(clientMessageId, {
    expiresAt: Date.now() + 30_000,
    reply
  });
}

// ---------------------------------------------------------------------------
// n8n Payload Builder, Response Extractor & Error Mapper
// ---------------------------------------------------------------------------

export function validateIncomingAttachment(
  raw: unknown
): { valid: boolean; attachment?: ChatbotImageAttachment; error?: string } {
  if (!raw) return { valid: true };
  if (typeof raw !== 'object' || raw === null) {
    return { valid: false, error: 'Invalid image attachment format.' };
  }
  const obj = raw as Record<string, unknown>;
  const filename = String(obj.filename || 'upload.png')
    .replace(/[/\\<>:"|?*]/g, '_')
    .slice(0, 120);
  const mimeType = String(obj.mimeType || '').trim().toLowerCase();
  let dataBase64 = String(obj.dataBase64 || '').trim();

  if (dataBase64.startsWith('data:')) {
    const match = dataBase64.match(/^data:([^;]+);base64,(.+)$/i);
    if (match) {
      dataBase64 = match[2];
    }
  }

  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return {
      valid: false,
      error: 'Unsupported image type. Allowed formats: JPG, PNG, WEBP, GIF.'
    };
  }
  if (!dataBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(dataBase64)) {
    return { valid: false, error: 'Invalid base64 image data.' };
  }

  const approxBytes = Math.floor((dataBase64.replace(/\s/g, '').length * 3) / 4);
  if (approxBytes <= 0 || approxBytes > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 3 MB maximum upload limit.'
    };
  }

  return {
    valid: true,
    attachment: {
      filename,
      mimeType,
      sizeBytes: approxBytes,
      dataBase64: dataBase64.replace(/\s/g, '')
    }
  };
}

function extractReplyStringFromObject(obj: unknown, depth = 0): string | null {
  if (depth > 4 || obj === null || obj === undefined) return null;
  if (typeof obj === 'string') {
    const trimmed = obj.trim();
    return trimmed ? trimmed : null;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = extractReplyStringFromObject(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof obj === 'object') {
    const record = obj as Record<string, unknown>;
    const preferredKeys = ['reply', 'output', 'message', 'text', 'response', 'answer', 'content'];
    for (const key of preferredKeys) {
      if (key in record) {
        const val = record[key];
        if (typeof val === 'string' && val.trim()) {
          return val.trim();
        }
        if (typeof val === 'object' && val !== null) {
          const nested = extractReplyStringFromObject(val, depth + 1);
          if (nested) return nested;
        }
      }
    }
    if ('data' in record) {
      const nestedData = extractReplyStringFromObject(record.data, depth + 1);
      if (nestedData) return nestedData;
    }
  }
  return null;
}

export function extractWebhookReply(
  rawBody: string,
  contentType: string
): { ok: boolean; reply?: string; error?: string } {
  const trimmed = (rawBody || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'The n8n webhook returned an empty response body.'
    };
  }

  const isJsonHeader = contentType.toLowerCase().includes('application/json');
  const looksJson = trimmed.startsWith('{') || trimmed.startsWith('[');

  if (isJsonHeader || looksJson) {
    try {
      const parsed = JSON.parse(trimmed);
      const extracted = extractReplyStringFromObject(parsed);
      if (!extracted) {
        return {
          ok: false,
          error:
            'n8n JSON response did not include a non-empty reply, output, or message field.'
        };
      }
      return { ok: true, reply: extracted };
    } catch {
      if (isJsonHeader) {
        return {
          ok: false,
          error: 'The n8n webhook declared application/json but returned malformed JSON.'
        };
      }
      // Fall through to plain text only if header wasn't JSON
    }
  }

  return { ok: true, reply: trimmed };
}

export function mapWebhookHttpError(status: number, mode: ChatbotMode, bodySnippet: string): string {
  const modeHint =
    mode === 'test'
      ? 'Test webhooks require clicking "Listen for test event" / "Execute workflow" inside n8n right before testing.'
      : 'Production webhooks require the n8n workflow to be toggled Active / Published.';

  switch (status) {
    case 400:
      return `HTTP 400 Bad Request from n8n webhook.${bodySnippet ? ` Details: ${bodySnippet}` : ''}`;
    case 401:
      return 'HTTP 401 Unauthorized from n8n webhook. Verify your optional authentication header name and secret.';
    case 403:
      return 'HTTP 403 Forbidden from n8n webhook. Access was rejected by the remote server or proxy.';
    case 404:
      return `HTTP 404 Not Found from n8n webhook. ${modeHint}`;
    case 405:
      return 'HTTP 405 Method Not Allowed. Ensure your n8n Webhook node is configured to accept POST requests.';
    case 429:
      return 'HTTP 429 Too Many Requests from n8n. Please wait a moment before sending another message.';
    case 500:
      return `HTTP 500 Internal Server Error inside the n8n workflow.${bodySnippet ? ` Details: ${bodySnippet}` : ''}`;
    case 502:
      return 'HTTP 502 Bad Gateway when reaching the n8n instance.';
    case 503:
      return 'HTTP 503 Service Unavailable. The n8n instance may be offline or restarting.';
    default:
      return `n8n webhook returned HTTP ${status}.${bodySnippet ? ` Details: ${bodySnippet}` : ''}`;
  }
}

export interface RelayCallParams {
  webhookUrl: string;
  mode: ChatbotMode;
  allowedHosts: string[];
  authHeaderName?: string;
  authHeaderValue?: string;
  message: string;
  sessionId: string;
  attachment?: ChatbotImageAttachment;
}

export interface RelayCallResult {
  ok: boolean;
  reply?: string;
  httpStatus: number | null;
  diagnosticError?: string;
  visitorError?: string;
  latencyMs: number;
}

export async function forwardToN8nWebhook(params: RelayCallParams): Promise<RelayCallResult> {
  const startedAt = Date.now();
  const validation = await validateWebhookUrl(params.webhookUrl, params.allowedHosts);
  if (!validation.valid || !validation.parsedUrl) {
    return {
      ok: false,
      httpStatus: null,
      diagnosticError: validation.error || 'Invalid webhook URL.',
      visitorError: 'The shopping assistant is currently unavailable. Please try again later.',
      latencyMs: Date.now() - startedAt
    };
  }

  const cleanSessionId =
    (params.sessionId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) ||
    `visitor-${crypto.randomUUID()}`;
  const cleanMessage = (params.message || '').trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);

  const payload: Record<string, unknown> = params.attachment
    ? {
        message: cleanMessage || `[Image attachment: ${params.attachment.filename}]`,
        chatInput: cleanMessage || `[Image attachment: ${params.attachment.filename}]`,
        sessionId: cleanSessionId,
        source: 'quickly-shop-ksa',
        messageType: 'image',
        attachment: {
          filename: params.attachment.filename,
          mimeType: params.attachment.mimeType,
          sizeBytes: params.attachment.sizeBytes,
          dataBase64: params.attachment.dataBase64,
          dataUrl: `data:${params.attachment.mimeType};base64,${params.attachment.dataBase64}`
        }
      }
    : {
        message: cleanMessage,
        chatInput: cleanMessage,
        sessionId: cleanSessionId,
        source: 'quickly-shop-ksa',
        messageType: 'text'
      };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain;q=0.9, */*;q=0.8'
  };

  if (params.authHeaderName?.trim() && params.authHeaderValue?.trim()) {
    const cleanHeaderName = params.authHeaderName.trim().replace(/[^\w-]/g, '');
    if (cleanHeaderName) {
      headers[cleanHeaderName] = params.authHeaderValue.trim();
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  try {
    const response = await fetch(validation.parsedUrl.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: controller.signal
    });

    const rawText = await response.text();
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok) {
      const snippet = rawText.replace(/\s+/g, ' ').trim().slice(0, 180);
      const diagnostic = mapWebhookHttpError(response.status, params.mode, snippet);
      return {
        ok: false,
        httpStatus: response.status,
        diagnosticError: diagnostic,
        visitorError:
          response.status === 429
            ? 'The assistant is busy right now. Please wait a moment and try again.'
            : 'The assistant could not complete your request right now. Please try again shortly.',
        latencyMs: Date.now() - startedAt
      };
    }

    const extracted = extractWebhookReply(rawText, contentType);
    if (!extracted.ok || !extracted.reply) {
      return {
        ok: false,
        httpStatus: response.status,
        diagnosticError: extracted.error || 'Empty or unreadable response from n8n webhook.',
        visitorError: 'The assistant returned an unreadable response. Please try again.',
        latencyMs: Date.now() - startedAt
      };
    }

    return {
      ok: true,
      reply: extracted.reply,
      httpStatus: response.status,
      latencyMs: Date.now() - startedAt
    };
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const rawMsg = err instanceof Error ? err.message : String(err);
    const diagnosticError = isAbort
      ? `Request timed out after ${WEBHOOK_TIMEOUT_MS / 1000}s waiting for the n8n webhook.`
      : rawMsg.toLowerCase().includes('redirect')
      ? 'Webhook responded with a redirect, which is blocked for security.'
      : `Network error connecting to n8n webhook: ${rawMsg}`;

    return {
      ok: false,
      httpStatus: null,
      diagnosticError,
      visitorError: isAbort
        ? 'The assistant took too long to respond. Please try again.'
        : 'Unable to reach the shopping assistant right now. Please check your connection and try again.',
      latencyMs: Date.now() - startedAt
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// ---------------------------------------------------------------------------
// Firebase ID Token Cryptographic Verification (Shared by Express & Netlify)
// ---------------------------------------------------------------------------

const ALLOWED_FIREBASE_ADMIN_EMAILS = ['jihadmd120@gmail.com', 'admin@quicklyksa.com'];
let certCache: Record<string, string> = {};
let certCacheExpiresAt = 0;

function readFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID?.trim()) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '../firebase-applet-config.json'),
    path.resolve(process.cwd(), '../../firebase-applet-config.json')
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8')) as { projectId?: string };
        if (parsed.projectId?.trim()) return parsed.projectId.trim();
      }
    } catch {
      // ignore
    }
  }
  return 'quicklyksa-10196';
}

async function fetchGoogleCerts(): Promise<Record<string, string>> {
  if (Object.keys(certCache).length > 0 && Date.now() < certCacheExpiresAt) {
    return certCache;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error(`Google certs fetch failed (${resp.status})`);
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const match = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = match ? parseInt(match[1], 10) * 1000 : 3600 * 1000;
  certCache = (await resp.json()) as Record<string, string>;
  certCacheExpiresAt = Date.now() + ttlMs;
  return certCache;
}

export async function verifyAdminFirebaseBearer(
  authHeader: string | undefined | null
): Promise<{ valid: boolean; email?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false };

  const projectId = readFirebaseProjectId();
  if (!projectId) return { valid: false };

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || !header.kid) return { valid: false };

    const certs = await fetchGoogleCerts();
    const certPem = certs[header.kid];
    if (!certPem) return { valid: false };

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    if (!verifier.verify(certPem, Buffer.from(sigB64, 'base64url'))) {
      return { valid: false };
    }

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return { valid: false };
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return { valid: false };
    if (!payload.sub || !payload.exp || payload.exp <= nowSec) return { valid: false };
    if (!payload.email_verified || !payload.email) return { valid: false };

    const cleanEmail = payload.email.trim().toLowerCase();
    if (!ALLOWED_FIREBASE_ADMIN_EMAILS.includes(cleanEmail)) {
      return { valid: false };
    }
    return { valid: true, email: cleanEmail };
  } catch {
    return { valid: false };
  }
}
