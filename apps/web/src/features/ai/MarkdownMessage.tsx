import { Fragment, type ReactNode } from 'react';

type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'italic'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'link'; value: string; href: string };

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|mailto:|\/)[^)\s]+\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function isSafeHref(href: string): boolean {
  return /^(https?:\/\/|mailto:|\/)/i.test(href);
}

function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) tokens.push({ kind: 'text', value: text.slice(lastIndex, index) });
    const raw = match[0];
    if (raw.startsWith('**') || raw.startsWith('__')) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`')) {
      tokens.push({ kind: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(raw);
      if (linkMatch !== null) {
        const href = linkMatch[2] ?? '';
        tokens.push(
          isSafeHref(href)
            ? { kind: 'link', value: linkMatch[1] ?? href, href }
            : { kind: 'text', value: linkMatch[1] ?? href },
        );
      } else {
        tokens.push({ kind: 'text', value: raw });
      }
    } else {
      tokens.push({ kind: 'italic', value: raw.slice(1, -1) });
    }
    lastIndex = index + raw.length;
  }
  if (lastIndex < text.length) tokens.push({ kind: 'text', value: text.slice(lastIndex) });
  return tokens;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return tokenizeInline(text).map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (token.kind) {
      case 'bold':
        return (
          <strong key={key} className="font-semibold">
            {token.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded bg-[var(--color-surface-sunken)] px-1 py-0.5 font-mono text-[0.85em] text-[var(--color-text-primary)]"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--color-brand-accent)] underline underline-offset-2 hover:text-[var(--color-brand-accent-hover)]"
          >
            {token.value}
          </a>
        );
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:|-]+\|?\s*$/.test(line) && line.includes('-');
}

export function MarkdownMessage({ content }: { content: string }): ReactNode {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;
  let keyCounter = 0;
  const nextKey = (): string => `md-${keyCounter++}`;

  while (index < lines.length) {
    const line = lines[index] ?? '';

    if (line.trim().length === 0) {
      index += 1;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const language = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      index += 1;
      blocks.push(
        <pre
          key={nextKey()}
          className="my-3 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-sunken)] p-3 text-xs"
        >
          <code className="font-mono" data-language={language || undefined}>
            {codeLines.join('\n')}
          </code>
        </pre>,
      );
      continue;
    }

    // Headings
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading !== null) {
      const level = heading[1]?.length ?? 1;
      const text = heading[2] ?? '';
      const headingClass =
        level <= 2
          ? 'mt-4 mb-2 text-base font-semibold text-[var(--color-text-primary)]'
          : 'mt-3 mb-1.5 text-sm font-semibold text-[var(--color-text-primary)]';
      const HeadingTag = (level <= 2 ? 'h3' : 'h4') as 'h3' | 'h4';
      blocks.push(
        <HeadingTag key={nextKey()} className={headingClass}>
          {renderInline(text, nextKey())}
        </HeadingTag>,
      );
      index += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push(<hr key={nextKey()} className="my-4 border-[var(--color-border-subtle)]" />);
      index += 1;
      continue;
    }

    // Table
    if (line.includes('|') && isTableSeparator(lines[index + 1] ?? '')) {
      const headerCells = splitTableRow(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && (lines[index] ?? '').includes('|')) {
        rows.push(splitTableRow(lines[index] ?? ''));
        index += 1;
      }
      blocks.push(
        <div
          key={nextKey()}
          className="my-3 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]"
        >
          <table className="w-full border-collapse text-xs">
            <thead className="bg-[var(--color-surface-sunken)]">
              <tr>
                {headerCells.map((cell, cellIndex) => (
                  <th
                    key={`${cellIndex}`}
                    scope="col"
                    className="border-b border-[var(--color-border-subtle)] px-3 py-2 text-left font-semibold text-[var(--color-text-primary)]"
                  >
                    {renderInline(cell, nextKey())}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr
                  key={`row-${rowIndex}`}
                  className="odd:bg-white even:bg-[var(--color-surface-canvas)]"
                >
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${cellIndex}`}
                      className="border-b border-[var(--color-border-subtle)] px-3 py-1.5 text-[var(--color-text-secondary)]"
                    >
                      {renderInline(cell, nextKey())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const quoteLines: string[] = [];
      while (index < lines.length && (lines[index] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[index] ?? '').replace(/^\s*>\s?/, ''));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={nextKey()}
          className="my-2 border-l-2 border-[var(--color-brand-accent)] pl-3 text-sm text-[var(--color-text-secondary)]"
        >
          {renderInline(quoteLines.join(' '), nextKey())}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index] ?? '')) {
        items.push((lines[index] ?? '').replace(/^\s*[-*+]\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ul key={nextKey()} className="my-2 list-disc space-y-1 pl-5 text-sm">
          {items.map((item, itemIndex) => (
            <li key={`${itemIndex}`} className="text-[var(--color-text-secondary)]">
              {renderInline(item, nextKey())}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index] ?? '')) {
        items.push((lines[index] ?? '').replace(/^\s*\d+[.)]\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ol key={nextKey()} className="my-2 list-decimal space-y-1 pl-5 text-sm">
          {items.map((item, itemIndex) => (
            <li key={`${itemIndex}`} className="text-[var(--color-text-secondary)]">
              {renderInline(item, nextKey())}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paragraphLines: string[] = [];
    while (
      index < lines.length &&
      (lines[index] ?? '').trim().length > 0 &&
      !/^(#{1,6})\s+/.test(lines[index] ?? '') &&
      !/^\s*[-*+]\s+/.test(lines[index] ?? '') &&
      !/^\s*\d+[.)]\s+/.test(lines[index] ?? '') &&
      !(lines[index] ?? '').trim().startsWith('```') &&
      !(lines[index] ?? '').trim().startsWith('>') &&
      !(lines[index] ?? '').includes('|')
    ) {
      paragraphLines.push(lines[index] ?? '');
      index += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push(
        <p
          key={nextKey()}
          className="my-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]"
        >
          {renderInline(paragraphLines.join(' '), nextKey())}
        </p>,
      );
    } else {
      index += 1;
    }
  }

  return <div className="ai-markdown">{blocks}</div>;
}
