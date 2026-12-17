'use client';

import React, { useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Image as ImageIcon,
  Upload,
  FolderOpen,
  Link as LinkIcon,
  Loader2,
  X,
  Eye,
  Columns2,
  Code2,
  Search,
} from 'lucide-react';
import { apiClient, getImageDisplayUrl } from '@/lib/api-client';

interface MediaFileItem {
  _id?: string;
  id?: string;
  filename: string;
  originalName?: string;
  mimeType: string;
  url: string;
  altText?: string;
}

interface ArticleBodyEditorProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

type ViewMode = 'write' | 'split' | 'preview';
type ImageTab = 'upload' | 'library' | 'url';

function isSafeLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return false;
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  // Allow relative filenames without a URI scheme (e.g. "uploads/photo.webp")
  return !trimmed.includes(':');
}

function sanitizeAltText(alt: string): string {
  return alt.replace(/[\[\]]/g, '').trim() || 'Article image';
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const pattern =
    /(!\[[^\]]*\]\([^)\s]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\([^)\s]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    // Inline image ![alt](url)
    const imgMatch = part.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch) {
      const [, alt, rawUrl] = imgMatch;
      if (!isSafeImageUrl(rawUrl)) return <span key={key}>{part}</span>;
      return (
        <figure key={key} className="my-3">
          <img
            src={getImageDisplayUrl(rawUrl)}
            alt={alt || 'Article image'}
            className="max-h-80 w-auto rounded-lg border border-slate-200 dark:border-slate-700 object-contain"
          />
          {alt && (
            <figcaption className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {alt}
            </figcaption>
          )}
        </figure>
      );
    }

    // Bold **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-bold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    // Inline code `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-xs font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Link [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const [, label, rawUrl] = linkMatch;
      if (!isSafeLinkUrl(rawUrl)) return <span key={key}>{label}</span>;
      return (
        <a
          key={key}
          href={rawUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-susrutha-brand underline hover:opacity-80"
        >
          {label}
        </a>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function ArticleMarkdownPreview({ content }: { content: string }) {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-slate-400">
        Live preview will appear here as you write...
      </p>
    );
  }

  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const headingClasses: Record<number, string> = {
        1: 'text-xl font-bold text-slate-900 dark:text-white mt-4 mb-2',
        2: 'text-lg font-bold text-slate-900 dark:text-white mt-4 mb-1.5',
        3: 'text-base font-bold text-slate-900 dark:text-white mt-3 mb-1',
        4: 'text-sm font-bold text-slate-900 dark:text-white mt-3 mb-1',
      };
      const Tag = (`h${level}` as keyof JSX.IntrinsicElements);
      blocks.push(
        <Tag key={`h-${i}`} className={headingClasses[level]}>
          {renderInline(text, `h-${i}`)}
        </Tag>
      );
      i++;
      continue;
    }

    // Standalone image line
    const imgOnlyMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgOnlyMatch) {
      const [, alt, rawUrl] = imgOnlyMatch;
      if (isSafeImageUrl(rawUrl)) {
        blocks.push(
          <figure key={`img-${i}`} className="my-3">
            <img
              src={getImageDisplayUrl(rawUrl)}
              alt={alt || 'Article image'}
              className="max-h-80 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 object-contain"
            />
            {alt && (
              <figcaption className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
                {alt}
              </figcaption>
            )}
          </figure>
        );
        i++;
        continue;
      }
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${startIdx}`} className="my-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${startIdx}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${startIdx}`} className="my-2 list-decimal space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${startIdx}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect contiguous non-empty, non-block lines)
    const paraLines: string[] = [];
    const startIdx = i;
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^#{1,4}\s+/.test(cur) ||
        /^!\[[^\]]*\]\([^)\s]+\)$/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p-${startIdx}`} className="my-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {paraLines.map((pLine, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(pLine, `p-${startIdx}-${idx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
}

export function ArticleBodyEditor({
  label = 'Full Article Body',
  value,
  onChange,
  placeholder = 'Write your article content...',
}: ArticleBodyEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const savedSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imageTab, setImageTab] = useState<ImageTab>('upload');

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('');

  // External URL state
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');

  // Media Library state
  const [mediaItems, setMediaItems] = useState<MediaFileItem[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const restoreFocusAndSelection = (start: number, end: number) => {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  };

  const wrapSelection = (marker: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${marker}${fallbackText}${marker}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    const markerLen = marker.length;

    // Toggle off if already wrapped right outside selection
    if (
      start >= markerLen &&
      value.slice(start - markerLen, start) === marker &&
      value.slice(end, end + markerLen) === marker
    ) {
      const next =
        value.slice(0, start - markerLen) + selected + value.slice(end + markerLen);
      onChange(next);
      restoreFocusAndSelection(start - markerLen, end - markerLen);
      return;
    }

    // Toggle off if selection itself includes the markers
    if (
      selected.length > markerLen * 2 &&
      selected.startsWith(marker) &&
      selected.endsWith(marker)
    ) {
      const inner = selected.slice(markerLen, -markerLen);
      const next = value.slice(0, start) + inner + value.slice(end);
      onChange(next);
      restoreFocusAndSelection(start, start + inner.length);
      return;
    }

    const textToWrap = selected || fallbackText;
    const next = value.slice(0, start) + marker + textToWrap + marker + value.slice(end);
    onChange(next);
    restoreFocusAndSelection(start + markerLen, start + markerLen + textToWrap.length);
  };

  const toggleLinePrefix = (prefix: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${value && !value.endsWith('\n') ? '\n' : ''}${prefix}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const blockStart = value.lastIndexOf('\n', start - 1) + 1;
    const nextNewline = value.indexOf('\n', end);
    const blockEnd = nextNewline === -1 ? value.length : nextNewline;

    const selectedBlock = value.slice(blockStart, blockEnd);
    const lines = selectedBlock.split('\n');
    const allHavePrefix = lines.every((l) => l.startsWith(prefix));

    const updatedLines = lines.map((line) => {
      if (allHavePrefix) return line.slice(prefix.length);
      // Replace another heading level when switching between H2 and H3
      if (prefix.startsWith('#')) {
        return `${prefix}${line.replace(/^#{1,4}\s+/, '')}`;
      }
      return line.startsWith(prefix) ? line : `${prefix}${line}`;
    });

    const replacement = updatedLines.join('\n');
    const next = value.slice(0, blockStart) + replacement + value.slice(blockEnd);
    onChange(next);
    restoreFocusAndSelection(blockStart, blockStart + replacement.length);
  };

  const insertImageMarkdown = (url: string, alt: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    if (!isSafeImageUrl(cleanUrl)) {
      alert('Please enter a valid http(s) URL or /uploads/ path.');
      return;
    }

    const safeAlt = sanitizeAltText(alt);
    const { start, end } = savedSelectionRef.current;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const leadingBreak = before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const trailingBreak = after.length === 0 ? '\n\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
    const snippet = `${leadingBreak}![${safeAlt}](${cleanUrl})${trailingBreak}`;

    const next = before + snippet + after;
    onChange(next);
    setIsImageModalOpen(false);
    setImageUrl('');
    setImageAlt('');
    setSearchQuery('');

    const caretPos = before.length + snippet.length;
    if (viewMode === 'preview') {
      setViewMode('split');
    }
    restoreFocusAndSelection(caretPos, caretPos);
  };

  const fetchMediaLibrary = async () => {
    try {
      setLoadingMedia(true);
      const res = await apiClient.get('/media-library');
      if (res.data?.data && Array.isArray(res.data.data)) {
        setMediaItems(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching media library:', err);
    } finally {
      setLoadingMedia(false);
    }
  };

  const openImageModal = () => {
    const el = textareaRef.current;
    savedSelectionRef.current = {
      start: el ? el.selectionStart : value.length,
      end: el ? el.selectionEnd : value.length,
    };
    setIsImageModalOpen(true);
    setImageTab('upload');
    setImageAlt('');
    setImageUrl('');
  };

  const handleImageTabChange = (tab: ImageTab) => {
    setImageTab(tab);
    if (tab === 'library' && mediaItems.length === 0) {
      fetchMediaLibrary();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadStatusText(`Preparing ${file.name}...`);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await apiClient.post('/upload', formData, {
        timeout: 300000,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
            setUploadStatusText(
              percent < 100
                ? `Uploading ${file.name} (${percent}%)...`
                : `Optimizing ${file.name} on server...`
            );
          }
        },
      });

      const uploadedUrl = res.data?.url || res.data?.data?.url;
      if (uploadedUrl) {
        const defaultAlt = imageAlt.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        insertImageMarkdown(uploadedUrl, defaultAlt);
        fetchMediaLibrary();
      } else {
        alert('Upload completed, but no image URL was returned.');
      }
    } catch (err: any) {
      console.error('Error uploading inline article image:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to upload image.';
      alert(`Upload Error: ${msg}`);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadStatusText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      wrapSelection('**', 'bold text');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      wrapSelection('*', 'italic text');
    }
  };

  const filteredMedia = mediaItems.filter((item) => {
    const isImg =
      item.mimeType?.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(item.url || '');
    if (!isImg) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.filename?.toLowerCase().includes(q) ||
      item.originalName?.toLowerCase().includes(q) ||
      item.url?.toLowerCase().includes(q)
    );
  });

  const toolbarBtnClass =
    'inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors';

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          {label}
        </label>

        {/* View Mode Switcher */}
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('write')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
              viewMode === 'write'
                ? 'bg-white dark:bg-slate-900 text-susrutha-brand shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
              viewMode === 'split'
                ? 'bg-white dark:bg-slate-900 text-susrutha-brand shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Split
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
              viewMode === 'preview'
                ? 'bg-white dark:bg-slate-900 text-susrutha-brand shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
        {/* Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-2 py-1.5">
          <button
            type="button"
            onClick={() => toggleLinePrefix('## ')}
            className={toolbarBtnClass}
            title="Section Title (H2)"
          >
            <Heading2 className="h-4 w-4" />
            <span>Title</span>
          </button>
          <button
            type="button"
            onClick={() => toggleLinePrefix('### ')}
            className={toolbarBtnClass}
            title="Subheading (H3)"
          >
            <Heading3 className="h-4 w-4" />
            <span>Subtitle</span>
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() => wrapSelection('**', 'bold text')}
            className={toolbarBtnClass}
            title="Bold (Ctrl+B)"
          >
            <Bold className="h-4 w-4" />
            <span>Bold</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('*', 'italic text')}
            className={toolbarBtnClass}
            title="Italic (Ctrl+I)"
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleLinePrefix('- ')}
            className={toolbarBtnClass}
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" />

          <button
            type="button"
            onClick={openImageModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-susrutha-brand/10 dark:bg-susrutha-brand/20 px-2.5 py-1.5 text-xs font-semibold text-susrutha-brand hover:bg-susrutha-brand/20 dark:hover:bg-susrutha-brand/30 transition-colors"
            title="Insert Image into Article Body"
          >
            <ImageIcon className="h-4 w-4" />
            <span>Insert Image</span>
          </button>
        </div>

        {/* Editor & Preview Panes */}
        <div
          className={`grid ${
            viewMode === 'split'
              ? 'grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-700'
              : 'grid-cols-1'
          }`}
        >
          {viewMode !== 'preview' && (
            <textarea
              ref={textareaRef}
              rows={14}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className="w-full min-h-[320px] resize-y bg-white dark:bg-slate-800 px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-susrutha-brand"
            />
          )}

          {viewMode !== 'write' && (
            <div className="min-h-[320px] max-h-[480px] overflow-y-auto bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Live Preview
              </div>
              <ArticleMarkdownPreview content={value} />
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Select a heading or text and use <span className="font-semibold">Title / Subtitle / Bold</span> (or <kbd className="rounded border border-slate-300 dark:border-slate-700 px-1 py-0.5 text-[10px]">Ctrl+B</kbd>), and click <span className="font-semibold">Insert Image</span> to add photos anywhere inside the article.
      </p>

      {/* Insert Image Modal */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Insert Image into Article
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload a new image, pick from Media Library, or paste a URL.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-5 py-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleImageTabChange('upload')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                  imageTab === 'upload'
                    ? 'bg-white dark:bg-slate-800 text-susrutha-brand shadow-sm border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => handleImageTabChange('library')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                  imageTab === 'library'
                    ? 'bg-white dark:bg-slate-800 text-susrutha-brand shadow-sm border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Media Library
              </button>
              <button
                type="button"
                onClick={() => handleImageTabChange('url')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                  imageTab === 'url'
                    ? 'bg-white dark:bg-slate-800 text-susrutha-brand shadow-sm border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                External URL
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Alt Text / Caption */}
              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Image Caption / Alt Text (optional)
                </label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="e.g. Ayurvedic skin care herbs"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                />
              </div>

              {imageTab === 'upload' && (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-8 text-center hover:border-susrutha-brand transition-colors disabled:opacity-60"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-8 w-8 animate-spin text-susrutha-brand" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          {uploadStatusText || 'Uploading...'}
                        </span>
                        <div className="mt-1 h-1.5 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className="h-full bg-susrutha-brand transition-all"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-susrutha-brand" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Click to choose an image to upload
                        </span>
                        <span className="text-xs text-slate-500">
                          PNG, JPG, WEBP, or GIF — inserts automatically after upload
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {imageTab === 'library' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search media library images..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                    />
                  </div>

                  {loadingMedia ? (
                    <div className="flex items-center justify-center py-10 text-xs text-slate-400">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin text-susrutha-brand" />
                      Loading media library...
                    </div>
                  ) : filteredMedia.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      No images found in Media Library.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-64 overflow-y-auto pr-1">
                      {filteredMedia.map((item) => {
                        const id = item._id || item.id || item.filename;
                        const labelText =
                          imageAlt.trim() ||
                          item.altText ||
                          (item.originalName || item.filename || 'Article image')
                            .replace(/\.[^.]+$/, '')
                            .replace(/[-_]+/g, ' ');
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => insertImageMarkdown(item.url, labelText)}
                            className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-950 hover:border-susrutha-brand hover:ring-2 hover:ring-susrutha-brand/40 transition-all text-left"
                            title={`Insert ${item.filename}`}
                          >
                            <img
                              src={getImageDisplayUrl(item.url)}
                              alt={item.filename}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-1 text-[10px] text-white truncate opacity-0 group-hover:opacity-100 transition-opacity">
                              {item.originalName || item.filename}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {imageTab === 'url' && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Image URL
                    </label>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/image.jpg or /uploads/photo.webp"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                    />
                  </div>

                  {imageUrl.trim() && isSafeImageUrl(imageUrl) && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-2">
                      <img
                        src={getImageDisplayUrl(imageUrl)}
                        alt={imageAlt || 'Preview'}
                        className="max-h-40 w-full object-contain rounded"
                      />
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsImageModalOpen(false)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!imageUrl.trim()}
                      onClick={() => insertImageMarkdown(imageUrl, imageAlt || 'Article image')}
                      className="rounded-lg bg-susrutha-brand px-4 py-2 text-xs font-semibold text-white hover:bg-susrutha-brandHover disabled:opacity-50"
                    >
                      Insert Image
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
