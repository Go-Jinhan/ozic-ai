import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RingLogo } from '@/features/brand/RingLogo';
import { colors } from '@/theme/colors';

export function WelcomeScreen() {
  const palette = colors.dark;

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: palette.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.introduction}>
          <RingLogo palette={palette} size={110} />
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: palette.text }]}
          >
            OZic AI
          </Text>
          <Text style={[styles.description, { color: palette.secondary }]}>
            정통 장로교 개혁주의 입장에서 답변해 드립니다.
          </Text>
        </View>
        <View
          style={[
            styles.notice,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.noticeTitle, { color: palette.text }]}>
            앱을 준비하고 있어요
          </Text>
          <Text style={[styles.noticeBody, { color: palette.secondary }]}>
            성경과 정통 개혁주의 교리 자료를 바탕으로 답하는 오직 AI를 곧
            앱에서도 만나실 수 있습니다.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 28,
    gap: 40,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  introduction: { gap: 16 },
  eyebrow: { fontSize: 15, fontWeight: '600', letterSpacing: 1 },
  title: { fontSize: 48, fontWeight: '700', letterSpacing: -2 },
  description: { fontSize: 20, lineHeight: 32 },
  notice: { borderWidth: 1, borderRadius: 20, padding: 24, gap: 10 },
  noticeTitle: { fontSize: 17, fontWeight: '600' },
  noticeBody: { fontSize: 15, lineHeight: 25 },
});
