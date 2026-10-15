import { safeExternalUrl } from '../protocol';
import { CHURCH_LINKS } from './churchLinks';

// Original site's metadataBase, frontend/src/app/layout.tsx @ 8314e769.
const CHURCH_SITE_URL = 'https://www.reformedchurch.or.kr';

export function resolveChurchLink(value: string): string {
  if (value.startsWith('/') && !value.startsWith('//')) {
    return safeExternalUrl(new URL(value, CHURCH_SITE_URL).toString());
  }
  return safeExternalUrl(value);
}

export type PresetBlock =
  | { type: 'heading'; text: string; level: number }
  | { type: 'paragraph' | 'list'; text: string }
  | { type: 'rule' }
  | { type: 'link'; text: string; url: string }
  | { type: 'channel'; name: keyof typeof CHURCH_LINKS }
  | { type: 'pastor' };

/** Only the checked-in church presets use this renderer. AI Markdown is P3. */
export function parsePresetDocument(content: string): PresetBlock[] {
  return content
    .split(/\n\s*\n|\n(?=- )/)
    .flatMap((paragraph): PresetBlock[] => {
      const text = paragraph.trim();
      if (!text) return [];
      if (text === '---') return [{ type: 'rule' }];
      if (text === '[PASTOR_PROFILE_DETAIL](all)') return [{ type: 'pastor' }];
      const channel = /^\[CHANNEL_CARD\]\((\w+)\)$/.exec(text);
      if (channel && Object.hasOwn(CHURCH_LINKS, channel[1])) {
        return [
          { type: 'channel', name: channel[1] as keyof typeof CHURCH_LINKS },
        ];
      }
      const heading = /^(#{1,6})\s+(.+)$/.exec(text);
      if (heading) {
        return [
          {
            type: 'heading',
            // Decorative web channel logos become their accessible text labels.
            text: heading[2].replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1'),
            level: heading[1].length,
          },
        ];
      }
      const link = /^\[([^\]]+)\]\(([^\s]+)\)$/.exec(text);
      if (link)
        return [
          { type: 'link', text: link[1], url: resolveChurchLink(link[2]) },
        ];
      if (text.startsWith('- ')) {
        return text
          .split(/\n(?=- )/)
          .map((line) => ({ type: 'list', text: line.slice(2) }));
      }
      return [{ type: 'paragraph', text }];
    });
}

export function presetInlineParts(text: string) {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return { text: part.slice(2, -2), emphasis: true };
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return { text: part.slice(1, -1), emphasis: false };
      }
      return { text: part, emphasis: false };
    });
}
