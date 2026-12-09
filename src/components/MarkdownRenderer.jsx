import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeHighlight from "rehype-highlight";
import { Rss, ExternalLink } from "lucide-react";

function getYoutubeEmbedUrl(url) {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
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
  // Ubah tag khusus [youtube:URL], [pdf:URL], [video:URL] menjadi elemen HTML sebelum dirender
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

  // Pisahkan bagian jika ada tag [rss:URL]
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
          >
            {part}
          </ReactMarkdown>
        );
      })}
    </div>
  );
}