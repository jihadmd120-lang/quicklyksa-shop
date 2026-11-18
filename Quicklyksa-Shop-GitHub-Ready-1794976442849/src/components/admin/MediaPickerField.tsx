import React, { useState } from 'react';
import { MediaAsset, MediaAttachment, MediaKind } from '../../types';
import { BUILTIN_MEDIA_ASSETS } from '../../data/seedContent';
import {
  uploadMediaFileToBackend,
  isValidMediaUrl,
  formatBytes
} from '../../utils/urlAndMedia';
import { storeService } from '../../services/storeService';
import { MediaRenderer } from '../MediaRenderer';
import {
  Upload,
  Film,
  Image as ImageIcon,
  FolderOpen,
  Link2,
  X,
  Check
} from 'lucide-react';

interface MediaPickerFieldProps {
  label: string;
  value?: MediaAttachment;
  onChange: (next?: MediaAttachment) => void;
  allowedKinds?: MediaKind[];
  mediaLibrary: MediaAsset[];
  helpText?: string;
  showAltCaption?: boolean;
}

export const MediaPickerField: React.FC<MediaPickerFieldProps> = ({
  label,
  value,
  onChange,
  allowedKinds = ['image', 'video'],
  mediaLibrary,
  helpText,
  showAltCaption = true
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [urlKind, setUrlKind] = useState<MediaKind>(
    allowedKinds.includes('image') ? 'image' : 'video'
  );
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allowImage = allowedKinds.includes('image');
  const allowVideo = allowedKinds.includes('video');

  const allLibraryItems: MediaAsset[] = [
    ...mediaLibrary,
    ...BUILTIN_MEDIA_ASSETS.filter(b => !mediaLibrary.some(m => m.url === b.url))
  ].filter(asset => allowedKinds.includes(asset.kind));

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: MediaKind
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const uploaded = await uploadMediaFileToBackend(file, kind);
      const asset: MediaAsset = {
        id: `media-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, '') || 'Uploaded Media',
        kind: uploaded.kind,
        url: uploaded.url,
        alt: value?.alt || file.name.replace(/\.[^.]+$/, ''),
        caption: value?.caption || '',
        filename: uploaded.filename,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sourceType: 'upload',
        createdAt: new Date().toISOString()
      };
      storeService.saveMediaAsset(asset);
      onChange({
        id: asset.id,
        url: uploaded.url,
        kind: uploaded.kind,
        alt: asset.alt,
        caption: value?.caption,
        posterUrl: value?.posterUrl,
        filename: uploaded.filename,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        sourceType: 'upload'
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Media upload failed.'
      );
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    const check = isValidMediaUrl(urlInput, urlKind);
    if (!check.valid) {
      setErrorMsg(check.reason || 'Invalid media URL.');
      return;
    }
    setErrorMsg(null);
    onChange({
      url: check.sanitized,
      kind: urlKind,
      alt: value?.alt || '',
      caption: value?.caption || '',
      posterUrl: value?.posterUrl || '',
      sourceType: 'external'
    });
    setUrlInput('');
  };

  const handlePickFromLibrary = (asset: MediaAsset) => {
    setErrorMsg(null);
    onChange({
      id: asset.id,
      url: asset.url,
      kind: asset.kind,
      alt: value?.alt || asset.alt,
      caption: value?.caption || asset.caption,
      posterUrl: value?.posterUrl || asset.posterUrl,
      filename: asset.filename,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      sourceType: asset.sourceType
    });
    setShowLibraryPicker(false);
  };

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <label className="font-bold text-slate-800 dark:text-slate-100 block">
            {label}
          </label>
          {helpText && (
            <p className="text-[11px] text-slate-500 mt-0.5">{helpText}</p>
          )}
        </div>
        {value?.url && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="px-2 py-1 rounded border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Remove Media</span>
          </button>
        )}
      </div>

      {/* Current Preview */}
      {value?.url && (
        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 space-y-2">
          <div className="max-w-xs">
            <MediaRenderer
              media={value}
              aspectClassName="aspect-video"
              imgClassName="w-full max-h-40 object-contain rounded"
              showCaption={false}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-500">
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 uppercase">
              {value.kind}
            </span>
            <span className="truncate max-w-xs">{value.url}</span>
            {value.sizeBytes ? <span>({formatBytes(value.sizeBytes)})</span> : null}
          </div>
        </div>
      )}

      {/* Action Buttons: Upload Image / Upload Video / Media Library */}
      <div className="flex flex-wrap items-center gap-2">
        {allowImage && (
          <label className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
              disabled={isUploading}
              onChange={e => handleFileUpload(e, 'image')}
              className="hidden"
            />
          </label>
        )}

        {allowVideo && (
          <label className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Film className="w-3.5 h-3.5" />
            <span>{isUploading ? 'Uploading...' : 'Upload Video'}</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime"
              disabled={isUploading}
              onChange={e => handleFileUpload(e, 'video')}
              className="hidden"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => setShowLibraryPicker(!showLibraryPicker)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-emerald-600" />
          <span>Choose from Media ({allLibraryItems.length})</span>
        </button>
      </div>

      {/* External URL Input */}
      <div className="flex flex-col sm:flex-row gap-2">
        {allowImage && allowVideo && (
          <select
            value={urlKind}
            onChange={e => setUrlKind(e.target.value as MediaKind)}
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          >
            <option value="image">Image URL</option>
            <option value="video">Video / YouTube URL</option>
          </select>
        )}
        <div className="flex flex-1 gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            placeholder={
              urlKind === 'video'
                ? 'https://... (.mp4, YouTube, Vimeo, or /videos/...)'
                : 'https://... or /images/...'
            }
            className="flex-1 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Apply URL</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}

      {/* Library Drawer */}
      {showLibraryPicker && (
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
            <span>Select from Media Library</span>
            <button
              type="button"
              onClick={() => setShowLibraryPicker(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              Close
            </button>
          </div>
          {allLibraryItems.length === 0 ? (
            <p className="text-[11px] text-slate-500 py-2">
              No matching assets in Media Library yet. Upload a file or apply a URL above.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {allLibraryItems.map(asset => {
                const isSelected = value?.url === asset.url;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => handlePickFromLibrary(asset)}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                    }`}
                  >
                    <div className="h-16 rounded bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden">
                      {asset.kind === 'image' ? (
                        <img
                          src={asset.url}
                          alt={asset.alt || asset.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center gap-1 text-[10px] text-indigo-500 font-semibold">
                          <Film className="w-4 h-4" />
                          <span>Video</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {asset.title}
                      </span>
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : asset.kind === 'image' ? (
                        <ImageIcon className="w-3 h-3 text-slate-400 shrink-0" />
                      ) : (
                        <Film className="w-3 h-3 text-indigo-400 shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Alt text, Caption, Poster URL for attached media */}
      {showAltCaption && value?.url && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
              Alt Text (Accessibility)
            </label>
            <input
              type="text"
              value={value.alt || ''}
              onChange={e => onChange({ ...value, alt: e.target.value })}
              placeholder="Describe the image or video..."
              className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
              Caption (Optional)
            </label>
            <input
              type="text"
              value={value.caption || ''}
              onChange={e => onChange({ ...value, caption: e.target.value })}
              placeholder="Optional caption under media"
              className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
            />
          </div>
          {value.kind === 'video' && (
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
                Video Poster Image URL (Optional)
              </label>
              <input
                type="text"
                value={value.posterUrl || ''}
                onChange={e => onChange({ ...value, posterUrl: e.target.value })}
                placeholder="https://... or /images/..."
                className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
