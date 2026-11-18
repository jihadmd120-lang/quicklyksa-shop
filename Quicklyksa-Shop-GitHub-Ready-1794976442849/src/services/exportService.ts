import JSZip from 'jszip';
import { storeService } from './storeService';
import { authService } from './authService';

export type ExportZipMode = 'full' | 'github';

export async function generateSourceCodeZip(mode: ExportZipMode = 'full'): Promise<Blob> {
  const authHeaders = await authService.getAuthHeadersAsync();

  try {
    await storeService.syncToSourceFiles();
  } catch (err) {
    console.warn('Pre-zip cloud sync note:', err);
  }

  // Ensure the local preview server's source files (storeData.json / initialData.ts)
  // reflect the latest live Firebase/store state before packaging the ZIP
  if (authHeaders.Authorization) {
    try {
      const settings = { ...storeService.getSettings() };
      delete settings.adminPassword;
      delete settings.adminEmail;

      await fetch('/api/sync-source', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({
          products: storeService.getProducts(),
          categories: storeService.getCategories(),
          homepageSections: storeService.getHomepageSections(),
          ads: storeService.getAds(),
          retailerLinks: storeService.getRetailerLinks(),
          buyingGuides: storeService.getBuyingGuides(),
          customPages: storeService.getCustomPages(),
          mediaLibrary: storeService.getMediaLibrary(),
          settings,
          reviews: storeService.getAllReviews()
        })
      });
    } catch {
      // Continue to /api/source-zip attempt
    }
  }

  try {
    const endpoint = mode === 'github' ? '/api/source-zip?mode=github' : '/api/source-zip';
    const res = await fetch(endpoint, {
      headers: authHeaders
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/zip')) {
      const blob = await res.blob();
      if (blob && blob.size > 10000) {
        return blob;
      }
    } else if (res.status === 401) {
      throw new Error('Admin authorization expired. Please sign in with Google again and retry.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Admin authorization')) {
      throw err;
    }
    console.warn('Server zip generator unavailable:', err);
  }

  // Fallback JSON backup package when triggered from static hosting (no Node build server)
  const zip = new JSZip();
  const products = storeService.getProducts();
  const categories = storeService.getCategories();
  const homepageSections = storeService.getHomepageSections();
  const ads = storeService.getAds();
  const retailerLinks = storeService.getRetailerLinks();
  const buyingGuides = storeService.getBuyingGuides();
  const customPages = storeService.getCustomPages();
  const mediaLibrary = storeService.getMediaLibrary();
  const settings = { ...storeService.getSettings() };
  delete settings.adminPassword;
  delete settings.adminEmail;

  const storeData = {
    settings,
    categories,
    products,
    homepageSections,
    ads,
    retailerLinks,
    buyingGuides,
    customPages,
    mediaLibrary,
    exportedAt: new Date().toISOString()
  };

  zip.file('src/data/storeData.json', JSON.stringify(storeData, null, 2));
  zip.file(
    '.env.example',
    `# Quicklyksa Shop Configuration\nVITE_STORE_NAME="${settings.storeName}"\n`
  );
  zip.file(
    'README.md',
    `# ${settings.storeName} - Data Backup\n\nThis archive was generated from static hosting (without a Node build server).\nTo export the full source code and pre-built dist/ folder, click "Download Project .ZIP" from the AI Studio Preview.\n`
  );

  return await zip.generateAsync({ type: 'blob' });
}

export function triggerDownload(blob: Blob, filename = 'Quicklyksa-Shop-Complete-Source.zip'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
