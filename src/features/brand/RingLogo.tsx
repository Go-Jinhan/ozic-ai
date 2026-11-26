import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

import type { ThemePalette } from '@/theme/colors';

type RingLogoProps = {
  palette: ThemePalette;
  size?: number;
};

// 웹 홈페이지의 3D 티타늄 링 로고 (상시 부드러운 자전 회전 효과 반영)
export function RingLogo({ palette, size = 110 }: RingLogoProps) {
  const glow = size * 1.5;
  const [spinAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spin.start();
    return () => spin.stop();
  }, [spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="OZic AI 로고"
      style={[styles.wrap, { width: glow, height: glow }]}
    >
      <View
        style={[
          styles.glow,
          {
            width: glow,
            height: glow,
            borderRadius: glow / 2,
            backgroundColor: palette.accent,
            shadowColor: palette.accent,
            shadowRadius: size * 0.4,
          },
        ]}
      />
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <Image
          source={require('../../../assets/ozic-ring-3d.png')}
          style={{ width: size, height: size }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    opacity: 0.14,
    shadowOpacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
  },
});
