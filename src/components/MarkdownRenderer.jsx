import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import { Rss, ExternalLink, Code2, Copy, Check } from "lucide-react";

function getYoutubeEmbedUrl(url) {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

// Kartu Blok Kode Modern (</> Bahasa + Tombol Salin)
function CodeBlockCard({ className, children, ...props }) {
  const [copied, setCopied] = useState(false);
  const match = /language-([\w-]+)/.exec(className || "");
  const isInline = !match && !String(children).includes("\n");

  if (isInline) {
    return (
      <code
        className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[0.85em] text-amber-600 dark:text-amber-400"
        {...props}
      >
        {children}
      </code>
    );
  }

  const language = match ? match[1].toUpperCase() : "CODE";

  const extractText = (node) => {
    if (typeof node === "string") return node;
    if (Array.isArray(node)) return node.map(extractText).join("");
    if (node?.props?.children) return extractText(node.props.children);
    return "";
  };

  const handleCopy = () => {
    const rawCode = extractText(children).replace(/\n$/, "");
    navigator.clipboard.writeText(rawCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-stone-800 bg-[#16181d] shadow-sm">
      {/* Header Kartu Kode */}
      <div className="flex items-center justify-between border-b border-stone-800/90 bg-[#1e2028] px-4 py-2.5 text-xs text-stone-300">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-stone-300">
          <Code2 className="h-3.5 w-3.5 text-amber-400" />
          <span>{language}</span>
        </span>

        <button
          type="button"
          onClick={handleCopy}
          title="Salin kode"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-stone-300 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>

      {/* Isi Kode */}
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-stone-100">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  );
}

// Komponen khusus untuk merender [rss:https://contoh.com/feed.xml]
function RssFeedBlock({ feedUrl }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (active && data.status === "ok") {
          setItems((data.items || []).slice(0, 5));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [feedUrl]);

  return (
    <div className="my-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
        <Rss className="h-3.5 w-3.5" />
        <span>Feed Bacaan Terbaru (RSS)</span>
      </div>
      {loading ? (
        <p className="text-xs text-[var(--text-secondary)]">
          Memuat artikel dari RSS...
        </p>
      ) : items.length === 0 ? (
        <a
          href={feedUrl}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-amber-600 underline"
        >
          Buka Sumber RSS: {feedUrl}
        </a>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li key={idx}>
              <a
                href={item.link}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium transition hover:border-amber-500"
              >
                <span className="line-clamp-1">{item.title}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MarkdownRenderer({ content }) {
  const processedContent = (content || "")
    .replace(/\[youtube:(https?:\/\/[^\]]+)\]/g, (_, url) => {
      const embed = getYoutubeEmbedUrl(url.trim());
      if (!embed) return `[Tonton Video](${url})`;
      return `<div class="my-4 aspect-video w-full overflow-hidden rounded-2xl border border-stone-800"><iframe src="${embed}" class="h-full w-full" allowfullscreen></iframe></div>`;
    })
    .replace(/\[pdf:(https?:\/\/[^\]]+)\]/g, (_, url) => {
      return `<div class="my-4 overflow-hidden rounded-2xl border border-stone-800"><iframe src="${url.trim()}" class="h-[480px] w-full"></iframe><div class="bg-stone-900/60 px-3 py-2 text-right text-xs"><a href="${url.trim()}" target="_blank" rel="noreferrer" class="text-amber-400 underline">Buka PDF di Tab Baru ↗</a></div></div>`;
    })
    .replace(/\[video:(https?:\/\/[^\]]+)\]/g, (_, url) => {
      return `<video controls class="my-4 w-full rounded-2xl border border-stone-800"><source src="${url.trim()}" /></video>`;
    });

  const parts = processedContent.split(/(\[rss:https?:\/\/[^\]]+\])/g);

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none">
      {parts.map((part, index) => {
        const rssMatch = part.match(/^\[rss:(https?:\/\/[^\]]+)\]$/);
        if (rssMatch) {
          return <RssFeedBlock key={index} feedUrl={rssMatch[1]} />;
        }
        return (
          <ReactMarkdown
            key={index}
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw, rehypeHighlight]}
            components={{
              pre: ({ children }) => <>{children}</>,
              code: CodeBlockCard,
            }}
          >
            {part}
          </ReactMarkdown>
        );
      })}
    </div>
  );
}