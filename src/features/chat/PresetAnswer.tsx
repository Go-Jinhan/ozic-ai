import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { openExternalLink } from '@/lib/links/openExternalLink';
import type { colors } from '@/theme/colors';
import { CHURCH_LINKS } from './content/churchLinks';
import { ALL_BOOKS, DETAILED_CAREER, THESES } from './content/pastorProfile';
import {
  parsePresetDocument,
  presetInlineParts,
} from './content/presetDocument';
import { safeExternalUrl } from './protocol';

type Palette = typeof colors.light | typeof colors.dark;

function PastorProfile({ palette }: { palette: Palette }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'career' | 'books' | 'theses'>('career');
  const tabs = [
    {
      id: 'career' as const,
      label: `상세 경력 (${DETAILED_CAREER.length}건)`,
      items: DETAILED_CAREER,
    },
    {
      id: 'books' as const,
      label: `전체 저서 (${ALL_BOOKS.length}권)`,
      items: ALL_BOOKS,
    },
    {
      id: 'theses' as const,
      label: `학술 논문 (${THESES.length}편)`,
      items: THESES,
    },
  ];
  return (
    <View
      style={[
        styles.card,
        { borderColor: palette.border, backgroundColor: palette.surface },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={styles.button}
      >
        <Text style={[styles.link, { color: palette.text }]}>
          신원균 목사님 상세 이력 · 저서({ALL_BOOKS.length}권) · 논문(
          {THESES.length}편) {open ? '접기 ▴' : '펼쳐보기 ▾'}
        </Text>
      </Pressable>
      {open && (
        <View style={styles.blocks}>
          <View style={styles.tabs}>
            {tabs.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: item.id === tab }}
                onPress={() => setTab(item.id)}
                style={[
                  styles.tab,
                  {
                    borderColor:
                      item.id === tab ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.link,
                    {
                      color: palette.text,
                      fontWeight: item.id === tab ? '700' : '400',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {tabs
            .find((item) => item.id === tab)
            ?.items.map((item, index) => (
              <Text
                key={item}
                selectable
                style={[styles.detail, { color: palette.text }]}
              >
                {index + 1}. {item}
              </Text>
            ))}
        </View>
      )}
    </View>
  );
}

export function PresetAnswer({
  content,
  palette,
}: {
  content: string;
  palette: Palette;
}) {
  return (
    <View style={styles.blocks}>
      {parsePresetDocument(content).map((block, index) => {
        if (block.type === 'rule')
          return (
            <View
              key={index}
              style={{
                borderTopWidth: 1,
                borderColor: palette.border,
                marginVertical: 8,
              }}
            />
          );
        if (block.type === 'pastor')
          return <PastorProfile key={index} palette={palette} />;
        if (block.type === 'channel') {
          const channel = CHURCH_LINKS[block.name];
          return (
            <Pressable
              key={index}
              accessibilityRole="link"
              onPress={() =>
                openExternalLink(() => safeExternalUrl(channel.href))
              }
              style={[
                styles.card,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.link, { color: palette.text }]}>
                {channel.label} ↗
              </Text>
              <Text style={[styles.detail, { color: palette.secondary }]}>
                {channel.value}
              </Text>
            </Pressable>
          );
        }
        if (block.type === 'link')
          return (
            <Pressable
              key={index}
              accessibilityRole="link"
              onPress={() => openExternalLink(() => block.url)}
              style={styles.button}
            >
              <Text
                style={[
                  styles.link,
                  { color: palette.accent, textDecorationLine: 'underline' },
                ]}
              >
                {block.text} ↗
              </Text>
            </Pressable>
          );
        return (
          <Text
            key={index}
            selectable
            accessibilityRole={block.type === 'heading' ? 'header' : undefined}
            style={[
              styles.body,
              { color: palette.text },
              block.type === 'heading' && {
                fontSize: block.level <= 3 ? 21 : 18,
                fontWeight: '700',
              },
            ]}
          >
            {block.type === 'list' ? '• ' : ''}
            {presetInlineParts(block.text).map((part, partIndex) => (
              <Text
                key={partIndex}
                style={part.emphasis ? { fontWeight: '700' } : undefined}
              >
                {part.text}
              </Text>
            ))}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: 12 },
  body: { fontSize: 17, lineHeight: 28 },
  detail: { fontSize: 14, lineHeight: 23 },
  card: { padding: 14, borderWidth: 1, borderRadius: 14, gap: 8 },
  link: { fontSize: 14, lineHeight: 23, fontWeight: '600' },
  button: { minHeight: 44, justifyContent: 'center' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 44,
    padding: 10,
    justifyContent: 'center',
  },
});
