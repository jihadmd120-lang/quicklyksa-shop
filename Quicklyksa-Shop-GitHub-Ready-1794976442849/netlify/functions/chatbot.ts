import { getStore } from '@netlify/blobs';
import {
  applyEnvConfigFallback,
  ChatbotAdminSettings,
  checkRateLimit,
  DEFAULT_CHATBOT_NAME,
  DEFAULT_WELCOME_MESSAGE,
  forwardToN8nWebhook,
  getDefaultChatbotSettings,
  getDuplicateReply,
  MAX_CHAT_MESSAGE_LENGTH,
  rememberMessageReply,
  toAdminPublicView,
  toVisitorStatus,
  validateIncomingAttachment,
  validateWebhookUrl,
  verifyAdminFirebaseBearer
} from '../../server/chatbotCore.ts';

const BLOB_STORE_NAME = 'quicklyksa-chatbot';
const BLOB_SETTINGS_KEY = 'admin-settings';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

async function readSettingsFromBlobs(): Promise<{
  stored: ChatbotAdminSettings | null;
  blobsAvailable: boolean;
}> {
  try {
    const store = getStore({ name: BLOB_STORE_NAME, consistency: 'strong' });
    const data = (await store.get(BLOB_SETTINGS_KEY, {
      type: 'json'
    })) as ChatbotAdminSettings | null;
    return { stored: data || null, blobsAvailable: true };
  } catch {
    return { stored: null, blobsAvailable: false };
  }
}

async function writeSettingsToBlobs(settings: ChatbotAdminSettings): Promise<boolean> {
  try {
    const store = getStore({ name: BLOB_STORE_NAME, consistency: 'strong' });
    await store.setJSON(BLOB_SETTINGS_KEY, settings);
    return true;
  } catch {
    return false;
  }
}

async function loadEffectiveSettings(): Promise<{
  settings: ChatbotAdminSettings;
  rawStored: ChatbotAdminSettings | null;
  storageBackend: 'netlify-blobs' | 'env-only' | 'unavailable';
  envOverridesActive: boolean;
}> {
  const { stored, blobsAvailable } = await readSettingsFromBlobs();
  const base = stored
    ? { ...getDefaultChatbotSettings(), ...stored }
    : getDefaultChatbotSettings();
  const { settings, envOverridesActive } = applyEnvConfigFallback(base);
  const storageBackend = blobsAvailable
    ? 'netlify-blobs'
    : envOverridesActive
    ? 'env-only'
    : 'unavailable';

  return { settings, rawStored: stored, storageBackend, envOverridesActive };
}

function getClientIp(req: Request): string {
  const nfIp = req.headers.get('x-nf-client-connection-ip');
  if (nfIp) return nfIp.trim();
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return 'visitor';
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathLast = url.pathname.split('/').filter(Boolean).pop() || '';
  const action = (url.searchParams.get('action') || pathLast || 'status').toLowerCase();

  // Enforce POST-only for message, settings write, and connection test
  if (action === 'status') {
    if (req.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed. Use GET for status.' }, 405);
    }
    const { settings } = await loadEffectiveSettings();
    return jsonResponse(toVisitorStatus(settings));
  }

  if (action === 'message') {
    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed. Use POST for chatbot messages.' }, 405);
    }

    const clientIp = getClientIp(req);
    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    const message = String(body.message || '').trim();
    const sessionId = String(body.sessionId || '').trim();
    const clientMessageId = body.clientMessageId ? String(body.clientMessageId).trim() : undefined;

    if (!sessionId || sessionId.length < 6) {
      return jsonResponse({ error: 'Valid visitor sessionId is required.' }, 400);
    }

    if (!checkRateLimit(`ip:${clientIp}`, 20, 60_000) || !checkRateLimit(`sess:${sessionId}`, 15, 60_000)) {
      return jsonResponse(
        {
          error: 'Too many messages sent in a short time. Please wait a few seconds and try again.'
        },
        429
      );
    }

    const duplicateReply = getDuplicateReply(clientMessageId);
    if (duplicateReply) {
      return jsonResponse({ reply: duplicateReply, deduplicated: true });
    }

    const attachmentCheck = validateIncomingAttachment(body.attachment);
    if (!attachmentCheck.valid) {
      return jsonResponse({ error: attachmentCheck.error || 'Invalid attachment.' }, 400);
    }

    if (!message && !attachmentCheck.attachment) {
      return jsonResponse({ error: 'Please enter a message or attach an image.' }, 400);
    }
    if (message.length > MAX_CHAT_MESSAGE_LENGTH) {
      return jsonResponse(
        { error: `Message is too long (max ${MAX_CHAT_MESSAGE_LENGTH} characters).` },
        400
      );
    }

    const { settings, rawStored, storageBackend } = await loadEffectiveSettings();
    if (!settings.enabled) {
      return jsonResponse({ error: 'The shopping assistant is currently disabled.' }, 503);
    }

    const activeUrl =
      settings.mode === 'production' ? settings.productionWebhookUrl : settings.testWebhookUrl;
    if (!activeUrl) {
      return jsonResponse(
        { error: 'The shopping assistant webhook is not configured yet.' },
        503
      );
    }

    const relayResult = await forwardToN8nWebhook({
      webhookUrl: activeUrl,
      mode: settings.mode,
      allowedHosts: settings.allowedHosts,
      authHeaderName: settings.authHeaderName,
      authHeaderValue: settings.authHeaderValue,
      message,
      sessionId,
      attachment: attachmentCheck.attachment
    });

    if (storageBackend === 'netlify-blobs') {
      const updatedRecord: ChatbotAdminSettings = {
        ...(rawStored || settings),
        connectionStatus: relayResult.ok ? 'connected' : 'error',
        lastTestedAt: new Date().toISOString(),
        lastSuccessAt: relayResult.ok ? new Date().toISOString() : settings.lastSuccessAt,
        lastError: relayResult.ok ? null : relayResult.diagnosticError || 'Webhook call failed.',
        lastHttpStatus: relayResult.httpStatus,
        updatedAt: new Date().toISOString()
      };
      await writeSettingsToBlobs(updatedRecord);
    }

    if (!relayResult.ok || !relayResult.reply) {
      return jsonResponse(
        {
          error:
            relayResult.visitorError ||
            'Unable to reach the shopping assistant right now. Please try again shortly.'
        },
        relayResult.httpStatus === 429 ? 429 : 502
      );
    }

    rememberMessageReply(clientMessageId, relayResult.reply);
    return jsonResponse({
      reply: relayResult.reply,
      sessionId
    });
  }

  // Admin-only routes: settings & test
  if (action === 'settings' || action === 'test') {
    const authResult = await verifyAdminFirebaseBearer(req.headers.get('authorization'));
    if (!authResult.valid) {
      return jsonResponse({ error: 'Unauthorized: Verified admin authentication required.' }, 401);
    }

    if (action === 'settings' && req.method === 'GET') {
      const { settings, storageBackend, envOverridesActive } = await loadEffectiveSettings();
      return jsonResponse(toAdminPublicView(settings, storageBackend, envOverridesActive));
    }

    if (action === 'settings' && req.method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body.' }, 400);
      }

      const { settings: current, rawStored } = await loadEffectiveSettings();
      const base = rawStored || current;

      const enabled = typeof body.enabled === 'boolean' ? body.enabled : base.enabled;
      const mode =
        body.mode === 'production' || body.mode === 'test' ? body.mode : base.mode;
      const testWebhookUrl =
        typeof body.testWebhookUrl === 'string' ? body.testWebhookUrl.trim() : base.testWebhookUrl;
      const productionWebhookUrl =
        typeof body.productionWebhookUrl === 'string'
          ? body.productionWebhookUrl.trim()
          : base.productionWebhookUrl;

      const explicitAllowedHosts = Array.isArray(body.allowedHosts)
        ? body.allowedHosts.map(h => String(h).trim().toLowerCase()).filter(Boolean)
        : typeof body.allowedHosts === 'string'
        ? body.allowedHosts
            .split(',')
            .map(h => h.trim().toLowerCase())
            .filter(Boolean)
        : [];

      // Auto-register trusted hosts from validated admin URLs if allowlist is blank
      const derivedHosts: string[] = [];
      for (const candidateUrl of [testWebhookUrl, productionWebhookUrl]) {
        if (candidateUrl) {
          const check = await validateWebhookUrl(candidateUrl, explicitAllowedHosts);
          if (!check.valid || !check.parsedUrl) {
            return jsonResponse({ error: check.error || 'Invalid webhook URL.' }, 400);
          }
          derivedHosts.push(check.parsedUrl.hostname.toLowerCase());
        }
      }
      const allowedHosts =
        explicitAllowedHosts.length > 0
          ? explicitAllowedHosts
          : Array.from(new Set(derivedHosts));

      const authHeaderName =
        typeof body.authHeaderName === 'string'
          ? body.authHeaderName.trim().slice(0, 80)
          : base.authHeaderName;

      let authHeaderValue = base.authHeaderValue;
      if (body.clearAuthHeaderValue === true) {
        authHeaderValue = '';
      } else if (typeof body.authHeaderValue === 'string' && body.authHeaderValue.trim()) {
        authHeaderValue = body.authHeaderValue.trim().slice(0, 500);
      }

      const chatbotName =
        typeof body.chatbotName === 'string' && body.chatbotName.trim()
          ? body.chatbotName.trim().slice(0, 80)
          : DEFAULT_CHATBOT_NAME;
      const welcomeMessage =
        typeof body.welcomeMessage === 'string' && body.welcomeMessage.trim()
          ? body.welcomeMessage.trim().slice(0, 500)
          : DEFAULT_WELCOME_MESSAGE;

      const activeUrl = mode === 'production' ? productionWebhookUrl : testWebhookUrl;
      const urlsChanged =
        testWebhookUrl !== base.testWebhookUrl ||
        productionWebhookUrl !== base.productionWebhookUrl ||
        mode !== base.mode;

      // Never mark "connected" merely from saving a URL
      const nextStatus = !activeUrl
        ? 'not_configured'
        : urlsChanged
        ? 'not_tested'
        : base.connectionStatus;

      const nextSettings: ChatbotAdminSettings = {
        enabled,
        mode,
        testWebhookUrl,
        productionWebhookUrl,
        allowedHosts,
        authHeaderName,
        authHeaderValue,
        chatbotName,
        welcomeMessage,
        connectionStatus: nextStatus,
        lastSuccessAt: urlsChanged ? base.lastSuccessAt : base.lastSuccessAt,
        lastTestedAt: urlsChanged ? null : base.lastTestedAt,
        lastError: urlsChanged ? null : base.lastError,
        lastHttpStatus: urlsChanged ? null : base.lastHttpStatus,
        updatedAt: new Date().toISOString()
      };

      const saved = await writeSettingsToBlobs(nextSettings);
      if (!saved) {
        return jsonResponse(
          {
            error:
              'Persistent Netlify Blobs storage is unavailable in this environment. Set N8N_WEBHOOK_TEST_URL / N8N_WEBHOOK_PROD_URL as Netlify Environment Variables or deploy via GitHub-connected Netlify.'
          },
          503
        );
      }

      const effective = applyEnvConfigFallback(nextSettings);
      return jsonResponse(
        toAdminPublicView(effective.settings, 'netlify-blobs', effective.envOverridesActive)
      );
    }

    if (action === 'test' && req.method === 'POST') {
      let body: Record<string, unknown> = {};
      try {
        body = (await req.json()) as Record<string, unknown>;
      } catch {
        body = {};
      }

      const { settings, rawStored, storageBackend, envOverridesActive } =
        await loadEffectiveSettings();
      const testMode =
        body.mode === 'production' || body.mode === 'test' ? body.mode : settings.mode;
      const overrideUrl =
        typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';
      const targetUrl =
        overrideUrl ||
        (testMode === 'production' ? settings.productionWebhookUrl : settings.testWebhookUrl);

      if (!targetUrl) {
        return jsonResponse(
          {
            ok: false,
            connectionStatus: 'not_configured',
            error: `No ${testMode === 'production' ? 'Production' : 'Test'} webhook URL is configured yet.`
          },
          400
        );
      }

      const hostsForTest = Array.isArray(body.allowedHosts)
        ? body.allowedHosts.map(h => String(h).trim().toLowerCase()).filter(Boolean)
        : overrideUrl
        ? []
        : settings.allowedHosts;

      const headerName =
        typeof body.authHeaderName === 'string'
          ? body.authHeaderName.trim()
          : settings.authHeaderName;
      const headerValue =
        typeof body.authHeaderValue === 'string' && body.authHeaderValue.trim()
          ? body.authHeaderValue.trim()
          : settings.authHeaderValue;

      const testPrompt =
        typeof body.message === 'string' && body.message.trim() ? body.message.trim() : 'hi';

      const result = await forwardToN8nWebhook({
        webhookUrl: targetUrl,
        mode: testMode,
        allowedHosts: hostsForTest,
        authHeaderName: headerName,
        authHeaderValue: headerValue,
        message: testPrompt,
        sessionId: `admin-test-${Date.now()}`
      });

      const nowIso = new Date().toISOString();
      const updatedRecord: ChatbotAdminSettings = {
        ...(rawStored || settings),
        mode: testMode,
        connectionStatus: result.ok ? 'connected' : 'error',
        lastTestedAt: nowIso,
        lastSuccessAt: result.ok ? nowIso : settings.lastSuccessAt,
        lastError: result.ok ? null : result.diagnosticError || 'Connection test failed.',
        lastHttpStatus: result.httpStatus,
        updatedAt: nowIso
      };

      if (storageBackend === 'netlify-blobs') {
        await writeSettingsToBlobs(updatedRecord);
      }

      const view = toAdminPublicView(
        applyEnvConfigFallback(updatedRecord).settings,
        storageBackend,
        envOverridesActive
      );

      return jsonResponse(
        {
          ok: result.ok,
          reply: result.reply || null,
          httpStatus: result.httpStatus,
          latencyMs: result.latencyMs,
          error: result.diagnosticError || null,
          settings: view
        },
        result.ok ? 200 : 502
      );
    }

    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  return jsonResponse({ error: 'Unknown chatbot endpoint.' }, 404);
}
