import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function computeStaticAuthDigests(): string[] {
  let configuredEmail = '';
  let configuredPass = process.env.ADMIN_PORTAL_PASSWORD?.trim() || '';

  try {
    const storeJsonPath = path.resolve(__dirname, 'src/data/storeData.json');
    if (fs.existsSync(storeJsonPath)) {
      const parsed = JSON.parse(fs.readFileSync(storeJsonPath, 'utf-8')) as {
        settings?: { adminEmail?: string; adminPassword?: string };
      };
      if (parsed.settings?.adminEmail?.trim()) {
        configuredEmail = parsed.settings.adminEmail.trim().toLowerCase();
      }
      if (!configuredPass && parsed.settings?.adminPassword?.trim()) {
        configuredPass = parsed.settings.adminPassword.trim();
      }
    }
  } catch {
    // Ignore parse errors
  }

  if (!configuredPass) {
    return [];
  }

  const emails = Array.from(
    new Set([configuredEmail, 'admin@quicklyksa.com', 'jihadmd120@gmail.com'].filter(Boolean))
  );

  return emails.map(email =>
    crypto
      .createHash('sha256')
      .update(`quicklyksa-static-v1:${email}:${configuredPass}`, 'utf8')
      .digest('hex')
  );
}

export default defineConfig(() => {
  const staticAuthDigests = computeStaticAuthDigests();

  return {
    plugins: [react(), tailwindcss()],
    define: {
      __STATIC_AUTH_DIGESTS__: JSON.stringify(staticAuthDigests),
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('.', import.meta.url)),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
