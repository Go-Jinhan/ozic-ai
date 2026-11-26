/** Native subset of MessageBubble.tsx at frontend 8314e769. No HTML or I/O. */
export type Inline =
  | { type: 'text' | 'code'; text: string }
  | { type: 'strong' | 'emphasis' | 'highlight'; children: Inline[] }
  | { type: 'link'; children: Inline[]; url: string }
  | { type: 'citation'; numbers: number[] }
  | { type: 'image'; url: string; alt: string }
  | { type: 'break' };

export type CellAlignment = 'left' | 'center' | 'right';
export interface ListItem {
  content: Inline[];
  lines: Inline[][];
  children: ListBlock[];
}
export interface ListBlock {
  type: 'list';
  ordered: boolean;
  items: ListItem[];
}
export type AnswerBlock =
  | { type: 'paragraph'; content: Inline[] }
  | { type: 'heading'; level: number; content: Inline[] }
  | { type: 'quote'; lines: Inline[][] }
  | { type: 'table'; rows: Inline[][][]; alignments: CellAlignment[] }
  | { type: 'rule' }
  | ListBlock;

/** Structural subset: callers can pass the existing OzicSource[] unchanged. */
export interface AnswerSource {
  title: string;
  url: string;
}

export function answerLinkUrl(value: string): string | undefined {
  try {
    const url = /^\/(?![\/\\])/.test(value)
      ? new URL(value, 'https://www.reformedchurch.or.kr')
      : new URL(value);
    if (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username &&
      !url.password
    )
      return url.toString();
  } catch {
    // Partial streaming URLs and non-web destinations remain ordinary text.
  }
  return undefined;
}

export function citationSource(
  sources: readonly AnswerSource[],
  number: number,
): AnswerSource | undefined {
  if (!Number.isSafeInteger(number) || number < 1) return undefined;
  const source = sources[number - 1];
  return source && answerLinkUrl(source.url) ? source : undefined;
}

export function parseInline(text: string, depth = 0): Inline[] {
  if (depth > 12) return [{ type: 'text', text }];
  const nodes: Inline[] = [];
  // Links precede citations so [1](url) remains an explicit link. Images and
  // unknown HTML are preserved literally; church-specific cards belong to P2.
  const pattern =
    /\\([\\`*{}\[\]()#+\-.!>|])|`[^`\n]+`|==[^=\n]+==|\*\*[^*]+\*\*|\*(?!\*)[^*\n]+\*|OZic|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\[\d+(?:,\s*\d+)*\](?!\()(?:\s*,\s*\[\d+(?:,\s*\d+)*\](?!\())*|<\/?br\s*\/?>/gi;
  let cursor = 0;
  const appendText = (value: string) => {
    if (nodes.at(-1)?.type === 'break') value = value.replace(/^[ \t]+/, '');
    if (!value) return;
    const previous = nodes.at(-1);
    if (previous?.type === 'text') previous.text += value;
    else nodes.push({ type: 'text', text: value });
  };
  for (const match of text.matchAll(pattern)) {
    appendText(text.slice(cursor, match.index));
    const token = match[0];
    if (match[1]) appendText(match[1]);
    else if (/^<\/?br/i.test(token)) nodes.push({ type: 'break' });
    else if (token.startsWith('`'))
      nodes.push({ type: 'code', text: token.slice(1, -1) });
    else if (token.startsWith('**'))
      nodes.push({
        type: 'strong',
        children: parseInline(token.slice(2, -2), depth + 1),
      });
    else if (token.startsWith('==') || token.startsWith('*')) {
      const highlight = token.startsWith('==');
      const trim = highlight ? 2 : 1;
      nodes.push({
        type: highlight ? 'highlight' : 'emphasis',
        children: parseInline(token.slice(trim, -trim), depth + 1),
      });
    } else if (token === 'OZic')
      nodes.push({ type: 'strong', children: [{ type: 'text', text: token }] });
    else if (token.startsWith('!')) {
      const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(token);
      const url = image && answerLinkUrl(image[2]);
      if (image && url && url.startsWith('https://'))
        nodes.push({ type: 'image', alt: image[1], url });
      else appendText(token);
    } else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        const url = answerLinkUrl(link[2]);
        if (url)
          nodes.push({
            type: 'link',
            children: parseInline(link[1], depth + 1),
            url,
          });
        else appendText(token);
      } else if (token.startsWith('[')) {
        nodes.push({
          type: 'citation',
          numbers: (token.match(/\d+/g) ?? []).map(Number),
        });
      } else appendText(token);
    }
    cursor = match.index + token.length;
  }
  appendText(text.slice(cursor));
  return nodes;
}

/** Do not split escaped pipes or pipes inside complete inline code. */
function tableRow(line: string): string[] {
  const cells: string[] = [];
  const value = line.trim();
  let cell = '';
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '\\' && i + 1 < value.length) {
      cell += value[i] + value[++i];
    } else if (value[i] === '`' && value.indexOf('`', i + 1) !== -1) {
      const end = value.indexOf('`', i + 1);
      cell += value.slice(i, end + 1);
      i = end;
    } else if (value[i] === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += value[i];
  }
  cells.push(cell.trim());
  if (value.startsWith('|')) cells.shift();
  if (cells.at(-1) === '' && value.endsWith('|')) cells.pop();
  return cells;
}

function tableAlignments(line: string): CellAlignment[] | undefined {
  const cells = tableRow(line);
  if (!cells.length || !cells.every((cell) => /^:?-{2,}:?$/.test(cell)))
    return undefined;
  return cells.map((cell) =>
    cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : 'left',
  );
}

/** Reparse a complete accumulated answer; reset is simply content="". */
export function parseAnswerMarkdown(content: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  const lists: { block: ListBlock; indent: number }[] = [];
  let pendingBlank = false;
  const endList = () => {
    lists.length = 0;
    pendingBlank = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const normalized = line.replace(
      /^\s*(?:[-*]|\d+[.)])\s+(#{1,4}\s+.*)$/,
      '$1',
    );
    const heading = normalized.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      endList();
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        content: parseInline(
          heading[2].replace(/^#+\s*/, '').replace(/^(\d+)\)\s*/, '$1. '),
        ),
      });
      continue;
    }

    const alignment = tableAlignments(lines[i + 1] ?? '');
    const header = tableRow(line);
    if (
      line.trim().startsWith('|') &&
      alignment &&
      header.length === alignment.length
    ) {
      endList();
      const rows = [header];
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(tableRow(lines[i]));
        i++;
      }
      i--;
      // Preserve extra/partial streamed cells, and align columns across rows.
      const columns = rows.reduce((max, row) => Math.max(max, row.length), 0);
      blocks.push({
        type: 'table',
        alignments: Array.from(
          { length: columns },
          (_, c) => alignment[c] ?? 'left',
        ),
        rows: rows.map((row) =>
          Array.from({ length: columns }, (_, c) => parseInline(row[c] ?? '')),
        ),
      });
      continue;
    }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      endList();
      const quoted = [parseInline(quote[1])];
      let next: RegExpMatchArray | null;
      while ((next = (lines[i + 1] ?? '').match(/^\s*>\s?(.*)$/))) {
        quoted.push(parseInline(next[1]));
        i++;
      }
      blocks.push({ type: 'quote', lines: quoted });
      continue;
    }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      endList();
      blocks.push({ type: 'rule' });
      continue;
    }

    const item = line.match(/^([ \t]*)([-*]|\d+[.)])\s+(.*)$/);
    if (item) {
      const indent = item[1].replace(/\t/g, '  ').length;
      const ordered = /^\d/.test(item[2]);
      while (lists.length && indent < lists[lists.length - 1].indent)
        lists.pop();
      let current = lists.at(-1);
      if (current && indent >= current.indent + 2 && lists.length < 12) {
        const child: ListBlock = { type: 'list', ordered, items: [] };
        current.block.items[current.block.items.length - 1].children.push(
          child,
        );
        lists.push({ block: child, indent });
      } else if (!current || current.block.ordered !== ordered) {
        if (current) lists.pop();
        const block: ListBlock = { type: 'list', ordered, items: [] };
        current = lists.at(-1);
        if (current)
          current.block.items[current.block.items.length - 1].children.push(
            block,
          );
        else blocks.push(block);
        lists.push({ block, indent });
      }
      lists[lists.length - 1].block.items.push({
        content: parseInline(item[3].replace(/^#+\s*/, '')),
        lines: [],
        children: [],
      });
      pendingBlank = false;
      continue;
    }
    if (!line.trim()) {
      pendingBlank = true;
      continue;
    }
    const current = lists.at(-1)?.block;
    if (current && !pendingBlank) {
      current.items[current.items.length - 1].lines.push(
        parseInline(line.trim()),
      );
      continue;
    }
    endList();
    blocks.push({ type: 'paragraph', content: parseInline(line) });
  }
  return blocks;
}
