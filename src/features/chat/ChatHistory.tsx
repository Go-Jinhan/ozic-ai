import { GlassButton } from '@/components/GlassButton';
import {
  Alert,
  Platform,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';

import type { colors } from '@/theme/colors';
import { getAgeTier } from './content/ageTiers';
import type { ChatHistoryStore, HistorySnapshot } from './recovery/store';

export function ChatHistory({
  visible,
  onClose,
  onOpen,
  palette,
  state,
  session,
}: {
  visible: boolean;
  onClose: () => void;
  onOpen: () => void;
  palette: typeof colors.light | typeof colors.dark;
  state: HistorySnapshot;
  session: ChatHistoryStore;
}) {
  const conversations = state.conversations.filter((item) => item.turns.length);
  const remove = (id?: string) => {
    const title = id ? '이 대화를 삭제할까요?' : '대화 기록을 초기화할까요?';
    const message = '삭제한 대화는 복구할 수 없습니다.';
    const confirm = async () => {
      const selected = id === state.selectedConversationId;
      const success = await (id
        ? session.deleteConversation(id)
        : session.deleteAll());
      if (success && (selected || !id)) onOpen();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(title + '\n' + message)) void confirm();
      return;
    }
    Alert.alert(title, message, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: () => void confirm() },
    ]);
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <SafeAreaView
          style={[styles.screen, { backgroundColor: palette.background }]}
        >
          <View style={styles.heading}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: palette.text }]}
            >
              대화 기록
            </Text>
            <GlassButton
              accessibilityRole="button"
              onPress={onClose}
              style={styles.button}
            >
              <Text style={{ color: palette.text }}>닫기</Text>
            </GlassButton>
          </View>
          <Text style={[styles.description, { color: palette.secondary }]}>
            대화는 삭제할 때까지 이 기기에 보관됩니다. 앱을 삭제하면 복원할 수
            없습니다.
          </Text>
          {state.deleting && (
            <Text
              accessibilityRole="alert"
              style={[styles.description, { color: palette.text }]}
            >
              기기에 삭제 내용을 반영하는 중…
            </Text>
          )}
          {state.saveError && (
            <View style={styles.description}>
              <Text accessibilityRole="alert" style={{ color: palette.text }}>
                변경 내용을 저장하지 못했어요.
              </Text>
              <GlassButton
                accessibilityRole="button"
                disabled={state.saving || state.deleting}
                onPress={() => {
                  void session.flush();
                }}
                style={styles.button}
              >
                <Text style={{ color: palette.accent }}>저장 다시 시도</Text>
              </GlassButton>
            </View>
          )}
          <GlassButton
            accessibilityRole="button"
            disabled={state.loadStatus !== 'ready' || state.deleting}
            style={[styles.button, { marginHorizontal: 20 }]}
            onPress={() => {
              if (session.newConversation(!state.privateMode)) {
                onOpen();
                onClose();
              }
            }}
          >
            <Text style={{ color: palette.accent }}>
              {state.privateMode
                ? '기록되는 새 대화 시작'
                : '기록 없이 임시 대화 시작'}
            </Text>
          </GlassButton>
          <ScrollView contentContainerStyle={styles.list}>
            {!conversations.length && !state.deleting && (
              <Text style={{ color: palette.secondary }}>
                아직 저장된 대화가 없습니다.
              </Text>
            )}
            {conversations.map((item) => {
              const title = item.turns[0].question;
              return (
                <View
                  key={item.id}
                  style={[styles.row, { borderColor: palette.border }]}
                >
                  <GlassButton
                    testID={`open-conversation-${item.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`대화 열기: ${title}`}
                    accessibilityState={{
                      selected: item.id === state.selectedConversationId,
                      disabled: state.deleting,
                    }}
                    disabled={state.deleting}
                    style={styles.open}
                    onPress={() => {
                      if (session.openConversation(item.id)) {
                        onOpen();
                        onClose();
                      }
                    }}
                  >
                    <Text
                      numberOfLines={2}
                      style={[styles.question, { color: palette.text }]}
                    >
                      {title}
                    </Text>
                    <Text style={{ color: palette.secondary }}>
                      {getAgeTier(item.selectedAge).badge} · {item.turns.length}
                      개 질문
                      {item.id === state.selectedConversationId
                        ? ' · 현재 대화'
                        : ''}
                    </Text>
                    <Text style={{ color: palette.secondary }}>
                      {new Date(item.updatedAt).toLocaleDateString('ko-KR')}
                    </Text>
                  </GlassButton>
                  <GlassButton
                    testID={`delete-conversation-${item.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`대화 삭제: ${title}`}
                    disabled={state.deleting}
                    onPress={() => remove(item.id)}
                    style={styles.button}
                  >
                    <Text style={{ color: palette.accent }}>삭제</Text>
                  </GlassButton>
                </View>
              );
            })}
          </ScrollView>
          {state.loadStatus === 'corrupt' && (
            <GlassButton
              testID="delete-all-conversations"
              accessibilityRole="button"
              disabled={state.deleting}
              onPress={() => remove()}
              style={styles.deleteAll}
            >
              <Text style={{ color: palette.accent }}>
                {state.deleting ? '삭제 중…' : '손상된 기록 초기화'}
              </Text>
            </GlassButton>
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: { fontSize: 24, fontWeight: '700', flexShrink: 1 },
  description: {
    marginHorizontal: 20,
    marginBottom: 16,
    fontSize: 14,
    lineHeight: 22,
  },
  list: { padding: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  open: { flex: 1, minHeight: 72, gap: 6, padding: 14 },
  question: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  button: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    alignSelf: 'flex-end',
  },
  deleteAll: { minHeight: 48, padding: 20, alignItems: 'center' },
});
