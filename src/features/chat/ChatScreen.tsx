import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { colors } from '@/theme/colors';
import { AnswerMarkdown } from '@/features/answer';
import { RingLogo } from '@/features/brand/RingLogo';
import { openExternalLink } from '@/lib/links/openExternalLink';
import { type AgeTierId } from './content/ageTiers';
import { findPreset } from './content/selection';
import { PresetAnswer } from './PresetAnswer';
import { GEMINI_NOTEBOOKS_DATA } from './notebooks';
import { buildSourceLink, safeExternalUrl } from './protocol';
import type { ChatTurn } from './session';
import { useChat } from './useChat';
import { ChatInputBar, type AppAttachedImage } from './ChatInputBar';
import { AiNoticeModal } from './AiNoticeModal';
import { TheologyQuestionsCloud } from './TheologyQuestionsCloud';
import { SourceCardsList } from './SourceCardsList';

type Palette = typeof colors.light | typeof colors.dark;

function Answer({
  turn,
  palette,
  onRetry,
  onEdit,
  onRegenerate,
  canRegenerate,
  isLast,
}: {
  turn: ChatTurn;
  palette: Palette;
  onRetry: () => void;
  onEdit?: (newQuestion: string) => void;
  onRegenerate?: () => void;
  canRegenerate?: boolean;
  isLast?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copyAnswer = () => {
    if (!turn.answer) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.turn}>
      {/* User Question Bubble */}
      <View style={styles.questionWrapper}>
        {turn.image && (
          <View
            style={[
              styles.questionImageWrap,
              {
                borderColor: palette.cardBorder,
                backgroundColor: palette.cardBg,
              },
            ]}
          >
            <Image
              source={{
                uri:
                  turn.image.uri ||
                  `data:${turn.image.mimeType};base64,${turn.image.data}`,
              }}
              style={styles.questionImage}
              resizeMode="contain"
              accessibilityLabel="질문 첨부 사진"
            />
          </View>
        )}
        {Boolean(turn.question?.trim()) && (
          <View
            style={[
              styles.question,
              {
                backgroundColor: palette.cardBg,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <Text selectable style={[styles.body, { color: palette.text }]}>
              {turn.question}
            </Text>
          </View>
        )}
        {onEdit && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="질문 수정 후 다시 보내기"
            onPress={() => onEdit(turn.question)}
            style={styles.editBtn}
          >
            <Text style={[styles.actionBtnText, { color: palette.secondary }]}>
              ✎ 수정
            </Text>
          </Pressable>
        )}
      </View>

      {/* Model Answer Bubble */}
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

        {/* Notice for interrupted or cancelled */}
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

        {/* Source Cards List */}
        {turn.sources.length > 0 && (
          <SourceCardsList sources={turn.sources} palette={palette} />
        )}

        {/* Gemini Notebook Link */}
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

        {/* Action Row: Copy & Regenerate */}
        {turn.status !== 'streaming' && turn.answer ? (
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="답변 복사"
              onPress={copyAnswer}
              style={[
                styles.actionChip,
                {
                  backgroundColor: palette.chipBg,
                  borderColor: palette.cardBorder,
                },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: palette.text }]}>
                {copied ? '✓ 복사됨' : '📋 복사'}
              </Text>
            </Pressable>
            {canRegenerate && isLast && onRegenerate && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="답변 다시 생성"
                onPress={onRegenerate}
                style={[
                  styles.actionChip,
                  {
                    backgroundColor: palette.chipBg,
                    borderColor: palette.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.actionBtnText, { color: palette.text }]}>
                  ↻ 다시 생성
                </Text>
              </Pressable>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ChatScreen() {
  // 사용자 설정: 기본 테마를 항상 다크 테마로 고정
  const palette = colors.dark;
  const { turns, activeId, session } = useChat();
  const [draft, setDraft] = useState('');
  const [age, setAge] = useState<AgeTierId>('general');
  const [isNoticeOpen, setIsNoticeOpen] = useState(false);
  const [awaitingConsent, setAwaitingConsent] = useState(false);
  const [consented, setConsented] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const consentPending = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const followBottom = useRef(true);
  const busy = activeId !== null;

  const send = (
    selectedQuestion?: string,
    attachedImage?: AppAttachedImage | null,
  ) => {
    const question = selectedQuestion ?? draft;
    if ((!question.trim() && !attachedImage) || busy || consentPending.current)
      return;
    const submit = () => {
      if (session.send(question, age, attachedImage)) {
        setDraft('');
        followBottom.current = true;
        setShowLatest(false);
      }
    };
    if (consented || (!attachedImage && findPreset(question, age))) {
      submit();
      return;
    }

    if (Platform.OS === 'web') {
      const ok = window.confirm(
        '질문 전송 안내\n\n질문과 대화 내용은 답변 생성을 위해 교회 서버와 외부 AI 서비스에 전달됩니다. 서버 설정에 따라 운영 로그로 보관될 수 있습니다. 개인정보는 입력하지 말아 주세요.',
      );
      if (ok) {
        setConsented(true);
        submit();
      }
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
    if (Platform.OS === 'web') {
      const ok = window.confirm(
        '새 대화를 시작할까요?\n\n현재 대화는 이 앱을 사용하는 동안만 보관되며, 새 대화를 시작하면 지워집니다.',
      );
      if (ok) {
        session.clear();
        setDraft('');
        followBottom.current = true;
        setShowLatest(false);
      }
      return;
    }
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

  const isEmpty = turns.length === 0;

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: palette.background }]}
    >
      {/* 웹 모바일 랜딩과 동일한 상단 앰비언트 골드 및 배경 은은한 그라데이션 오라 레이어 */}
      {isEmpty && (
        <View pointerEvents="none" style={styles.bgGlowContainer}>
          <LinearGradient
            colors={[
              'rgba(217, 142, 85, 0.22)',
              'rgba(234, 208, 185, 0.08)',
              'transparent',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.topGlow}
          />
          <View style={styles.midGlow} />
          <View style={styles.bottomGlow} />
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.headerLeft}>
            <Text
              style={[styles.brand, { color: palette.accent }]}
              accessibilityRole="header"
            >
              OZic AI
            </Text>
            <Text style={[styles.meta, { color: palette.secondary }]}>
              정통 장로교 개혁주의
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="AI 사용 시 주의사항 보기"
              onPress={() => setIsNoticeOpen(true)}
              style={[
                styles.headerNoticeBtn,
                {
                  backgroundColor: palette.cardBg,
                  borderColor: palette.burgundy,
                },
              ]}
            >
              <Text
                style={[styles.headerNoticeText, { color: palette.burgundy }]}
              >
                ⚠️ 주의사항
              </Text>
            </Pressable>
            <Pressable
              onPress={newConversation}
              disabled={!turns.length || awaitingConsent}
              accessibilityRole="button"
              accessibilityLabel="새 대화 시작"
              accessibilityState={{
                disabled: !turns.length || awaitingConsent,
              }}
              style={[
                styles.newChat,
                {
                  borderColor: palette.border,
                  backgroundColor: palette.cardBg,
                  opacity: turns.length ? 1 : 0.45,
                },
              ]}
            >
              <Text style={[styles.linkText, { color: palette.text }]}>
                ＋ 새 대화
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Scrollable Chat / Welcome Area */}
        <ScrollView
          ref={scroll}
          style={styles.screen}
          contentContainerStyle={[
            styles.messages,
            isEmpty && styles.welcomeContainer,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScroll={onScroll}
          scrollEventThrottle={100}
          onContentSizeChange={() => {
            if (turns.length > 0 && followBottom.current)
              scroll.current?.scrollToEnd({ animated: false });
          }}
        >
          {isEmpty ? (
            <View style={styles.welcome}>
              {/* Web Parity Brand Hero */}
              <View style={styles.heroTextContainer}>
                <RingLogo palette={palette} size={105} />
                <Text
                  style={[styles.webTitle, { color: palette.text }]}
                  accessibilityRole="header"
                >
                  OZic AI
                </Text>
                <Text
                  style={[styles.webDescription, { color: palette.secondary }]}
                >
                  정통 장로교 개혁주의 입장에서 답변해 드립니다.
                </Text>
              </View>

              {/* Questions Cloud */}
              <TheologyQuestionsCloud
                key={age}
                age={age}
                palette={palette}
                onSelect={send}
                paused={awaitingConsent}
              />
            </View>
          ) : (
            turns.map((turn, idx) => (
              <Answer
                key={turn.id}
                turn={turn}
                palette={palette}
                onRetry={() => {
                  setDraft(turn.question);
                }}
                onEdit={(newQuestion) => {
                  setDraft(newQuestion);
                }}
                canRegenerate={!busy}
                isLast={idx === turns.length - 1}
                onRegenerate={() => {
                  session.regenerate(turn.id, age);
                }}
              />
            ))
          )}
        </ScrollView>

        {/* Scroll to Latest Button */}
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
              {
                backgroundColor: palette.surface,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <Text style={[styles.linkText, { color: palette.text }]}>
              ↓ 최신 답변
            </Text>
          </Pressable>
        )}

        {/* Bottom Composer Area */}
        <View style={styles.composerWrapper}>
          {/* Top Notice Button on Empty Landing */}
          {isEmpty && (
            <View style={styles.topNoticeRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="AI 사용 시 주의사항 보기"
                onPress={() => setIsNoticeOpen(true)}
                style={[
                  styles.noticeButtonHero,
                  {
                    backgroundColor: palette.cardBg,
                    borderColor: palette.burgundy,
                  },
                ]}
              >
                <Text
                  style={[styles.noticeHeroText, { color: palette.burgundy }]}
                >
                  ⚠️ AI 사용 시 주의사항
                </Text>
              </Pressable>
            </View>
          )}

          {/* ChatInputBar */}
          <ChatInputBar
            value={draft}
            onChange={setDraft}
            onSend={(img) => send(undefined, img)}
            onStop={() => session.stop()}
            isStreaming={busy}
            selectedAge={age}
            onSelectAge={setAge}
            palette={palette}
          />

          {/* Bottom Disclaimers & Notice Button */}
          <View style={styles.disclaimerRow}>
            <Text style={[styles.disclaimerText, { color: palette.secondary }]}>
              OZic AI는 정통 개혁주의 신학 자료를 근거로 답변하지만 실수할 수
              있습니다. 중요한 내용은 목회자와 상담해 주시기 바랍니다.
            </Text>
            {!isEmpty && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="AI 사용 시 주의사항"
                onPress={() => setIsNoticeOpen(true)}
                style={[
                  styles.smallNoticeBtn,
                  {
                    backgroundColor: palette.cardBg,
                    borderColor: palette.burgundy,
                  },
                ]}
              >
                <Text
                  style={[styles.smallNoticeText, { color: palette.burgundy }]}
                >
                  ⚠️ 주의사항
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* AI Notice Modal */}
        <AiNoticeModal
          visible={isNoticeOpen}
          onClose={() => setIsNoticeOpen(false)}
          palette={palette}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  headerNoticeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  headerNoticeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newChat: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderRadius: 14,
    justifyContent: 'center',
  },
  messages: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 24,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 24,
  },
  welcomeContainer: {
    justifyContent: 'center',
    paddingVertical: 20,
  },
  welcome: {
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 8,
  },
  heroTextContainer: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroBrandText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  heroSubBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  webTitle: {
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginTop: 4,
  },
  webDescription: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: 320,
    marginTop: 2,
  },
  questionWrapper: {
    alignSelf: 'flex-end',
    maxWidth: '92%',
    alignItems: 'flex-end',
    gap: 6,
  },
  questionImageWrap: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    maxWidth: 260,
  },
  questionImage: {
    width: 240,
    height: 180,
  },
  question: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  editBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  turn: { gap: 16 },
  answer: { gap: 10 },
  answerHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  answerName: { fontSize: 13.5, fontWeight: '700' },
  body: { fontSize: 15.5, lineHeight: 24 },
  notice: { borderLeftWidth: 3, paddingLeft: 12, gap: 8 },
  meta: { fontSize: 12, lineHeight: 18 },
  retry: { minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  actionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notebook: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  latest: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 20,
    marginBottom: 8,
  },
  composerWrapper: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 8,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  topNoticeRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  noticeButtonHero: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  noticeHeroText: {
    fontSize: 12,
    fontWeight: '700',
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
  },
  disclaimerText: {
    fontSize: 10.5,
    lineHeight: 14,
    flex: 1,
  },
  smallNoticeBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  smallNoticeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  bgGlowContainer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  topGlow: {
    position: 'absolute',
    top: -70,
    left: '50%',
    marginLeft: -260,
    width: 520,
    height: 400,
    borderRadius: 260,
  },
  midGlow: {
    position: 'absolute',
    top: '28%',
    left: -120,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(234, 208, 185, 0.06)',
  },
  bottomGlow: {
    position: 'absolute',
    bottom: 60,
    right: -120,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(158, 111, 72, 0.08)',
  },
});
