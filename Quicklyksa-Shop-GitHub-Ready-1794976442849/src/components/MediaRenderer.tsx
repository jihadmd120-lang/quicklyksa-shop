import React, { useState } from 'react';
import { MediaAttachment } from '../types';
import { getVideoEmbedInfo, resolveMediaSrc } from '../utils/urlAndMedia';
import { ImageOff, Film } from 'lucide-react';

interface MediaRendererProps {
  media?: MediaAttachment;
  fallbackUrl?: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  aspectClassName?: string;
  showCaption?: boolean;
}

export const MediaRenderer: React.FC<MediaRendererProps> = ({
  media,
  fallbackUrl,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  aspectClassName = 'aspect-video',
  showCaption = true
}) => {
  const [hasError, setHasError] = useState(false);

  const src = resolveMediaSrc(media?.url || fallbackUrl);
  if (!src) return null;

  const kind = media?.kind || 'image';
  const resolvedAlt = media?.alt || alt || 'Site media';
  const poster = media?.posterUrl ? resolveMediaSrc(media.posterUrl) : undefined;
  const caption = media?.caption?.trim();

  if (kind === 'video') {
    const embed = getVideoEmbedInfo(src);
    if (!embed) return null;

    return (
      <figure className={`overflow-hidden ${className}`}>
        <div className={`relative w-full ${aspectClassName} bg-slate-950 overflow-hidden`}>
          {embed.mode === 'youtube' || embed.mode === 'vimeo' ? (
            <iframe
              src={embed.embedUrl}
              title={resolvedAlt}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : hasError ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400 text-xs p-4">
              <Film className="w-6 h-6" />
              <span>Video could not be loaded.</span>
            </div>
          ) : (
            <video
              src={embed.embedUrl}
              poster={poster}
              controls
              muted
              playsInline
              preload="metadata"
              onError={() => setHasError(true)}
              className="w-full h-full object-cover"
            >
              Your browser does not support video playback.
            </video>
          )}
        </div>
        {showCaption && caption && (
          <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 px-1">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className={`overflow-hidden ${className}`}>
      {hasError ? (
        <div
          className={`w-full ${aspectClassName} bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center gap-1.5 text-slate-400 text-xs p-4`}
        >
          <ImageOff className="w-5 h-5" />
          <span>Image unavailable</span>
        </div>
      ) : (
        <img
          src={src}
          alt={resolvedAlt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={imgClassName}
        />
      )}
      {showCaption && caption && (
        <figcaption className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 px-1">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
