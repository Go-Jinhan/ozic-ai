import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import type { LayoutRectangle, TextProps } from 'react-native';
import type { Inline } from './markdown';

type Box = Pick<LayoutRectangle, 'x' | 'y' | 'width' | 'height'>;
type Edge = 'start' | 'end';
type Mark = (children: ReactNode, key: number, color: string) => ReactNode;
type Props = Omit<TextProps, 'children'> & {
  nodes: Inline[];
  fill: string;
  render: (mark: Mark) => ReactNode;
};

const hasMark = (nodes: Inline[]): boolean =>
  nodes.some(
    (n) => n.type === 'highlight' || ('children' in n && hasMark(n.children)),
  );

function NativeLines({
  fill,
  render,
  nodes: _nodes,
  lineHeight,
  ...props
}: Props & { lineHeight: number }) {
  const [lines, setLines] = useState<Box[]>([]);
  const [edges, setEdges] = useState<Record<string, Box>>({});
  const wrapper = useRef<ComponentRef<typeof View>>(null);
  const markers = useRef(new Map<string, ComponentRef<typeof View>>());
  useLayoutEffect(() => {
    const parent = wrapper.current;
    if (!parent || !lines.length) return;
    let alive = true;
    const tick = requestAnimationFrame(() => {
      markers.current.forEach((view, key) => {
        view.measureLayout(parent, (x, y, width, height) => {
          if (!alive) return;
          setEdges((prev) =>
            prev[key]?.x === x && prev[key]?.y === y
              ? prev
              : { ...prev, [key]: { x, y, width, height } },
          );
        });
      });
    });
    return () => {
      alive = false;
      cancelAnimationFrame(tick);
    };
  }, [lines, _nodes]);
  let count = 0;
  const anchor = (id: number, side: Edge) => (
    <View
      collapsable={false}
      pointerEvents="none"
      accessible={false}
      style={{ width: 3, height: 2 }}
      ref={(view) => {
        const key = id + side;
        if (view) markers.current.set(key, view);
        else markers.current.delete(key);
      }}
    />
  );
  const children = render((content, key, color) => {
    const id = count++;
    return (
      <Fragment key={key}>
        {anchor(id, 'start')}
        <Text style={{ color, fontWeight: '600', lineHeight }}>{content}</Text>
        {anchor(id, 'end')}
      </Fragment>
    );
  });
  const backgrounds: ReactNode[] = [];
  // 같은 줄의 실제 시작·끝 좌표 사이만 칠해 뒤따르는 일반 문장의 위치를 보존한다.
  const lineAt = (box: Box) =>
    lines.findIndex(
      (line) =>
        box.y + box.height / 2 >= line.y &&
        box.y + box.height / 2 < line.y + line.height,
    );
  for (let id = 0; id < count; id++) {
    const start = edges[id + 'start'],
      end = edges[id + 'end'];
    if (!start || !end) continue;
    const first = lineAt(start),
      last = lineAt(end);
    if (first < 0 || last < first) continue;
    for (let i = first; i <= last; i++) {
      const line = lines[i];
      const x = i === first ? start.x : line.x;
      const right = i === last ? end.x + end.width : line.x + line.width;
      if (right <= x) continue;
      backgrounds.push(
        <View
          key={id + '-' + i}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x,
            top: line.y + 3,
            width: right - x,
            height: Math.max(1, line.height - 6),
            backgroundColor: fill,
            borderRadius: 5,
          }}
        />,
      );
    }
  }
  return (
    <View
      ref={wrapper}
      collapsable={false}
      style={{ flexShrink: 1, minWidth: 0 }}
    >
      {backgrounds}
      <Text
        {...props}
        onTextLayout={({ nativeEvent: { lines: next } }) =>
          setLines((prev) =>
            prev.length === next.length &&
            prev.every(
              (l, i) =>
                l.x === next[i].x &&
                l.y === next[i].y &&
                l.height === next[i].height &&
                l.width === next[i].width,
            )
              ? prev
              : next,
          )
        }
      >
        {/* iOS가 첫 측정용 뷰 대신 본문의 줄 높이로 문단을 시작하게 한다. */}
        {'\u200B'}
        {children}
      </Text>
    </View>
  );
}

export function HighlightedText({ nodes, render, fill, ...props }: Props) {
  const marked = hasMark(nodes);
  const lineHeight = (StyleSheet.flatten(props.style)?.lineHeight ?? 30) + 6;
  const style = marked ? [props.style, { lineHeight }] : props.style;
  if (marked && Platform.OS !== 'web')
    return (
      <NativeLines
        {...props}
        style={style}
        nodes={nodes}
        fill={fill}
        render={render}
        lineHeight={lineHeight}
      />
    );
  return (
    <Text {...props} style={style}>
      {render((children, key, color) => (
        <Text
          key={key}
          style={{
            color,
            fontWeight: '600',
            backgroundColor: fill,
            borderRadius: 5,
            paddingHorizontal: 4,
            paddingVertical: 3,
          }}
        >
          {children}
        </Text>
      ))}
    </Text>
  );
}

export type { Mark };
