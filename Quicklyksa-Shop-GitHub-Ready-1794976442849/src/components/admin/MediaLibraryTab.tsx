import React, { useState } from 'react';
import { MediaAsset, MediaKind } from '../../types';
import { BUILTIN_MEDIA_ASSETS } from '../../data/seedContent';
import {
  formatBytes,
  isValidMediaUrl,
  uploadMediaFileToBackend
} from '../../utils/urlAndMedia';
import { storeService } from '../../services/storeService';
import { MediaRenderer } from '../MediaRenderer';
import {
  Upload,
  Film,
  Image as ImageIcon,
  Link2,
  Copy,
  Check,
  Edit3,
  Trash2,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';

interface MediaLibraryTabProps {
  mediaLibrary: MediaAsset[];
}

export const MediaLibraryTab: React.FC<MediaLibraryTabProps> = ({ mediaLibrary }) => {
  const [filterKind, setFilterKind] = useState<'all' | 'image' | 'video'>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add External URL state
  const [extUrl, setExtUrl] = useState('');
  const [extTitle, setExtTitle] = useState('');
  const [extKind, setExtKind] = useState<MediaKind>('image');
  const [extAlt, setExtAlt] = useState('');
  const [extPoster, setExtPoster] = useState('');

  // Edit / Replace Modal
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [editForm, setEditForm] = useState<Partial<MediaAsset>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaAsset | null>(null);
  const [alsoDeleteFromDisk, setAlsoDeleteFromDisk] = useState(true);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleUploadFiles = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: MediaKind
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadError(null);
    let successCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadMediaFileToBackend(file, kind);
        const asset: MediaAsset = {
          id: `media-${Date.now()}-${i}`,
          title: file.name.replace(/\.[^.]+$/, '') || 'Uploaded Media',
          kind: uploaded.kind,
          url: uploaded.url,
          alt: file.name.replace(/\.[^.]+$/, ''),
          caption: '',
          filename: uploaded.filename,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          sourceType: 'upload',
          createdAt: new Date().toISOString()
        };
        storeService.saveMediaAsset(asset);
        successCount++;
      }
      if (successCount > 0) {
        flash(`Uploaded ${successCount} ${kind} file${successCount === 1 ? '' : 's'} to server storage.`);
      }
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : 'Media upload failed. Check file size/type or server login.'
      );
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddExternalUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const check = isValidMediaUrl(extUrl, extKind);
    if (!check.valid) {
      setUploadError(check.reason || 'Invalid external media URL.');
      return;
    }
    setUploadError(null);
    const asset: MediaAsset = {
      id: `media-${Date.now()}`,
      title: extTitle.trim() || `${extKind === 'video' ? 'Video' : 'Image'} Link`,
      kind: extKind,
      url: check.sanitized,
      alt: extAlt.trim() || extTitle.trim() || 'External media',
      posterUrl: extKind === 'video' && extPoster.trim() ? extPoster.trim() : undefined,
      sourceType: 'external',
      createdAt: new Date().toISOString()
    };
    storeService.saveMediaAsset(asset);
    setExtUrl('');
    setExtTitle('');
    setExtAlt('');
    setExtPoster('');
    flash('Added external media link to library.');
  };

  const handleReplaceAssetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingAsset) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const uploaded = await uploadMediaFileToBackend(file);
      setEditForm(prev => ({
        ...prev,
        url: uploaded.url,
        kind: uploaded.kind,
        filename: uploaded.filename,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sourceType: 'upload'
      }));
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Replacement upload failed.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveEditAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const nextUrl = editForm.url?.trim() || editingAsset.url;
    const check = isValidMediaUrl(nextUrl, (editForm.kind as MediaKind) || editingAsset.kind);
    if (!check.valid) {
      setUploadError(check.reason || 'Invalid media URL.');
      return;
    }
    storeService.saveMediaAsset({
      ...editingAsset,
      title: editForm.title?.trim() || editingAsset.title,
      kind: (editForm.kind as MediaKind) || editingAsset.kind,
      url: check.sanitized,
      alt: editForm.alt?.trim() || '',
      caption: editForm.caption?.trim() || '',
      posterUrl: editForm.posterUrl?.trim() || undefined,
      filename: editForm.filename,
      mimeType: editForm.mimeType,
      sizeBytes: editForm.sizeBytes,
      sourceType: editForm.sourceType || editingAsset.sourceType
    });
    setEditingAsset(null);
    flash('Media metadata updated.');
  };

  const handleCopyUrl = (asset: MediaAsset) => {
    navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredUserMedia = mediaLibrary.filter(m =>
    filterKind === 'all' ? true : m.kind === filterKind
  );
  const filteredBuiltIn = BUILTIN_MEDIA_ASSETS.filter(b =>
    (filterKind === 'all' ? true : b.kind === filterKind) &&
    !mediaLibrary.some(m => m.url === b.url)
  );

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {uploadError && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Upload & External URL Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Direct File Uploads */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Direct Image &amp; Video Uploads
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Images (JPG, PNG, WEBP, GIF, SVG up to 10 MB) and Videos (MP4, WEBM, OGG, MOV up to 50 MB) upload directly to the Node server — never stuffed into browser storage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-emerald-400/70 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer text-center hover:border-emerald-500 transition-colors">
              <ImageIcon className="w-6 h-6 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {isUploading ? 'Uploading...' : 'Upload Images'}
              </span>
              <span className="text-[10px] text-slate-500">JPG, PNG, WEBP, GIF, SVG (≤10MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                multiple
                disabled={isUploading}
                onChange={e => handleUploadFiles(e, 'image')}
                className="hidden"
              />
            </label>

            <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-indigo-400/70 bg-indigo-50/40 dark:bg-indigo-950/20 cursor-pointer text-center hover:border-indigo-500 transition-colors">
              <Film className="w-6 h-6 text-indigo-600" />
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {isUploading ? 'Uploading...' : 'Upload Videos'}
              </span>
              <span className="text-[10px] text-slate-500">MP4, WEBM, OGG, MOV (≤50MB)</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/ogg,video/quicktime"
                multiple
                disabled={isUploading}
                onChange={e => handleUploadFiles(e, 'video')}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Add External Media URL */}
        <form
          onSubmit={handleAddExternalUrl}
          className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3 text-xs"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <span>Add External Image / Video URL</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Supports HTTPS image URLs, MP4/WEBM streams, YouTube, and Vimeo links.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={extKind}
              onChange={e => setExtKind(e.target.value as MediaKind)}
              className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="image">Image URL</option>
              <option value="video">Video / Embed URL</option>
            </select>
            <input
              type="text"
              value={extTitle}
              onChange={e => setExtTitle(e.target.value)}
              placeholder="Asset Title (optional)"
              className="sm:col-span-2 p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <input
            type="text"
            required
            value={extUrl}
            onChange={e => setExtUrl(e.target.value)}
            placeholder={
              extKind === 'video'
                ? 'https://www.youtube.com/watch?v=... or https://.../video.mp4'
                : 'https://.../photo.jpg'
            }
            className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={extAlt}
              onChange={e => setExtAlt(e.target.value)}
              placeholder="Alt text description"
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            {extKind === 'video' && (
              <input
                type="text"
                value={extPoster}
                onChange={e => setExtPoster(e.target.value)}
                placeholder="Poster image URL (optional)"
                className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 dark:bg-emerald-600 text-white font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add External Media</span>
            </button>
          </div>
        </form>
      </div>

      {/* Library Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Media Library ({filteredUserMedia.length} custom · {filteredBuiltIn.length} built-in)
            </h2>
            <p className="text-xs text-slate-500">
              Preview, copy URLs, edit alt text/posters, replace files, or attach items inside Homepage, Categories, Products, Guides, and Ads.
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'image', 'video'] as const).map(kind => (
              <button
                key={kind}
                type="button"
                onClick={() => setFilterKind(kind)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize cursor-pointer border ${
                  filterKind === kind
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>

        {filteredUserMedia.length === 0 && filteredBuiltIn.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
            No media items match this filter yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...filteredUserMedia, ...filteredBuiltIn].map(asset => {
              const isBuiltIn = asset.sourceType === 'builtin';
              return (
                <div
                  key={asset.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden flex flex-col justify-between"
                >
                  <div className="bg-slate-950/90">
                    <MediaRenderer
                      media={{
                        url: asset.url,
                        kind: asset.kind,
                        alt: asset.alt,
                        posterUrl: asset.posterUrl,
                        caption: asset.caption
                      }}
                      imgClassName="w-full h-44 object-contain bg-slate-100 dark:bg-slate-900"
                      aspectClassName="aspect-video"
                      showCaption={false}
                    />
                  </div>
                  <div className="p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {asset.title}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 uppercase shrink-0">
                        {asset.kind} · {asset.sourceType}
                      </span>
                    </div>
                    <p className="text-[10px] font-mono text-slate-500 truncate">{asset.url}</p>
                    {asset.sizeBytes ? (
                      <p className="text-[10px] text-slate-400">Size: {formatBytes(asset.sizeBytes)}</p>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(asset)}
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === asset.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </button>

                      {!isBuiltIn && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAsset(asset);
                              setEditForm({ ...asset });
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit / Replace</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(asset)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete Media"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit / Replace Media Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Edit / Replace Media Asset
            </h3>
            <form onSubmit={handleSaveEditAsset} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editForm.title || ''}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Media URL</label>
                <input
                  type="text"
                  required
                  value={editForm.url || ''}
                  onChange={e => setEditForm({ ...editForm, url: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-semibold cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isUploading ? 'Uploading...' : 'Upload Replacement File'}</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  disabled={isUploading}
                  onChange={handleReplaceAssetFile}
                  className="hidden"
                />
              </label>
              <div>
                <label className="block font-semibold mb-1">Alt Text</label>
                <input
                  type="text"
                  value={editForm.alt || ''}
                  onChange={e => setEditForm({ ...editForm, alt: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Caption</label>
                <input
                  type="text"
                  value={editForm.caption || ''}
                  onChange={e => setEditForm({ ...editForm, caption: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              {editForm.kind === 'video' && (
                <div>
                  <label className="block font-semibold mb-1">Poster Image URL (Optional)</label>
                  <input
                    type="text"
                    value={editForm.posterUrl || ''}
                    onChange={e => setEditForm({ ...editForm, posterUrl: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Media Confirmation */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800 shadow-2xl text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Remove Media Item?
            </h3>
            <p className="text-slate-600 dark:text-slate-300">
              Remove &ldquo;{pendingDelete.title}&rdquo; from the Media Library?
            </p>
            {pendingDelete.sourceType === 'upload' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoDeleteFromDisk}
                  onChange={e => setAlsoDeleteFromDisk(e.target.checked)}
                  className="w-4 h-4 accent-rose-600"
                />
                <span>Also delete uploaded file from server storage</span>
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  storeService.deleteMediaAsset(pendingDelete.id, alsoDeleteFromDisk);
                  setPendingDelete(null);
                  flash('Media item removed.');
                }}
                className="px-4 py-2 bg-rose-600 text-white font-bold rounded-lg cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
