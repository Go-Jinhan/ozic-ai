import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { SourceLogo } from '../answer/SourceLogo';
import type { OzicSource } from './types';
import { buildSourceLink } from './protocol';
import { openExternalLink } from '@/lib/links/openExternalLink';

type Props = {
  sources: OzicSource[];
  palette: ThemePalette;
  isStreaming: boolean;
  actions?: ReactNode;
  onExpand?: () => void;
};
const groupName = (type: string) =>
  type === 'YOUTUBE'
    ? '유튜브 설교'
    : type === 'NAVER_CAFE' || type === 'CAFE'
      ? '네이버 카페'
      : type;
function timestamp(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .slice(n >= 3600 ? 0 : 1)
    .map((part, i) => (i ? String(part).padStart(2, '0') : String(part)))
    .join(':');
}

function SourceRow({
  source,
  index,
  palette,
  compact = false,
}: {
  source: OzicSource;
  index: number;
  palette: ThemePalette;
  compact?: boolean;
}) {
  const time =
    source.source === 'YOUTUBE' && source.startTime != null
      ? timestamp(source.startTime) +
        (source.endTime != null && !compact
          ? '–' + timestamp(source.endTime)
          : '')
      : undefined;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[
        '출처 ' + index,
        groupName(source.source),
        source.title,
        time,
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => openExternalLink(() => buildSourceLink(source))}
      style={({ pressed }) => [
        styles.row,
        { borderColor: palette.cardBorder, opacity: pressed ? 0.7 : 1 },
        compact && styles.compact,
      ]}
    >
      <Text style={[styles.number, { color: palette.accentDark }]}>
        [{index}]
      </Text>
      <SourceLogo type={source.source} />
      <View style={styles.titleColumn}>
        <Text style={[styles.title, { color: palette.text }]}>
          {source.title || '출처 자료'}
        </Text>
        {!compact && source.category && (
          <Text
            style={[
              styles.category,
              { color: palette.accentDark, backgroundColor: palette.chipBg },
            ]}
          >
            {source.category}
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.number,
          { color: time ? palette.burgundyLight : palette.secondary },
        ]}
      >
        {time ? '▶ ' + time : '↗'}
      </Text>
    </Pressable>
  );
}

function StreamingSources({
  sources,
  palette,
}: Pick<Props, 'sources' | 'palette'>) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (index >= sources.length - 1) return;
    const timer = setTimeout(() => setIndex((n) => n + 1), 700);
    return () => clearTimeout(timer);
  }, [index, sources.length]);
  const current = Math.min(index, sources.length - 1);
  return (
    <View accessibilityLiveRegion="polite" style={styles.section}>
      <Text style={[styles.note, { color: palette.secondary }]}>
        참고 자료를 살펴보고 있습니다
      </Text>
      <SourceRow
        source={sources[current]}
        index={current + 1}
        palette={palette}
        compact
      />
      <Text style={[styles.number, { color: palette.accentDark }]}>
        학습 중입니다…
      </Text>
    </View>
  );
}

function CompletedSources({
  sources,
  palette,
  actions,
  onExpand,
}: Omit<Props, 'isStreaming'>) {
  const [expanded, setExpanded] = useState(false);
  const groups = new Map<string, { source: OzicSource; index: number }[]>();
  sources.forEach((source, i) => {
    const label = groupName(source.source);
    const items = groups.get(label) ?? [];
    items.push({ source, index: i + 1 });
    groups.set(label, items);
  });
  const labels = [
    '유튜브 설교',
    '네이버 카페',
    ...Array.from(groups.keys()).filter(
      (label) => label !== '유튜브 설교' && label !== '네이버 카페',
    ),
  ];
  return (
    <View style={styles.section}>
      <View style={styles.toolbar}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={'참고 자료 ' + sources.length + '개'}
          onPress={() => {
            if (!expanded) onExpand?.();
            setExpanded(!expanded);
          }}
          style={styles.toggle}
        >
          <Text style={[styles.label, { color: palette.secondary }]}>
            참고 자료 {sources.length}개 {expanded ? '⌃' : '⌄'}
          </Text>
        </Pressable>
        {actions}
      </View>
      <Text style={[styles.note, { color: palette.secondary }]}>
        ⓘ OZic AI의 답변은 참고용입니다. 첨부된 참고 자료를 주의 깊게 확인하시기
        바랍니다.
      </Text>
      {expanded &&
        labels.map((label) => {
          const rows = groups.get(label);
          return (
            rows && (
              <View
                key={label}
                style={[styles.group, { borderColor: palette.cardBorder }]}
              >
                <View style={styles.groupHeader}>
                  <Text style={[styles.label, { color: palette.secondary }]}>
                    {label}
                  </Text>
                  <Text style={[styles.label, { color: palette.secondary }]}>
                    {rows.length}개
                  </Text>
                </View>
                {rows.map(({ source, index }) => (
                  <SourceRow
                    key={index}
                    source={source}
                    index={index}
                    palette={palette}
                  />
                ))}
              </View>
            )
          );
        })}
    </View>
  );
}
export function SourceCardsList(props: Props) {
  if (!props.sources.length) return null;
  return props.isStreaming ? (
    <StreamingSources key={props.sources[0].url} {...props} />
  ) : (
    <CompletedSources {...props} />
  );
}
const styles = StyleSheet.create({
  section: { gap: 8, marginTop: 6 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  toggle: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  note: { fontSize: 13, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '700' },
  group: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    overflow: 'hidden',
  },
  groupHeader: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  row: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  compact: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 9 },
  titleColumn: { flex: 1, gap: 5 },
  title: { fontSize: 15, lineHeight: 21 },
  number: { fontSize: 13, fontWeight: '700', lineHeight: 20 },
  category: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    fontSize: 12,
  },
});
