import type { ReactNode } from "react";

function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function inlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  const result: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) result.push(text.slice(cursor, match.index));
    if (match[1] !== undefined && match[2] !== undefined) {
      const href = safeHref(match[2]);
      result.push(
        href ? (
          <a key={`${keyPrefix}-${key++}`} href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-accent underline-offset-4">
            {match[1]}
          </a>
        ) : match[1],
      );
    } else if (match[3] !== undefined) {
      result.push(<strong key={`${keyPrefix}-${key++}`}>{match[3]}</strong>);
    } else if (match[4] !== undefined) {
      result.push(<em key={`${keyPrefix}-${key++}`}>{match[4]}</em>);
    }
    cursor = pattern.lastIndex;
  }

  if (cursor < text.length) result.push(text.slice(cursor));
  return result;
}

export default function MarkdownBody({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let blockKey = 0;

  function flushParagraph() {
    if (paragraph.length) {
      const text = paragraph.join(" ").trim();
      if (text) blocks.push(<p key={`p-${blockKey++}`}>{inlineMarkdown(text, `p-${blockKey}`)}</p>);
      paragraph = [];
    }
  }

  function flushList() {
    if (list.length) {
      flushParagraph();
      blocks.push(
        <ul key={`ul-${blockKey++}`} className="list-disc space-y-2 pl-6 marker:text-accent-strong">
          {list.map((item, index) => <li key={`${blockKey}-${index}`}>{inlineMarkdown(item, `li-${blockKey}-${index}`)}</li>)}
        </ul>,
      );
      list = [];
    }
  }

  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      const content = inlineMarkdown(heading[2], `h-${index}`);
      if (level === 1) blocks.push(<h2 key={`h-${index}`} className="font-heading text-3xl font-semibold text-primary">{content}</h2>);
      else if (level === 2) blocks.push(<h3 key={`h-${index}`} className="font-heading text-2xl font-semibold text-primary">{content}</h3>);
      else blocks.push(<h4 key={`h-${index}`} className="font-heading text-xl font-semibold text-primary">{content}</h4>);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      list.push(line.replace(/^[-*]\s+/, ""));
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushList();

  return <div className="space-y-5 font-body leading-relaxed">{blocks}</div>;
}
