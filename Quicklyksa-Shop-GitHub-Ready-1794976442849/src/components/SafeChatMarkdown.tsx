import React from 'react';
import { sanitizePublicUrl } from '../utils/urlAndMedia';

interface SafeChatMarkdownProps {
  text: string;
  isUserBubble?: boolean;
  onNavigateRoute?: (url: string) => void;
}

const TOKEN_REGEX =
  /(\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<>()]+|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;

function trimTrailingPunctuation(url: string): { cleanUrl: string; trailing: string } {
  const match = url.match(/^(.*?)([.,!?;:)\]]+)?$/);
  if (!match) return { cleanUrl: url, trailing: '' };
  return {
    cleanUrl: match[1] || url,
    trailing: match[2] || ''
  };
}

function renderInlineTokens(
  line: string,
  isUserBubble: boolean,
  onNavigateRoute?: (url: string) => void
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(TOKEN_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      nodes.push(line.slice(lastIndex, idx));
    }

    const token = match[0];
    const key = `${idx}-${token.slice(0, 12)}`;

    if (token.startsWith('[') && token.includes('](') && token.endsWith(')')) {
      const splitIdx = token.indexOf('](');
      const label = token.slice(1, splitIdx);
      const rawUrl = token.slice(splitIdx + 2, -1);
      const safe = sanitizePublicUrl(rawUrl, false);
      if (safe) {
        if (safe.startsWith('/') && onNavigateRoute) {
          nodes.push(
            <button
              key={key}
              type="button"
              onClick={() => onNavigateRoute(safe)}
              className={`underline font-semibold break-all text-start cursor-pointer ${
                isUserBubble
                  ? 'text-white hover:text-emerald-100'
                  : 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300'
              }`}
            >
              {label}
            </button>
          );
        } else {
          nodes.push(
            <a
              key={key}
              href={safe}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline font-semibold break-words ${
                isUserBubble
                  ? 'text-white hover:text-emerald-100'
                  : 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300'
              }`}
            >
              {label}
            </a>
          );
        }
      } else {
        nodes.push(label);
      }
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      const { cleanUrl, trailing } = trimTrailingPunctuation(token);
      const safe = sanitizePublicUrl(cleanUrl, false);
      if (safe) {
        nodes.push(
          <React.Fragment key={key}>
            <a
              href={safe}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline font-medium break-all ${
                isUserBubble
                  ? 'text-white hover:text-emerald-100'
                  : 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300'
              }`}
            >
              {cleanUrl}
            </a>
            {trailing}
          </React.Fragment>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
            isUserBubble
              ? 'bg-emerald-700/70 text-white'
              : 'bg-slate-200/80 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

export const SafeChatMarkdown: React.FC<SafeChatMarkdownProps> = ({
  text,
  isUserBubble = false,
  onNavigateRoute
}) => {
  const blocks = (text || '').split(/\n{2,}/).filter(b => b.trim().length > 0);

  return (
    <div className="space-y-2 leading-relaxed break-words">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n');
        const isBulletList = lines.every(l => /^\s*[-*•]\s+/.test(l));
        const isNumberedList = lines.every(l => /^\s*\d+\.\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="list-disc ps-4 space-y-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineTokens(
                    line.replace(/^\s*[-*•]\s+/, ''),
                    isUserBubble,
                    onNavigateRoute
                  )}
                </li>
              ))}
            </ul>
          );
        }

        if (isNumberedList) {
          return (
            <ol key={bIdx} className="list-decimal ps-4 space-y-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineTokens(
                    line.replace(/^\s*\d+\.\s+/, ''),
                    isUserBubble,
                    onNavigateRoute
                  )}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineTokens(line, isUserBubble, onNavigateRoute)}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};
