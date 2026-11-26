import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import type { OzicSource } from './types';
import { buildSourceLink } from './protocol';
import { openExternalLink } from '@/lib/links/openExternalLink';

interface SourceCardsListProps {
  sources: OzicSource[];
  palette: ThemePalette;
}

export function SourceCardsList({ sources, palette }: SourceCardsListProps) {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) return null;

  const visibleSources = expanded ? sources : sources.slice(0, 3);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: palette.secondary }]}>
          참고한 자료 ({sources.length})
        </Text>
        {sources.length > 3 && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setExpanded((prev) => !prev)}
            style={styles.expandBtn}
          >
            <Text style={[styles.expandText, { color: palette.accent }]}>
              {expanded ? '간략히 접기 ▲' : `전체 보기 (${sources.length}개) ▼`}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.cardsWrapper}>
        {visibleSources.map((source, index) => {
          const isYoutube = source.source === 'YOUTUBE';
          const isCafe = ['CAFE', 'NAVER_CAFE'].includes(source.source);
          const brand = isYoutube
            ? '유튜브'
            : isCafe
              ? '네이버 카페'
              : source.source;
          return (
            <Pressable
              key={`${source.url}-${index}`}
              accessibilityRole="link"
              accessibilityLabel={`출처 ${index + 1}. ${brand}, ${source.title}`}
              onPress={() => openExternalLink(() => buildSourceLink(source))}
              style={({ pressed }) => [
                styles.cardItem,
                {
                  borderColor: palette.cardBorder,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.badgeRow}>
                  <Text style={[styles.indexNumber, { color: palette.accent }]}>
                    [{index + 1}]
                  </Text>
                  {(isYoutube || isCafe) && (
                    <Image
                      accessible={false}
                      source={
                        isYoutube
                          ? require('../../../assets/source-logos/youtube.png')
                          : require('../../../assets/source-logos/naver-cafe.jpeg')
                      }
                      style={styles.brandIcon}
                    />
                  )}
                  <Text
                    style={[
                      styles.sourceTypeBadge,
                      {
                        color: palette.secondary,
                      },
                    ]}
                  >
                    {brand}
                  </Text>
                  {source.category && (
                    <View
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[styles.categoryText, { color: palette.accent }]}
                      >
                        {source.category}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.arrowIcon, { color: palette.secondary }]}>
                  ↗
                </Text>
              </View>
              <Text
                numberOfLines={2}
                style={[styles.cardTitle, { color: palette.text }]}
              >
                {source.title || '출처 자료'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  expandBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  expandText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardsWrapper: {
    gap: 6,
  },
  cardItem: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 2,
    paddingVertical: 10,
    gap: 5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  indexNumber: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  brandIcon: { width: 22, height: 22, borderRadius: 5 },
  sourceTypeBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  categoryChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  arrowIcon: {
    fontSize: 13,
  },
  cardTitle: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '500',
  },
});
