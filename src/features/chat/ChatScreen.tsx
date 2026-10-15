import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';
import { AnswerMarkdown } from '@/features/answer';
import { openExternalLink } from '@/lib/links/openExternalLink';
import { AgeSelector, ChatSuggestions } from './ChatSuggestions';
import { getAgeTier, type AgeTierId } from './content/ageTiers';
import { findPreset } from './content/selection';
import { PresetAnswer } from './PresetAnswer';
import { GEMINI_NOTEBOOKS_DATA } from './notebooks';
import { buildSourceLink, safeExternalUrl } from './protocol';
import { MAX_QUESTION_LENGTH } from './request';
import type { ChatTurn } from './session';
import { useChat } from './useChat';

type Palette = typeof colors.light | typeof colors.dark;

function Answer({
  turn,
  palette,
  onRetry,
}: {
  turn: ChatTurn;
  palette: Palette;
  onRetry: () => void;
}) {
  return (
    <View style={styles.turn}>
      <View
        style={[
          styles.question,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text selectable style={[styles.body, { color: palette.text }]}>
          {turn.question}
        </Text>
      </View>
      <View style={styles.answer}>
        <View style={styles.answerHeading}>
          <Text style={[styles.answerName, { color: palette.secondary }]}>
            오직 AI
          </Text>
          {turn.status === 'streaming' && (
            <ActivityIndicator
              size="small"
              color={palette.accent}
              accessibilityLabel="답변 작성 중"
            />
          )}
        </View>
        {turn.kind === 'preset' ? (
          <PresetAnswer content={turn.answer} palette={palette} />
        ) : turn.answer ? (
          <AnswerMarkdown
            content={turn.answer}
            sources={turn.sources}
            palette={palette}
            onSourcePress={(number) =>
              openExternalLink(() => buildSourceLink(turn.sources[number - 1]))
            }
            onLinkPress={(url) => openExternalLink(() => safeExternalUrl(url))}
          />
        ) : (
          <Text selectable style={[styles.body, { color: palette.text }]}>
            {turn.status === 'streaming'
              ? '자료를 살펴보고 있어요…'
              : '아직 받은 답변이 없습니다.'}
          </Text>
        )}
        {turn.notice && (
          <View style={[styles.notice, { borderColor: palette.border }]}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.meta, { color: palette.secondary }]}
            >
              {turn.notice}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              style={styles.retry}
            >
              <Text style={[styles.linkText, { color: palette.text }]}>
                질문을 입력창에 다시 넣기
              </Text>
            </Pressable>
          </View>
        )}
        {turn.sources.length > 0 && (
          <View style={styles.sources}>
            <Text style={[styles.sectionLabel, { color: palette.secondary }]}>
              참고한 자료
            </Text>
            {turn.sources.map((source, index) => (
              <Pressable
                key={`${source.url}-${index}`}
                accessibilityRole="link"
                accessibilityLabel={`출처 ${index + 1}. ${source.title}`}
                onPress={() => openExternalLink(() => buildSourceLink(source))}
                style={({ pressed }) => [
                  styles.sourceCard,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text style={[styles.sourceNumber, { color: palette.accent }]}>
                  {index + 1}
                </Text>
                <View style={styles.sourceContent}>
                  <Text style={[styles.sourceTitle, { color: palette.text }]}>
                    {source.title || '출처 자료'}
                  </Text>
                  <Text style={[styles.meta, { color: palette.secondary }]}>
                    {[
                      source.source === 'YOUTUBE' ? 'YouTube' : source.source,
                      source.category,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Text
                  accessibilityElementsHidden
                  style={[styles.external, { color: palette.secondary }]}
                >
                  ↗
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {turn.notebookIds
          .map((id) => GEMINI_NOTEBOOKS_DATA.find((item) => item.id === id))
          .filter((item) => !!item)
          .map((notebook) => (
            <Pressable
              key={notebook.id}
              accessibilityRole="link"
              onPress={() =>
                openExternalLink(() => safeExternalUrl(notebook.url))
              }
              style={[styles.notebook, { borderColor: palette.border }]}
            >
              <Text style={[styles.meta, { color: palette.secondary }]}>
                Gemini Notebook에서 더 알아보기
              </Text>
              <Text style={[styles.linkText, { color: palette.text }]}>
                {notebook.title} ↗
              </Text>
            </Pressable>
          ))}
      </View>
    </View>
  );
}

export function ChatScreen() {
  const palette = colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { turns, activeId, session } = useChat();
  const [draft, setDraft] = useState('');
  const [age, setAge] = useState<AgeTierId>('general');
  const [ageMenuOpen, setAgeMenuOpen] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [awaitingConsent, setAwaitingConsent] = useState(false);
  const [consented, setConsented] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const consentPending = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const input = useRef<TextInput>(null);
  const followBottom = useRef(true);
  const busy = activeId !== null;

  const send = (selectedQuestion?: string) => {
    const question = selectedQuestion ?? draft;
    if (!question.trim() || busy || consentPending.current) return;
    const submit = () => {
      if (session.send(question, age)) {
        setDraft('');
        followBottom.current = true;
        setShowLatest(false);
      }
    };
    if (consented || findPreset(question, age)) {
      submit();
      return;
    }
    consentPending.current = true;
    setAwaitingConsent(true);
    Alert.alert(
      '질문 전송 안내',
      '질문과 대화 내용은 답변 생성을 위해 교회 서버와 외부 AI 서비스에 전달됩니다. 서버 설정에 따라 운영 로그로 보관될 수 있습니다. 개인정보는 입력하지 말아 주세요.',
      [
        {
          text: '취소',
          style: 'cancel',
          onPress: () => {
            consentPending.current = false;
            setAwaitingConsent(false);
          },
        },
        {
          text: '동의하고 질문하기',
          onPress: () => {
            consentPending.current = false;
            setAwaitingConsent(false);
            setConsented(true);
            submit();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          consentPending.current = false;
          setAwaitingConsent(false);
        },
      },
    );
  };
  const newConversation = () => {
    if (!turns.length || consentPending.current) return;
    Alert.alert(
      '새 대화를 시작할까요?',
      '현재 대화는 이 앱을 사용하는 동안만 보관되며, 새 대화를 시작하면 지워집니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '새 대화',
          onPress: () => {
            session.clear();
            setDraft('');
            followBottom.current = true;
            setShowLatest(false);
          },
        },
      ],
    );
  };
  const onScroll = ({
    nativeEvent,
  }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const distance =
      nativeEvent.contentSize.height -
      nativeEvent.contentOffset.y -
      nativeEvent.layoutMeasurement.height;
    followBottom.current = distance < 100;
    setShowLatest(distance >= 100);
  };

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: palette.background }]}
    >
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View>
            <Text
              style={[styles.brand, { color: palette.text }]}
              accessibilityRole="header"
            >
              오직 AI
            </Text>
            <Text style={[styles.meta, { color: palette.secondary }]}>
              한마음개혁교회
            </Text>
          </View>
          <Pressable
            onPress={newConversation}
            disabled={!turns.length || awaitingConsent}
            accessibilityRole="button"
            accessibilityLabel="새 대화 시작"
            accessibilityState={{ disabled: !turns.length || awaitingConsent }}
            style={[
              styles.newChat,
              { borderColor: palette.border, opacity: turns.length ? 1 : 0.45 },
            ]}
          >
            <Text style={[styles.linkText, { color: palette.text }]}>
              ＋ 새 대화
            </Text>
          </Pressable>
        </View>
        <ScrollView
          ref={scroll}
          style={styles.screen}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={onScroll}
          scrollEventThrottle={100}
          onContentSizeChange={() => {
            if (turns.length > 0 && followBottom.current)
              scroll.current?.scrollToEnd({ animated: false });
          }}
        >
          {turns.length === 0 ? (
            <View style={styles.welcome}>
              <Text style={[styles.eyebrow, { color: palette.secondary }]}>
                말씀과 신학을 함께 생각하는 시간
              </Text>
              <Text
                style={[styles.title, { color: palette.text }]}
                accessibilityRole="header"
              >
                무엇이{'\n'}궁금하신가요?
              </Text>
              <Text style={[styles.description, { color: palette.secondary }]}>
                성경과 신앙에 대한 질문을{'\n'}아래 입력창에 적어 주세요.
              </Text>
              <ChatSuggestions
                key={age}
                age={age}
                palette={palette}
                onSelect={send}
                paused={ageMenuOpen || inputFocused || awaitingConsent}
              />
            </View>
          ) : (
            turns.map((turn) => (
              <Answer
                key={turn.id}
                turn={turn}
                palette={palette}
                onRetry={() => {
                  setDraft(turn.question);
                  input.current?.focus();
                }}
              />
            ))
          )}
        </ScrollView>
        {showLatest && turns.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="최신 답변으로 이동"
            onPress={() => {
              followBottom.current = true;
              setShowLatest(false);
              scroll.current?.scrollToEnd({ animated: true });
            }}
            style={[
              styles.latest,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.linkText, { color: palette.text }]}>
              ↓ 최신 답변
            </Text>
          </Pressable>
        )}
        <View style={[styles.composerArea, { borderTopColor: palette.border }]}>
          <AgeSelector
            age={age}
            palette={palette}
            disabled={busy || awaitingConsent}
            onChange={setAge}
            onOpenChange={setAgeMenuOpen}
          />
          <View
            style={[
              styles.composer,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <TextInput
              ref={input}
              testID="question-input"
              accessibilityLabel="질문 입력"
              value={draft}
              onChangeText={setDraft}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder={
                age === 'general'
                  ? '궁금한 내용을 입력해 주세요'
                  : `${getAgeTier(age).badge} 눈높이로 질문해 보세요`
              }
              placeholderTextColor={palette.secondary}
              multiline
              maxLength={MAX_QUESTION_LENGTH}
              textAlignVertical="top"
              style={[styles.input, { color: palette.text }]}
            />
            <Pressable
              testID={busy ? 'stop-answer' : 'send-question'}
              accessibilityRole="button"
              accessibilityLabel={busy ? '답변 생성 중지' : '질문 전송'}
              accessibilityState={{ disabled: !busy && !draft.trim() }}
              disabled={!busy && !draft.trim()}
              onPress={busy ? () => session.stop() : () => send()}
              style={({ pressed }) => [
                styles.send,
                {
                  backgroundColor: palette.text,
                  opacity: pressed || (!busy && !draft.trim()) ? 0.4 : 1,
                },
              ]}
            >
              <Text style={[styles.sendText, { color: palette.background }]}>
                {busy ? '중지' : '전송'}
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.footer, { color: palette.secondary }]}>
            {draft.length >= 8000
              ? `${draft.length.toLocaleString()} / 10,000자 · `
              : ''}
            AI 답변은 참고용입니다. 중요한 내용은 출처와 확인해 주세요.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  brand: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -1,
    marginBottom: 3,
  },
  newChat: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 16,
    justifyContent: 'center',
  },
  messages: {
    flexGrow: 1,
    padding: 22,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 32,
  },
  welcome: { flex: 1, justifyContent: 'center', paddingVertical: 12, gap: 20 },
  eyebrow: { fontSize: 13, letterSpacing: 0.3 },
  title: {
    fontSize: 36,
    fontWeight: '700',
    lineHeight: 48,
    letterSpacing: -1.5,
  },
  description: { fontSize: 17, lineHeight: 28 },
  turn: { gap: 24 },
  question: {
    alignSelf: 'flex-end',
    maxWidth: '95%',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  answer: { gap: 14 },
  answerHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  answerName: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 28 },
  notice: { borderLeftWidth: 3, paddingLeft: 12, gap: 8 },
  meta: { fontSize: 12, lineHeight: 19 },
  retry: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 13, lineHeight: 20, fontWeight: '600' },
  sources: { gap: 8, marginTop: 8 },
  sectionLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    minHeight: 56,
  },
  sourceNumber: { fontSize: 16, fontWeight: '700' },
  sourceContent: { flex: 1, gap: 5 },
  sourceTitle: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  external: { fontSize: 22 },
  notebook: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  latest: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 24,
    marginBottom: 8,
  },
  composerArea: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 22,
    padding: 8,
    gap: 8,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    minHeight: 48,
    maxHeight: 144,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  send: {
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: 12,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendText: { fontSize: 14, fontWeight: '700' },
  footer: { fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 8 },
});
