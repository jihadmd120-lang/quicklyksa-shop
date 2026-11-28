import { authService } from './authService';

export type ChatbotMode = 'test' | 'production';
export type ChatbotConnectionStatus = 'not_configured' | 'not_tested' | 'connected' | 'error';

export interface ChatbotVisitorStatus {
  enabled: boolean;
  configured: boolean;
  mode: ChatbotMode;
  chatbotName: string;
  welcomeMessage: string;
  connectionStatus: ChatbotConnectionStatus;
}

export interface ChatbotAdminSettingsView {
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

export interface ChatbotSavePayload {
  enabled: boolean;
  mode: ChatbotMode;
  testWebhookUrl: string;
  productionWebhookUrl: string;
  allowedHosts?: string[];
  authHeaderName?: string;
  authHeaderValue?: string;
  clearAuthHeaderValue?: boolean;
  chatbotName?: string;
  welcomeMessage?: string;
}

export interface ChatbotTestResponse {
  ok: boolean;
  reply?: string | null;
  httpStatus?: number | null;
  latencyMs?: number;
  error?: string | null;
  settings?: ChatbotAdminSettingsView;
}

export interface ChatbotAttachmentPayload {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
}

const SESSION_STORAGE_KEY = 'quicklyksa_chatbot_session_id';

function generateVisitorSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `qk-${crypto.randomUUID()}`;
  }
  return `qk-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateVisitorSessionId(): string {
  if (typeof window === 'undefined') {
    return generateVisitorSessionId();
  }
  try {
    const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateVisitorSessionId();
    window.localStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateVisitorSessionId();
  }
}

export function resetVisitorSessionId(): string {
  const next = generateVisitorSessionId();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export async function fetchChatbotVisitorStatus(): Promise<ChatbotVisitorStatus | null> {
  try {
    const res = await fetch('/api/chatbot/status', {
      method: 'GET',
      cache: 'no-store'
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as ChatbotVisitorStatus;
  } catch {
    return null;
  }
}

export async function sendChatbotMessage(params: {
  message: string;
  sessionId: string;
  clientMessageId: string;
  attachment?: ChatbotAttachmentPayload;
}): Promise<{ ok: boolean; reply?: string; error?: string }> {
  try {
    const res = await fetch('/api/chatbot/message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: params.message,
        sessionId: params.sessionId,
        clientMessageId: params.clientMessageId,
        attachment: params.attachment
      })
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        error: 'The chat service returned an unexpected response. Please try again shortly.'
      };
    }

    const data = (await res.json()) as { reply?: string; error?: string };
    if (!res.ok || !data.reply) {
      return {
        ok: false,
        error:
          data.error ||
          'The shopping assistant could not process your request right now. Please try again.'
      };
    }

    return { ok: true, reply: data.reply };
  } catch {
    return {
      ok: false,
      error: 'Network connection error. Please check your internet and try again.'
    };
  }
}

export async function fetchChatbotAdminSettings(): Promise<{
  ok: boolean;
  data?: ChatbotAdminSettingsView;
  error?: string;
}> {
  try {
    const headers = await authService.getAuthHeadersAsync();
    const res = await fetch('/api/chatbot/settings', {
      method: 'GET',
      headers,
      cache: 'no-store'
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        error:
          'Chatbot backend relay is unreachable. Ensure the site is deployed with Netlify Functions or running the Node backend.'
      };
    }
    const payload = (await res.json()) as ChatbotAdminSettingsView & { error?: string };
    if (!res.ok) {
      return { ok: false, error: payload.error || `Failed to load settings (HTTP ${res.status}).` };
    }
    return { ok: true, data: payload };
  } catch {
    return { ok: false, error: 'Network error while loading chatbot settings.' };
  }
}

export async function saveChatbotAdminSettings(
  body: ChatbotSavePayload
): Promise<{ ok: boolean; data?: ChatbotAdminSettingsView; error?: string }> {
  try {
    const headers = await authService.getAuthHeadersAsync();
    const res = await fetch('/api/chatbot/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify(body)
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        error: 'Backend settings API returned an unexpected non-JSON response.'
      };
    }
    const payload = (await res.json()) as ChatbotAdminSettingsView & { error?: string };
    if (!res.ok) {
      return { ok: false, error: payload.error || `Failed to save settings (HTTP ${res.status}).` };
    }
    return { ok: true, data: payload };
  } catch {
    return { ok: false, error: 'Network error while saving chatbot settings.' };
  }
}

export async function testChatbotWebhookConnection(params: {
  mode: ChatbotMode;
  webhookUrl: string;
  allowedHosts?: string[];
  authHeaderName?: string;
  authHeaderValue?: string;
  message?: string;
}): Promise<ChatbotTestResponse> {
  try {
    const headers = await authService.getAuthHeadersAsync();
    const res = await fetch('/api/chatbot/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: JSON.stringify(params)
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        httpStatus: res.status,
        error: 'Backend test relay did not return JSON. Verify Netlify Functions are deployed.'
      };
    }
    return (await res.json()) as ChatbotTestResponse;
  } catch {
    return {
      ok: false,
      httpStatus: null,
      error: 'Network failure reaching the backend webhook test endpoint.'
    };
  }
}
