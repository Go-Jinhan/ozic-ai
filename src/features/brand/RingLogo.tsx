import { type Ref, useEffect, useImperativeHandle, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useFrameCallback,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

// 원본 GLB를 수직축으로 한 바퀴 돌려 렌더링한 24×21 프레임 시트.
const columns = 24;
const rows = 21;
const frames = columns * rows;

export interface RingInteraction {
  pressIn: () => void;
  pressOut: () => void;
}

export function RingLogo({
  size = 96,
  spinning = true,
  ref,
}: {
  size?: number;
  spinning?: boolean;
  ref?: Ref<RingInteraction>;
}) {
  const pressedAt = useRef(0);
  const progress = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const speed = useSharedValue(1);
  const animation = useFrameCallback(({ timeSincePreviousFrame }) => {
    if (timeSincePreviousFrame === null) return;
    const elapsed = Math.min(timeSincePreviousFrame, 64);
    progress.value =
      (progress.value + (elapsed * frames * speed.value) / 8400) % frames;
  }, false);

  useEffect(() => {
    animation.setActive(!reducedMotion && spinning);
    if (reducedMotion || !spinning) progress.set(0);
    return () => {
      animation.setActive(false);
      cancelAnimation(speed);
    };
  }, [animation, progress, reducedMotion, speed, spinning]);

  const position = useAnimatedStyle(() => {
    const frame = Math.floor(progress.value) % frames;
    return {
      transform: [
        { translateX: -(frame % columns) * size },
        { translateY: -Math.floor(frame / columns) * size },
      ],
    };
  });

  function pressIn() {
    pressedAt.current = Date.now();
    if (!reducedMotion)
      speed.set(
        withTiming(28, {
          duration: 3200,
          easing: Easing.bezier(0.32, 0.12, 0.4, 1),
        }),
      );
  }
  function pressOut() {
    if (reducedMotion) return;
    const settle = withTiming(1, { duration: 560 });
    // 짧게 탭해도 반응을 볼 수 있도록 작은 회전 충격을 준다.
    speed.set(
      Date.now() - pressedAt.current < 220 && speed.get() < 3
        ? withSequence(withTiming(3, { duration: 140 }), settle)
        : settle,
    );
  }
  useImperativeHandle(ref, () => ({ pressIn, pressOut }));

  return (
    <Pressable
      hitSlop={10}
      onPressIn={pressIn}
      onPressOut={pressOut}
      accessible
      accessibilityRole="image"
      accessibilityLabel="OZic AI 로고"
      accessibilityHint={
        reducedMotion ? undefined : '누르고 있으면 링이 더 빠르게 회전합니다'
      }
      style={[styles.frame, { width: size, height: size }]}
    >
      <Animated.Image
        pointerEvents="none"
        accessible={false}
        accessibilityIgnoresInvertColors
        source={require('../../../assets/ozic-ring-turntable.png')}
        resizeMethod="scale"
        resizeMode="stretch"
        style={[{ width: size * columns, height: size * rows }, position]}
      />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignSelf: 'center', alignItems: 'flex-start' },
});
