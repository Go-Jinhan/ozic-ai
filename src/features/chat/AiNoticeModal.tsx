import { GlassButton } from '@/components/GlassButton';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AiNoticeModalProps {
  visible: boolean;
  onClose: () => void;
}

const NOTICE_INTRO =
  'AI는 답변 속도와 편의성에서 큰 유익이 있지만 반드시 주의해야 하는 부분이 있습니다.';

const NOTICE_KEY_POINTS = [
  '오직(OZic) AI는 정통 개혁주의 신학 자료를 기반으로 하여 신학적 정확도가 높지만, 개인의 주관적인 상황을 분석하고 적용하는 데는 한계가 있습니다.',
  '진학, 결혼, 사업, 투자, 이사 등 개인의 사적이고 구체적인 질문에는 오류가 발생할 수 있습니다.',
  '자신의 상황을 객관적으로 적지 못하고 주관적인 감정으로 질문하면, AI가 객관적 답변이 아니라 원하는 방향으로 답할 수 있습니다.',
];

const NOTICE_CLOSING =
  '이런 문제는 반드시 목회자와의 상담을 통해 올바른 방향을 잡아야 합니다. AI는 항상 보조적 도구로 사용하시고, 교회 목회자와의 상담을 우선적으로 여겨 주시기 바랍니다.';

export function AiNoticeModal({ visible, onClose }: AiNoticeModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.backdrop}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={styles.card}
        >
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              ⚠️ AI 사용시 주의 사항
            </Text>
            <GlassButton
              accessibilityRole="button"
              accessibilityLabel="닫기"
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>×</Text>
            </GlassButton>
          </View>
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.content}
          >
            <Text style={styles.intro}>{NOTICE_INTRO}</Text>
            {NOTICE_KEY_POINTS.map((point) => (
              <View style={styles.row} key={point}>
                <View style={styles.dot} />
                <Text style={styles.point}>{point}</Text>
              </View>
            ))}
            <View style={styles.callout}>
              <Text style={styles.guidance}>{NOTICE_CLOSING}</Text>
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <GlassButton
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [
                styles.confirm,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.confirmText}>확인했습니다</Text>
            </GlassButton>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,15,10,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '94%',
    backgroundColor: '#FBF4E9',
    borderRadius: 24,
    overflow: 'hidden',
  },
  header: {
    paddingLeft: 22,
    paddingRight: 12,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#39271D',
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 28, color: '#755B47' },
  body: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: 22, paddingBottom: 5, gap: 14 },
  intro: { fontSize: 15, lineHeight: 23, color: '#655040' },
  row: { flexDirection: 'row', gap: 10 },
  dot: {
    width: 5,
    height: 5,
    marginTop: 9,
    borderRadius: 3,
    backgroundColor: '#986844',
  },
  point: { flex: 1, fontSize: 15, lineHeight: 23, color: '#392B23' },
  callout: {
    backgroundColor: '#F0E3D2',
    borderLeftWidth: 3,
    borderLeftColor: '#A77B54',
    borderRadius: 6,
    padding: 14,
  },
  guidance: {
    fontSize: 14,
    lineHeight: 22,
    color: '#453225',
    fontWeight: '500',
  },
  footer: { padding: 16, paddingHorizontal: 22 },
  confirm: {
    backgroundColor: '#72492F',
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  pressed: { backgroundColor: '#54341F' },
  confirmText: { fontSize: 16, fontWeight: '700', color: '#FFF9EF' },
});
