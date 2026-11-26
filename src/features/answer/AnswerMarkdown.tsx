import { useMemo } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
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
  onLinkPress?: (url: string) => void;
  palette?: Palette;
  style?: StyleProp<ViewStyle>;
}

/** Presentation only: no chat imports, fetching, state transitions or URL I/O. */
export function AnswerMarkdown({
  content,
  sources = [],
  onSourcePress,
  onLinkPress,
  palette: suppliedPalette,
  style,
}: AnswerMarkdownProps) {
  const scheme = useColorScheme();
  const palette =
    suppliedPalette ?? colors[scheme === 'dark' ? 'dark' : 'light'];
  const blocks = useMemo(() => parseAnswerMarkdown(content), [content]);

  const inline = (nodes: Inline[], insideLink = false): React.ReactNode =>
    nodes.map((node, index) => {
      switch (node.type) {
        case 'text':
          return node.text;
        case 'break':
          return '\n';
        case 'code':
          return (
            <Text key={index} style={[styles.code, { color: palette.accent }]}>
              {node.text}
            </Text>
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
        case 'emphasis':
          return (
            <Text
              key={index}
              style={
                node.type === 'highlight'
                  ? {
                      backgroundColor: palette.chipBg,
                      color:
                        palette === colors.dark
                          ? '#fde68a'
                          : palette.accentDark,
                      fontWeight: '600',
                    }
                  : { fontStyle: 'italic' }
              }
            >
              {inline(node.children, insideLink)}
            </Text>
          );
        case 'strong':
          return (
            <Text key={index} style={styles.strong}>
              {inline(node.children, insideLink)}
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
              {inline(node.children, true)}
            </Text>
          );
        }
        case 'citation':
          return node.numbers.map((number, position) => {
            const source = citationSource(sources, number);
            const active = !!source && !!onSourcePress && !insideLink;
            return (
              <Text
                key={`${index}-${position}`}
                accessibilityRole={active ? 'link' : undefined}
                accessibilityLabel={
                  active
                    ? `출처 ${number}. ${source?.title || '출처 자료'}`
                    : undefined
                }
                onPress={active ? () => onSourcePress?.(number) : undefined}
                style={[
                  styles.citation,
                  { color: palette.accent },
                  { backgroundColor: palette.chipBg },
                ]}
              >
                {`[${number}]`}
              </Text>
            );
          });
      }
    });

  const body = (
    nodes: Inline[],
    key: string | number,
    textStyle?: TextStyle,
  ) => (
    <Text
      key={key}
      selectable
      style={[styles.body, { color: palette.text }, textStyle]}
    >
      {inline(nodes)}
    </Text>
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
            <Text
              selectable
              accessibilityRole="header"
              style={[
                styles.heading,
                {
                  color: block.level === 4 ? palette.accentDark : palette.text,
                  fontSize: 22 - block.level * 1.5,
                  lineHeight: 32 - block.level * 1.5,
                  fontWeight: block.level === 1 ? '900' : '700',
                },
              ]}
            >
              {inline(content)}
            </Text>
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
          <View
            key={key}
            style={[
              styles.quote,
              { borderColor: palette.accent, backgroundColor: palette.chipBg },
            ]}
          >
            {block.lines.map((line, index) => body(line, index))}
          </View>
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
                  {body(item.content, 'title')}
                  {item.lines.map((line, lineIndex) =>
                    body(line, `line-${lineIndex}`, {
                      color: palette.secondary,
                    }),
                  )}
                  {item.children.map((child, childIndex) =>
                    renderBlock(child, `child-${childIndex}`),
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
                          borderColor: palette.border,
                          backgroundColor:
                            rowIndex === 0 ? palette.chipBg : undefined,
                        },
                      ]}
                    >
                      <Text
                        selectable
                        style={[
                          styles.body,
                          {
                            color:
                              rowIndex === 0
                                ? palette.accentDark
                                : palette.text,
                            fontSize: 14,
                            lineHeight: 22,
                            textAlign: block.alignments[columnIndex],
                          },
                          rowIndex === 0 && styles.strong,
                        ]}
                      >
                        {inline(cell)}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        );
    }
  };

  return <View style={[styles.root, style]}>{blocks.map(renderBlock)}</View>;
}

const styles = StyleSheet.create({
  root: { gap: 12, minWidth: 0, alignSelf: 'stretch' },
  body: { fontSize: 16, lineHeight: 27, flexShrink: 1 },
  strong: { fontWeight: '700' },
  code: { fontWeight: '700' },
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
  link: { textDecorationLine: 'underline' },
  citation: { fontSize: 12, fontWeight: '700' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, marginVertical: 8 },
  quote: {
    borderLeftWidth: 4,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    padding: 12,
    gap: 6,
  },
  list: { gap: 10 },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  marker: { minWidth: 20, flexShrink: 0 },
  listContent: { flex: 1, minWidth: 0, gap: 6 },
  table: { overflow: 'hidden', borderWidth: 1, borderRadius: 12, flexGrow: 0 },
  tableRow: { flexDirection: 'row', alignItems: 'stretch' },
  cell: {
    width: 180,
    padding: 12,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
