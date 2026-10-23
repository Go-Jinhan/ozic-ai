import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ThemePalette } from '@/theme/colors';

interface AiNoticeModalProps {
  visible: boolean;
  onClose: () => void;
  palette: ThemePalette;
}

const NOTICE_INTRO =
  'AI는 답변 속도와 편의성에서 큰 유익이 있지만 반드시 주의해야 하는 부분이 있습니다.';

const NOTICE_KEY_POINTS = [
  '분당한마음개혁교회 AI는 신원균 목사님의 설교와 가르침 자료를 기반으로 하여 정확도가 90~100%에 가깝지만, 개인의 주관적인 상황을 분석하고 적용하는 데는 정확도가 떨어집니다.',
  '진학, 결혼, 사업, 투자, 이사 등 개인의 사적이고 구체적인 질문에는 오류가 발생할 수 있습니다.',
  '자신의 상황을 객관적으로 적지 못하고 주관적인 감정으로 질문하면, AI가 객관적 답변이 아니라 원하는 방향으로 답할 수 있습니다.',
];

const NOTICE_CLOSING =
  '이런 문제는 반드시 목회자와의 상담을 통해 올바른 방향을 잡아야 합니다. AI는 항상 보조적 도구로 사용하시고, 신원균 목사님과의 상담을 우선적으로 여겨 주시기 바랍니다.';

export function AiNoticeModal({
  visible,
  onClose,
  palette,
}: AiNoticeModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView style={styles.safeContainer}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            {/* Header */}
            <View
              style={[styles.header, { borderBottomColor: palette.border }]}
            >
              <Text style={[styles.headerTitle, { color: palette.text }]}>
                ⚠️ AI 사용 시 주의사항
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="모달 닫기"
                onPress={onClose}
                style={[
                  styles.closeButton,
                  {
                    backgroundColor: palette.chipBg,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.closeIcon, { color: palette.text }]}>
                  ✕
                </Text>
              </Pressable>
            </View>

            {/* Content */}
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
            >
              <Text style={[styles.introText, { color: palette.secondary }]}>
                {NOTICE_INTRO}
              </Text>

              <View style={styles.pointsList}>
                {NOTICE_KEY_POINTS.map((point, idx) => (
                  <View key={idx} style={styles.pointRow}>
                    <Text style={[styles.bullet, { color: palette.burgundy }]}>
                      •
                    </Text>
                    <Text style={[styles.pointText, { color: palette.text }]}>
                      {point}
                    </Text>
                  </View>
                ))}
              </View>

              <View
                style={[
                  styles.closingBox,
                  {
                    backgroundColor: palette.chipBg,
                    borderColor: palette.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.closingText, { color: palette.text }]}>
                  {NOTICE_CLOSING}
                </Text>
              </View>
            </ScrollView>

            {/* Bottom Button */}
            <View style={[styles.footer, { borderTopColor: palette.border }]}>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={[
                  styles.confirmButton,
                  { backgroundColor: palette.accent },
                ]}
              >
                <Text style={styles.confirmButtonText}>확인했습니다</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeContainer: {
    width: '100%',
    maxHeight: '90%',
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  modalCard: {
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  body: {
    maxHeight: 400,
  },
  bodyContent: {
    padding: 20,
    gap: 16,
  },
  introText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  pointsList: {
    gap: 12,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '900',
  },
  pointText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  closingBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  closingText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  footer: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  confirmButton: {
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    color: '#FCFAF7',
    fontSize: 15,
    fontWeight: '700',
  },
});
