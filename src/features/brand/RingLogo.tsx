import { Image, StyleSheet, View } from 'react-native';

import type { ThemePalette } from '@/theme/colors';

type RingLogoProps = {
  palette: ThemePalette;
  size?: number;
};

// 웹 홈페이지의 3D 티타늄 링 로고. 뒤의 원형 후광으로 골드 글로우를 낸다.
export function RingLogo({ palette, size = 96 }: RingLogoProps) {
  const glow = size * 1.5;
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
            shadowRadius: size * 0.3,
          },
        ]}
      />
      <Image
        source={require('../../../assets/ozic-ring-3d.png')}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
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
