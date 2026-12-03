import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Minimal markdown for library articles: headings, paragraphs, "-" lists, **bold** and [links](url).
 * Renders React elements (no HTML injection). The first "#" heading is skipped; pages render the title.
 */
export function Markdown({ source }: { source: string }) {
  const blocks = source.trim().split(/\n{2,}/);
  return (
    <div className="space-y-4">
      {blocks.map((b, i) => {
        if (/^#\s/.test(b)) return null;
        const h = b.match(/^(#{2,3})\s+(.*)$/);
        if (h)
          return h[1] === "##" ? (
            <h2 key={i} className="pt-4 text-2xl">{inline(h[2])}</h2>
          ) : (
            <h3 key={i} className="pt-2 text-xl">{inline(h[2])}</h3>
          );
        const lines = b.split("\n");
        if (lines.every((l) => /^[-*]\s/.test(l)))
          return (
            <ul key={i} className="list-disc space-y-1 pl-6">
              {lines.map((l, j) => (
                <li key={j}>{inline(l.replace(/^[-*]\s/, ""))}</li>
              ))}
            </ul>
          );
        return <p key={i}>{inline(lines.join(" "))}</p>;
      })}
    </div>
  );
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[(.+?)\]\((.+?)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    if (m[1]) out.push(<strong key={at}>{m[1]}</strong>);
    else if (m[3].startsWith("/")) out.push(<Link key={at} href={m[3]} className="underline underline-offset-4">{m[2]}</Link>);
    else out.push(<a key={at} href={m[3]} rel="noopener noreferrer" className="underline underline-offset-4">{m[2]}</a>);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
