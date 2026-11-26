import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

const nativeGlass = isLiquidGlassAvailable();

export function GlassButton({ children, style, ...props }: PressableProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={(state) => [
        styles.button,
        typeof style === 'function' ? style(state) : style,
        state.pressed && styles.pressed,
      ]}
    >
      {(state) => {
        const radius =
          StyleSheet.flatten(typeof style === 'function' ? style(state) : style)
            ?.borderRadius ?? 14;
        return (
          <>
            {nativeGlass ? (
              <GlassView
                pointerEvents="none"
                accessible={false}
                glassEffectStyle="clear"
                style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
              />
            ) : (
              <View
                pointerEvents="none"
                accessible={false}
                style={[
                  StyleSheet.absoluteFill,
                  styles.material,
                  { borderRadius: radius },
                ]}
              />
            )}
            {typeof children === 'function' ? children(state) : children}
          </>
        );
      }}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: { overflow: 'hidden', borderRadius: 14 },
  pressed: { opacity: 0.78 },
  material: {
    backgroundColor: 'rgba(234,208,185,0.12)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,245,228,0.36)',
  },
});
