import { LinearGradient } from 'expo-linear-gradient';
import { HighlightedText, type Mark } from './HighlightedText';
import { SourceLogo } from './SourceLogo';
import { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import { colors } from '../../theme/colors';
import { citationSource, parseAnswerMarkdown } from './markdown';
import type { AnswerBlock, AnswerSource, Inline } from './markdown';

type Palette = { [Key in keyof typeof colors.light]: string };

export interface AnswerMarkdownProps {
  content: string;
  sources?: readonly AnswerSource[];
  /** One-based original array position; the caller owns URL/time-link opening. */
  onSourcePress?: (sourceNumber: number) => void;
  /** HTTP(S) only. The caller owns native Linking and its error UI. */
  onCopyCode?: (value: string) => Promise<boolean>;
  onLinkPress?: (url: string) => void;
  palette?: Palette;
  style?: StyleProp<ViewStyle>;
}

function CopyableCode({
  value,
  color,
  onCopy,
}: {
  value: string;
  color: string;
  onCopy?: AnswerMarkdownProps['onCopyCode'];
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Text
      style={[styles.code, { color }]}
      accessibilityRole={onCopy ? 'button' : undefined}
      accessibilityLabel={onCopy ? value + ' 복사' : undefined}
      onPress={
        onCopy
          ? async () => {
              try {
                setCopied(await onCopy(value));
              } catch {
                setCopied(false);
              }
            }
          : undefined
      }
    >
      {value}
      {copied ? ' ✓' : ''}
    </Text>
  );
}

/** Presentation only: no chat imports, fetching, state transitions or URL I/O. */
export function AnswerMarkdown({
  content,
  sources = [],
  onSourcePress,
  onCopyCode,
  onLinkPress,
  palette: suppliedPalette,
  style,
}: AnswerMarkdownProps) {
  const { fontScale } = useWindowDimensions();
  const scheme = useColorScheme();
  const palette =
    suppliedPalette ?? colors[scheme === 'dark' ? 'dark' : 'light'];
  const [width, setWidth] = useState(0);
  const [selectedCitations, setSelectedCitations] = useState<number[]>([]);
  const [anchor, setAnchor] = useState({ above: false, offset: 16 });
  const [allCitations, setAllCitations] = useState(false);
  const hiddenCount = Math.max(0, selectedCitations.length - 2);
  const canExpand = !allCitations && hiddenCount > 0;
  const dark = palette.text === colors.dark.text;
  const gold = dark ? '234,208,185' : '158,111,72';
  const blocks = useMemo(() => parseAnswerMarkdown(content), [content]);

  const inline = (
    nodes: Inline[],
    mark: Mark,
    insideLink = false,
  ): React.ReactNode =>
    nodes.map((node, index) => {
      switch (node.type) {
        case 'text':
          return node.text;
        case 'break':
          return '\n';
        case 'code':
          return (
            <CopyableCode
              key={index}
              value={node.text}
              color={palette.accentDark}
              onCopy={insideLink ? undefined : onCopyCode}
            />
          );
        case 'image':
          return (
            <Image
              key={index}
              accessibilityLabel={node.alt}
              source={
                node.url ===
                'https://www.reformedchurch.or.kr/images/youtube.svg'
                  ? require('../../../assets/source-logos/youtube.png')
                  : node.url ===
                      'https://www.reformedchurch.or.kr/images/naver-cafe.jpeg'
                    ? require('../../../assets/source-logos/naver-cafe.jpeg')
                    : { uri: node.url }
              }
              style={{ width: 22, height: 22 }}
              resizeMode="contain"
            />
          );
        case 'highlight':
          return mark(
            inline(node.children, mark, insideLink),
            index,
            dark ? '#fee685' : colors.light.text,
          );
        case 'emphasis':
          return (
            <Text
              key={index}
              style={
                insideLink
                  ? styles.emphasis
                  : [
                      styles.emphasis,
                      { color: dark ? palette.accent : palette.accentDark },
                    ]
              }
            >
              {inline(node.children, mark, insideLink)}
            </Text>
          );
        case 'strong':
          return (
            <Text key={index} style={styles.strong}>
              {inline(node.children, mark, insideLink)}
            </Text>
          );
        case 'link': {
          const active = !!onLinkPress && !insideLink;
          return (
            <Text
              key={index}
              accessibilityRole={active ? 'link' : undefined}
              onPress={active ? () => onLinkPress?.(node.url) : undefined}
              style={
                active ? [styles.link, { color: palette.accent }] : undefined
              }
            >
              {inline(node.children, mark, true)}
            </Text>
          );
        }
        case 'citation': {
          const available = [...new Set(node.numbers)].filter((number) =>
            citationSource(sources, number),
          );
          if (!onSourcePress || insideLink || !available.length)
            return (
              <Text
                key={index}
                style={[styles.citation, { color: palette.accent }]}
              >
                {node.numbers.map((n) => '[' + n + ']').join(', ')}
              </Text>
            );
          const multiple = node.numbers.length > 1;
          const number = available[0];
          const source = sources[number - 1];
          const badgeWidth = multiple ? 24 : 32 + String(number).length * 8;
          return (
            <Pressable
              key={index}
              accessibilityRole={multiple ? 'button' : 'link'}
              accessibilityLabel={
                multiple
                  ? '인용 출처 ' + available.join(', ') + ' 보기'
                  : '출처 ' + number + '. ' + (source.title || '출처 자료')
              }
              hitSlop={multiple ? 7 : 4}
              onPress={(event) => {
                if (!multiple) {
                  onSourcePress(number);
                  return;
                }
                const height = Dimensions.get('window').height;
                const y = event.nativeEvent.pageY;
                const above = y > height / 2;
                setAnchor({
                  above,
                  offset: Math.max(16, (above ? height - y : y) + 12),
                });
                setAllCitations(false);
                setSelectedCitations(available);
              }}
              style={[
                styles.citationBadge,
                {
                  width: badgeWidth * Math.max(1, fontScale),
                  height: (multiple ? 16 : 20) * Math.max(1, fontScale),
                  backgroundColor: palette.chipBg,
                  borderColor: palette.cardBorder,
                },
              ]}
            >
              {multiple ? (
                [0, 1, 2].map((dot) => (
                  <View
                    key={dot}
                    pointerEvents="none"
                    style={[
                      styles.citationDot,
                      { backgroundColor: palette.accentDark },
                    ]}
                  />
                ))
              ) : (
                <>
                  <SourceLogo type={source.source} size={12} />
                  <Text
                    style={[styles.citation, { color: palette.accentDark }]}
                  >
                    {number}
                  </Text>
                </>
              )}
            </Pressable>
          );
        }
      }
    });

  const fill = dark ? 'rgba(234,208,185,0.30)' : 'rgba(158,111,72,0.25)';
  const body = (
    nodes: Inline[],
    key: string | number,
    textStyle?: TextStyle,
  ) => (
    <HighlightedText
      nodes={nodes}
      fill={fill}
      render={(mark) => inline(nodes, mark)}
      key={key}
      selectable
      textBreakStrategy="highQuality"
      lineBreakStrategyIOS="hangul-word"
      style={[styles.body, { color: palette.text }, textStyle]}
    />
  );

  const renderBlock = (
    block: AnswerBlock,
    key: string | number,
  ): React.ReactNode => {
    switch (block.type) {
      case 'paragraph':
        return body(block.content, key);
      case 'heading': {
        const first = block.content[0];
        const number =
          block.level === 3 && first?.type === 'text'
            ? /^(\d+)[.)]?\s+/.exec(first.text)
            : null;
        const content =
          number && first?.type === 'text'
            ? [
                { ...first, text: first.text.slice(number[0].length) },
                ...block.content.slice(1),
              ]
            : block.content;
        return (
          <View
            key={key}
            style={[
              styles.headingRow,
              { marginTop: key === 0 ? 0 : block.level === 2 ? 15 : 7 },
              block.level === 1 && {
                borderBottomWidth: 2,
                borderColor: palette.cardBorder,
                paddingBottom: 9,
              },
            ]}
          >
            {block.level === 2 && (
              <View
                style={[styles.headingBar, { backgroundColor: palette.accent }]}
              />
            )}
            {block.level === 3 &&
              (number ? (
                <View
                  style={[
                    styles.numberBadge,
                    {
                      backgroundColor: palette.chipBg,
                      borderColor: palette.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.numberText, { color: palette.accentDark }]}
                  >
                    {number[1]}
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.headingDash,
                    { backgroundColor: palette.accent },
                  ]}
                />
              ))}
            {block.level === 4 && (
              <View
                style={[styles.diamond, { backgroundColor: palette.accent }]}
              />
            )}
            <HighlightedText
              nodes={content}
              fill={fill}
              render={(mark) => inline(content, mark)}
              selectable
              accessibilityRole="header"
              style={[
                styles.heading,
                {
                  color: block.level === 4 ? palette.accentDark : palette.text,
                  fontSize: [24, 21, 19, 17][block.level - 1],
                  lineHeight: [34, 31, 29, 27][block.level - 1],
                  fontWeight: block.level === 1 ? '900' : '700',
                },
              ]}
            />
          </View>
        );
      }
      case 'rule':
        return (
          <View
            key={key}
            style={[styles.rule, { borderColor: palette.border }]}
          />
        );
      case 'quote':
        return (
          <LinearGradient
            key={key}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            colors={[
              'rgba(' + gold + ',0.15)',
              'rgba(' + gold + ',0.04)',
              'rgba(' + gold + ',0)',
            ]}
            style={[styles.quote, { borderLeftColor: palette.accent }]}
          >
            {block.lines.map((line, index) =>
              body(line, index, { fontWeight: '500', lineHeight: 27 }),
            )}
          </LinearGradient>
        );
      case 'list':
        return (
          <View key={key} style={styles.list}>
            {block.items.map((item, index) => (
              <View key={index} style={styles.listRow}>
                {block.ordered ? (
                  <View
                    style={[
                      styles.numberBadge,
                      {
                        backgroundColor: palette.chipBg,
                        borderColor: palette.cardBorder,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.numberText, { color: palette.accentDark }]}
                    >
                      {index + 1}
                    </Text>
                  </View>
                ) : (
                  <View
                    style={[styles.bullet, { backgroundColor: palette.accent }]}
                  />
                )}
                <View style={styles.listContent}>
                  {body(item.content, 'title', { fontWeight: '500' })}
                  {item.lines.map((line, lineIndex) =>
                    body(line, `line-${lineIndex}`, {
                      color: palette.secondary,
                      fontSize: 16,
                      lineHeight: 26,
                    }),
                  )}
                  {item.children.length > 0 && (
                    <View
                      style={[
                        styles.nestedList,
                        { borderLeftColor: palette.cardBorder },
                      ]}
                    >
                      {item.children.map((child, childIndex) =>
                        renderBlock(child, childIndex),
                      )}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        );
      case 'table':
        return (
          <ScrollView
            key={key}
            horizontal
            nestedScrollEnabled
            accessibilityLabel="답변 표"
            accessibilityHint="좌우로 스크롤하여 모든 열을 확인할 수 있습니다."
            style={[styles.table, { borderColor: palette.border }]}
          >
            <View>
              {block.rows.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.tableRow}>
                  {row.map((cell, columnIndex) => (
                    <View
                      key={columnIndex}
                      style={[
                        styles.cell,
                        {
                          width: Math.max(
                            130,
                            Math.floor((width - 2) / block.alignments.length),
                          ),
                          borderColor: palette.cardBorder,
                          backgroundColor:
                            rowIndex === 0 ? palette.chipBg : undefined,
                        },
                      ]}
                    >
                      <HighlightedText
                        nodes={cell}
                        fill={fill}
                        render={(mark) => inline(cell, mark)}
                        selectable
                        style={[
                          styles.body,
                          {
                            color:
                              rowIndex === 0
                                ? palette.accentDark
                                : palette.text,
                            fontSize: 16,
                            lineHeight: 25,
                            textAlign: block.alignments[columnIndex],
                          },
                          rowIndex === 0 && styles.strong,
                        ]}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        );
    }
  };

  return (
    <View
      style={[styles.root, style]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {blocks.map(renderBlock)}
      {selectedCitations.length > 0 && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedCitations([])}
        >
          <View
            style={[
              styles.overlay,
              anchor.above
                ? { justifyContent: 'flex-end', paddingBottom: anchor.offset }
                : { justifyContent: 'flex-start', paddingTop: anchor.offset },
            ]}
          >
            <Pressable
              accessibilityLabel="출처 목록 닫기"
              onPress={() => setSelectedCitations([])}
              style={StyleSheet.absoluteFill}
            />
            <View
              accessibilityViewIsModal
              style={[
                styles.sourcePanel,
                {
                  backgroundColor: dark ? '#4A3524' : '#FBF5EB',
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                accessibilityRole="header"
                style={[styles.panelTitle, { color: palette.text }]}
              >
                인용한 자료
              </Text>
              <ScrollView>
                {selectedCitations
                  .slice(0, allCitations ? undefined : 2)
                  .map((number) => {
                    const source = citationSource(sources, number);
                    return (
                      source && (
                        <Pressable
                          key={number}
                          accessibilityRole="link"
                          style={[
                            styles.sourceRow,
                            { borderColor: palette.cardBorder },
                          ]}
                          onPress={() => {
                            setSelectedCitations([]);
                            onSourcePress?.(number);
                          }}
                        >
                          <Text
                            style={[
                              styles.sourceNumber,
                              { color: palette.accentDark },
                            ]}
                          >
                            [{number}]
                          </Text>
                          <SourceLogo type={source.source} />
                          <Text
                            style={[
                              styles.sourceTitle,
                              { color: palette.text },
                            ]}
                          >
                            {source.title || '출처 자료'} ↗
                          </Text>
                        </Pressable>
                      )
                    );
                  })}
              </ScrollView>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (canExpand) setAllCitations(true);
                  else setSelectedCitations([]);
                }}
                style={styles.close}
              >
                <Text style={{ color: palette.accentDark, fontWeight: '700' }}>
                  {canExpand ? `+${hiddenCount}개 더 보기` : '닫기'}
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14, minWidth: 0, alignSelf: 'stretch' },
  body: { fontSize: 17, lineHeight: 30, flexShrink: 1 },
  strong: { fontWeight: '700' },
  code: { fontWeight: '800' },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 8,
  },
  heading: { flexShrink: 1, letterSpacing: -0.45 },
  headingBar: { width: 5, height: 21, borderRadius: 3 },
  headingDash: { width: 13, height: 4, borderRadius: 2 },
  diamond: {
    width: 8,
    height: 8,
    marginHorizontal: 2,
    transform: [{ rotate: '45deg' }],
  },
  numberBadge: {
    minWidth: 22,
    minHeight: 22,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    marginTop: 2,
  },
  numberText: { fontSize: 12, fontWeight: '800' },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 10,
    marginHorizontal: 4,
  },
  emphasis: { fontStyle: 'italic' },
  link: { textDecorationLine: 'underline', textDecorationStyle: 'solid' },
  citationBadge: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
  },
  citationDot: { width: 2, height: 2, borderRadius: 1 },
  citation: { fontSize: 12, fontWeight: '700' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, marginVertical: 8 },
  quote: {
    borderLeftWidth: 4,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 10,
    gap: 4,
  },
  list: { gap: 15 },
  nestedList: { borderLeftWidth: 2, marginTop: 5, paddingLeft: 12 },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },

  listContent: { flex: 1, minWidth: 0, gap: 6 },
  table: { overflow: 'hidden', borderWidth: 1, borderRadius: 12, flexGrow: 0 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sourcePanel: {
    width: '100%',
    maxWidth: 340,
    maxHeight: '95%',
    padding: 12,
    borderWidth: 1,
    borderRadius: 18,
  },
  panelTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  sourceRow: {
    flexDirection: 'row',
    gap: 10,
    minHeight: 48,
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sourceNumber: { fontSize: 15, fontWeight: '700' },
  sourceTitle: { flex: 1, fontSize: 16, lineHeight: 24 },
  close: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tableRow: { flexDirection: 'row', alignItems: 'stretch' },
  cell: {
    padding: 12,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
