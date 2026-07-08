'use client';
import { useState } from 'react';

function getPageUrl(): string {
  if (typeof window === 'undefined') return '';
  return window.location.href;
}

export function ShareRow() {
  const [copied, setCopied] = useState(false);

  function openShare(platform: 'facebook' | 'twitter' | 'whatsapp' | 'gmail') {
    const url = encodeURIComponent(getPageUrl());
    const urls: Record<typeof platform, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?url=${url}`,
      whatsapp: `https://wa.me/?text=${url}`,
      gmail: `https://mail.google.com/mail/?view=cm&body=${url}`,
    };
    window.open(urls[platform], '_blank', 'width=600,height=400,noopener,noreferrer');
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(getPageUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available — silently ignore
    }
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs mr-1" style={{ color: 'var(--color-muted)' }}>
        Share:
      </span>

      {/* Facebook */}
      <button
        onClick={() => openShare('facebook')}
        className="w-8 h-8 rounded flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{ backgroundColor: '#1877F2' }}
        aria-label="Share on Facebook"
        title="Share on Facebook"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
          <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
        </svg>
      </button>

      {/* Twitter / X */}
      <button
        onClick={() => openShare('twitter')}
        className="w-8 h-8 rounded flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{ backgroundColor: '#000' }}
        aria-label="Share on X (Twitter)"
        title="Share on X (Twitter)"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </button>

      {/* WhatsApp */}
      <button
        onClick={() => openShare('whatsapp')}
        className="w-8 h-8 rounded flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{ backgroundColor: '#25D366' }}
        aria-label="Share on WhatsApp"
        title="Share on WhatsApp"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </button>

      {/* Gmail */}
      <button
        onClick={() => openShare('gmail')}
        className="w-8 h-8 rounded flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{ backgroundColor: '#EA4335' }}
        aria-label="Share via Gmail"
        title="Share via Gmail"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white">
          <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 010 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
        </svg>
      </button>

      {/* Copy Link */}
      <button
        onClick={() => void copyLink()}
        className="w-8 h-8 rounded flex items-center justify-center hover:opacity-80 transition-opacity"
        style={{ backgroundColor: '#6b7280' }}
        aria-label={copied ? 'Copied!' : 'Copy link'}
        title={copied ? 'Copied!' : 'Copy link'}
      >
        {copied ? (
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4"
            fill="none"
            stroke="white"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4"
            fill="none"
            stroke="white"
            strokeWidth={2}
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        )}
      </button>

      {copied && (
        <span className="text-xs text-green-600 ml-1">Copied!</span>
      )}
    </div>
  );
}
