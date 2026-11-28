import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Wifi,
  WifiOff
} from 'lucide-react';
import {
  ChatbotAdminSettingsView,
  ChatbotConnectionStatus,
  ChatbotMode,
  fetchChatbotAdminSettings,
  saveChatbotAdminSettings,
  testChatbotWebhookConnection
} from '../../services/chatbotService';

function getStatusBadge(status: ChatbotConnectionStatus) {
  switch (status) {
    case 'connected':
      return {
        label: 'Connected',
        cls: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
        Icon: Wifi
      };
    case 'error':
      return {
        label: 'Connection Error',
        cls: 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800',
        Icon: WifiOff
      };
    case 'not_tested':
      return {
        label: 'Not Tested Yet',
        cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800',
        Icon: AlertTriangle
      };
    default:
      return {
        label: 'Not Configured',
        cls: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
        Icon: WifiOff
      };
  }
}

export const ChatbotSettingsTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testResultBanner, setTestResultBanner] = useState<{
    ok: boolean;
    message: string;
    reply?: string | null;
  } | null>(null);

  const [serverState, setServerState] = useState<ChatbotAdminSettingsView | null>(null);

  // Essential settings only
  const [enabled, setEnabled] = useState(true);
  const [mode, setMode] = useState<ChatbotMode>('test');
  const [testWebhookUrl, setTestWebhookUrl] = useState('');
  const [productionWebhookUrl, setProductionWebhookUrl] = useState('');

  const applyServerView = useCallback((view: ChatbotAdminSettingsView) => {
    setServerState(view);
    setEnabled(view.enabled);
    setMode(view.mode);
    setTestWebhookUrl(view.testWebhookUrl || '');
    setProductionWebhookUrl(view.productionWebhookUrl || '');
  }, []);

  const refreshSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await fetchChatbotAdminSettings();
    if (res.ok && res.data) {
      applyServerView(res.data);
    } else {
      setLoadError(res.error || 'Could not load chatbot settings from the backend relay.');
    }
    setLoading(false);
  }, [applyServerView]);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveNotice(null);
    setSaveError(null);
    setTestResultBanner(null);

    const res = await saveChatbotAdminSettings({
      enabled,
      mode,
      testWebhookUrl: testWebhookUrl.trim(),
      productionWebhookUrl: productionWebhookUrl.trim()
    });

    if (res.ok && res.data) {
      applyServerView(res.data);
      setSaveNotice('Settings saved! You can now test or use the chatbot live on the website.');
      window.dispatchEvent(new Event('quicklyksa:chatbot-settings-updated'));
    } else {
      setSaveError(res.error || 'Failed to save chatbot settings.');
    }
    setSaving(false);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResultBanner(null);
    setSaveError(null);

    const activeUrl =
      mode === 'production' ? productionWebhookUrl.trim() : testWebhookUrl.trim();

    if (!activeUrl) {
      setTestResultBanner({
        ok: false,
        message: `Please enter a ${mode === 'production' ? 'Production' : 'Test'} Webhook URL before testing.`
      });
      setTesting(false);
      return;
    }

    const res = await testChatbotWebhookConnection({
      mode,
      webhookUrl: activeUrl,
      message: 'hi'
    });

    if (res.settings) {
      applyServerView(res.settings);
    }

    if (res.ok) {
      setTestResultBanner({
        ok: true,
        message: `Connected! HTTP ${res.httpStatus ?? 200} (${res.latencyMs ?? 0} ms)`,
        reply: res.reply
      });
      window.dispatchEvent(new Event('quicklyksa:chatbot-settings-updated'));
    } else {
      setTestResultBanner({
        ok: false,
        message: res.error || 'Webhook connection test failed.'
      });
    }

    setTesting(false);
  };

  const badge = getStatusBadge(serverState?.connectionStatus || 'not_configured');
  const BadgeIcon = badge.Icon;

  return (
    <div className="space-y-6">
      {/* Header & Status */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <Bot className="w-4 h-4" />
              <span>n8n AI Shopping Assistant</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Chatbot Webhook Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage your n8n webhook URLs and turn the floating shopping assistant on or off.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${badge.cls}`}
            >
              <BadgeIcon className="w-3.5 h-3.5" />
              <span>{badge.label}</span>
            </span>

            <button
              type="button"
              onClick={() => void refreshSettings()}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
        )}

        {serverState?.lastError && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>
                Connection Issue
                {serverState.lastHttpStatus ? ` (HTTP ${serverState.lastHttpStatus})` : ''}
              </span>
            </p>
            <p className="font-mono text-[11px] break-words">{serverState.lastError}</p>
          </div>
        )}

        {serverState?.storageBackend === 'unavailable' && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            <p className="font-bold mb-1">Persistent Storage Notice</p>
            <p>
              Server-side blob storage is not active in this runtime. Deploy via GitHub-connected Netlify or set{' '}
              <code>N8N_WEBHOOK_TEST_URL</code> / <code>N8N_WEBHOOK_PROD_URL</code> in Netlify Environment Variables.
            </p>
          </div>
        )}
      </div>

      {/* Essential Configuration Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 text-xs"
      >
        {/* Enable Toggle & Mode Selector */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-sm">
                Enable Chatbot on Website
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Shows the floating AI Assistant button to website visitors.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={enabled}
                onChange={e => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
            </label>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-2">
            <p className="font-bold text-slate-900 dark:text-white text-sm">Connection Mode</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('test')}
                className={`px-3 py-2 rounded-lg font-bold border text-xs cursor-pointer transition-all ${
                  mode === 'test'
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Test Mode
              </button>
              <button
                type="button"
                onClick={() => setMode('production')}
                className={`px-3 py-2 rounded-lg font-bold border text-xs cursor-pointer transition-all ${
                  mode === 'production'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Production Mode
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {mode === 'test'
                ? 'Uses the Test Webhook URL (requires listening for test event in n8n).'
                : 'Uses the live Production Webhook URL (n8n workflow must be Active).'}
            </p>
          </div>
        </div>

        {/* Webhook URLs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-800 dark:text-slate-200">
              Test Webhook URL
            </label>
            <input
              type="url"
              value={testWebhookUrl}
              onChange={e => setTestWebhookUrl(e.target.value)}
              placeholder="https://example.com/webhook-test/your-webhook-id"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-slate-800 dark:text-slate-200">
              Production Webhook URL
            </label>
            <input
              type="url"
              value={productionWebhookUrl}
              onChange={e => setProductionWebhookUrl(e.target.value)}
              placeholder="https://example.com/webhook/your-webhook-id"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={testing || saving}
            className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {testing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 text-emerald-400" />
            )}
            <span>{testing ? 'Testing...' : 'Test Connection'}</span>
          </button>

          <button
            type="submit"
            disabled={saving || testing}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>

        {saveNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{saveNotice}</span>
          </div>
        )}

        {saveError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {testResultBanner && (
          <div
            className={`p-4 rounded-xl border space-y-1.5 ${
              testResultBanner.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <p className="font-bold flex items-center gap-2">
              {testResultBanner.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              )}
              <span>{testResultBanner.message}</span>
            </p>
            {testResultBanner.reply && (
              <p className="text-xs">
                <strong>n8n Reply:</strong> {testResultBanner.reply}
              </p>
            )}
          </div>
        )}
      </form>
    </div>
  );
};
