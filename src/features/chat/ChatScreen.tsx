import { GlassButton } from '@/components/GlassButton';
import { useEffect, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import * as Clipboard from 'expo-clipboard';
import {
  ActivityIndicator,
  Animated,
  Alert,
  Easing,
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

import { colors } from '@/theme/colors';
import { AnswerMarkdown } from '@/features/answer';
import { RingLogo, type RingInteraction } from '@/features/brand/RingLogo';
import { openExternalLink } from '@/lib/links/openExternalLink';
import { ChatHistory } from './ChatHistory';
import { findPreset } from './content/selection';
import { PresetAnswer } from './PresetAnswer';
import { GEMINI_NOTEBOOKS_DATA } from './notebooks';
import { buildSourceLink, safeExternalUrl } from './protocol';
import { turnImages, type ChatTurn } from './session';
import type { OzicAttachedImage } from './types';
import { useChat } from './useChat';
import { ChatInputBar } from './ChatInputBar';
import { UpdateNoticeBanner } from './UpdateNoticeBanner';
import { AiNoticeModal } from './AiNoticeModal';
import { SourceCardsList } from './SourceCardsList';

type Palette = typeof colors.light | typeof colors.dark;

const LOADING_MESSAGES = [
  '자료 조사 중입니다...',
  '관련 설교와 문서를 분석하는 중...',
  '더 좋은 답변을 위해 생각 중입니다...',
  '조금만 기다려주세요...',
  '답변 내용을 정돈하고 있습니다...',
  '이제 곧 답변이 나옵니다...',
];

function WaitingMessage({ palette }: { palette: Palette }) {
  const [index, setIndex] = useState(0);
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let mounted = true;
    const timer = setInterval(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!mounted || !finished) return;
        setIndex((previous) => (previous + 1) % LOADING_MESSAGES.length);
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }, 2500);
    return () => {
      mounted = false;
      clearInterval(timer);
      opacity.stopAnimation();
    };
  }, [opacity]);
  return (
    <Animated.Text
      style={[styles.waitingMessage, { color: palette.secondary, opacity }]}
    >
      {LOADING_MESSAGES[index]}
    </Animated.Text>
  );
}

function SpinningLogo({ spinning }: { spinning: boolean }) {
  const [rotation] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!spinning) return;
    // 한 바퀴를 10초에 천천히 돌린다. 멈출 때는 현재 각도에서 정지한다.
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      rotation.stopAnimation();
      rotation.setValue(0);
    };
  }, [rotation, spinning]);
  return (
    <Animated.Image
      accessible={false}
      source={require('../../../assets/ozic-answer-ring.png')}
      style={[
        styles.answerLogo,
        {
          transform: [
            {
              rotate: rotation.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '360deg'],
              }),
            },
          ],
        },
      ]}
    />
  );
}

function Answer({
  turn,
  palette,
  onRetry,
  onResume,
  onExpandSources,
  onEdit,
  onRegenerate,
  canRegenerate,
  isLast,
}: {
  turn: ChatTurn;
  palette: Palette;
  onRetry: () => void;
  onResume?: () => void;
  onExpandSources: () => void;
  onEdit?: (newQuestion: string) => void;
  onRegenerate?: () => void;
  canRegenerate?: boolean;
  isLast?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const notebooks = turn.notebookIds
    .map((id) => GEMINI_NOTEBOOKS_DATA.find((item) => item.id === id))
    .filter((item) => !!item);
  const notebookBlue = palette === colors.light ? '#2563eb' : '#93c5fd';
  const copyAnswer = async () => {
    if (!turn.answer) return;
    try {
      if (!(await Clipboard.setStringAsync(turn.answer))) throw new Error();
    } catch {
      Alert.alert(
        '복사할 수 없습니다',
        '답변 텍스트를 길게 눌러 복사해 주세요.',
      );
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const actions =
    turn.status !== 'streaming' && turn.answer ? (
      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="답변 복사"
          onPress={copyAnswer}
          style={({ pressed }) => [
            styles.textAction,
            pressed && styles.actionPressed,
          ]}
        >
          <Text style={[styles.actionBtnText, { color: palette.secondary }]}>
            {copied ? '복사됨' : '복사'}
          </Text>
        </Pressable>
        {canRegenerate && isLast && onRegenerate && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="답변 다시 생성"
            onPress={onRegenerate}
            style={({ pressed }) => [
              styles.textAction,
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={[styles.actionBtnText, { color: palette.secondary }]}>
              다시 생성
            </Text>
          </Pressable>
        )}
      </View>
    ) : null;
  return (
    <View style={styles.turn}>
      {/* User Question Bubble */}
      <View style={styles.questionWrapper}>
        {turnImages(turn).length > 0 && (
          <View style={styles.questionImages}>
            {turnImages(turn).map((image, index, all) => (
              <View
                key={`${image.uri ?? 'image'}-${index}`}
                style={[
                  styles.questionImageWrap,
                  all.length > 1 && styles.questionImageWrapMulti,
                  {
                    borderColor: palette.cardBorder,
                    backgroundColor: palette.cardBg,
                  },
                ]}
              >
                <Image
                  source={{
                    uri:
                      image.uri ||
                      `data:${image.mimeType};base64,${image.data}`,
                  }}
                  style={
                    all.length > 1
                      ? styles.questionImageMulti
                      : styles.questionImage
                  }
                  resizeMode={all.length > 1 ? 'cover' : 'contain'}
                  accessibilityLabel={`질문 첨부 사진 ${index + 1}`}
                />
              </View>
            ))}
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
            style={({ pressed }) => [
              styles.textAction,
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={[styles.actionBtnText, { color: palette.secondary }]}>
              수정
            </Text>
          </Pressable>
        )}
      </View>

      {/* Model Answer Bubble */}
      <View style={styles.answer}>
        <View style={styles.answerHeading}>
          <SpinningLogo spinning={turn.status === 'streaming'} />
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
            onCopyCode={Clipboard.setStringAsync}
            content={turn.answer}
            sources={turn.sources}
            palette={palette}
            onSourcePress={(number) =>
              openExternalLink(() => buildSourceLink(turn.sources[number - 1]))
            }
            onLinkPress={(url) => openExternalLink(() => safeExternalUrl(url))}
          />
        ) : turn.status === 'streaming' ? (
          <WaitingMessage palette={palette} />
        ) : (
          <Text selectable style={[styles.body, { color: palette.text }]}>
            아직 받은 답변이 없습니다.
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
            <GlassButton
              accessibilityRole="button"
              onPress={onResume ?? onRetry}
              style={styles.retry}
            >
              <Text style={[styles.linkText, { color: palette.text }]}>
                {onResume ? '답변 이어받기' : '질문을 입력창에 다시 넣기'}
              </Text>
            </GlassButton>
          </View>
        )}

        {turn.answer && turn.status === 'completed' && notebooks.length > 0 ? (
          <View style={[styles.notebooks, { borderColor: palette.cardBorder }]}>
            {notebooks.length > 1 && (
              <Text
                style={[
                  styles.notebookDescription,
                  { color: palette.secondary },
                ]}
              >
                이 주제는 아래 노트북에서 더 깊이 다루고 있습니다. 이어지는 심화
                질문은 Gemini Notebook에서 계속해 보세요.
              </Text>
            )}
            {notebooks.map((notebook) => (
              <Pressable
                key={notebook.id}
                accessibilityRole="link"
                onPress={() =>
                  openExternalLink(() => safeExternalUrl(notebook.url))
                }
                style={({ pressed }) => [
                  styles.notebook,
                  { opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <LinearGradient
                  colors={[
                    'rgba(59,130,246,0.13)',
                    'rgba(183,144,103,0.06)',
                    'transparent',
                  ]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.notebookRow}
                >
                  <View style={styles.notebookIcon}>
                    <SymbolView
                      name={{ ios: 'cpu', android: 'memory', web: 'memory' }}
                      size={21}
                      tintColor={notebookBlue}
                    />
                  </View>
                  <View style={styles.notebookContent}>
                    <Text
                      style={[styles.notebookLabel, { color: notebookBlue }]}
                    >
                      Gemini Notebook
                    </Text>
                    <Text
                      style={[
                        styles.notebookDescription,
                        { color: palette.secondary },
                      ]}
                    >
                      {notebooks.length === 1 && '이 주제는 '}
                      <Text style={{ color: palette.text, fontWeight: '700' }}>
                        {notebook.title}
                      </Text>
                      {notebooks.length === 1
                        ? ' 노트북이 더 깊이 다루고 있습니다. 이어지는 심화 질문은 Gemini Notebook에서 계속해 보세요.'
                        : ' — ' + notebook.desc}
                    </Text>
                    <Text
                      style={[
                        styles.notebookLink,
                        { color: palette.accentDark },
                      ]}
                    >
                      {notebook.title} 노트북에서 이어서 질문하기 ↗
                    </Text>
                  </View>
                </LinearGradient>
              </Pressable>
            ))}
          </View>
        ) : null}

        {turn.sources.length ? (
          <SourceCardsList
            sources={turn.sources}
            palette={palette}
            isStreaming={turn.status === 'streaming'}
            actions={actions}
            onExpand={onExpandSources}
          />
        ) : (
          actions
        )}
      </View>
    </View>
  );
}

export function ChatScreen() {
  // 사용자 설정: 기본 테마를 항상 다크 테마로 고정
  const palette = colors.dark;
  const history = useChat();
  const { turns, activeId, session, age, loadStatus, deleting } = history;
  const ready = loadStatus === 'ready' && !deleting;
  const [historyOpen, setHistoryOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>();
  const [isNoticeOpen, setIsNoticeOpen] = useState(false);
  const [awaitingConsent, setAwaitingConsent] = useState(false);
  const [consented, setConsented] = useState(false);
  const [showLatest, setShowLatest] = useState(false);
  const ring = useRef<RingInteraction>(null);
  const consentPending = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const followBottom = useRef(true);
  const busy = activeId !== null;

  const withConsent = (submit: () => void, local = false) => {
    if (!ready || busy || consentPending.current) return;
    if (consented || local) {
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

  const resetComposer = () => {
    setEditingId(undefined);
    setDraft('');
    followBottom.current = true;
    setShowLatest(false);
  };
  const send = (images: OzicAttachedImage[], accepted?: () => void) => {
    if (!draft.trim() && !images.length) return;
    withConsent(
      () => {
        if (session.send(draft, age, images, editingId)) {
          accepted?.();
          resetComposer();
        }
      },
      !editingId && !images.length && !!findPreset(draft, age),
    );
  };
  const regenerate = (turn: ChatTurn, resume = false) => {
    if (turn.photoOnly && !turnImages(turn).length) {
      Alert.alert(
        '사진을 다시 첨부해 주세요',
        '이 대화에 첨부했던 사진은 기기에 저장되지 않았습니다.',
      );
      return;
    }
    withConsent(() => session.regenerate(turn.id, age, resume));
  };
  const newConversation = () => {
    if (session.newConversation()) resetComposer();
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
      {isEmpty && (
        <View pointerEvents="none" style={styles.landingBackground} />
      )}

      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <GlassButton
            accessibilityLabel="대화 기록"
            onPress={() => setHistoryOpen(true)}
            style={styles.historyMenu}
          >
            <View pointerEvents="none" style={styles.menuLines}>
              <View style={styles.menuLine} />
              <View style={[styles.menuLine, styles.shortLine]} />
            </View>
          </GlassButton>
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="AI 사용시 주의 사항 보기"
              hitSlop={8}
              onPress={() => setIsNoticeOpen(true)}
              style={[
                styles.headerNoticeBtn,
                {
                  backgroundColor: '#492924',
                  borderColor: '#D85850',
                },
              ]}
            >
              <Text style={[styles.headerNoticeText, { color: '#FFE1D7' }]}>
                ⚠️ AI 사용시 주의 사항
              </Text>
            </Pressable>
            {!isEmpty && (
              <GlassButton
                onPress={newConversation}
                disabled={awaitingConsent}
                accessibilityRole="button"
                accessibilityLabel="새 대화 시작"
                accessibilityState={{
                  disabled: awaitingConsent,
                }}
                style={[
                  styles.newChat,
                  {
                    borderColor: palette.border,
                    backgroundColor: palette.cardBg,
                    opacity: awaitingConsent ? 0.45 : 1,
                  },
                ]}
              >
                <Text style={[styles.linkText, { color: palette.text }]}>
                  ＋ 새 대화
                </Text>
              </GlassButton>
            )}
          </View>
        </View>

        <UpdateNoticeBanner palette={palette} />

        {loadStatus !== 'ready' && (
          <GlassButton
            disabled={loadStatus === 'loading'}
            onPress={() => void session.load()}
            style={styles.status}
          >
            <Text style={{ color: palette.text }}>
              {loadStatus === 'loading'
                ? '대화 기록을 여는 중…'
                : '대화 기록을 열지 못했습니다. 다시 시도'}
            </Text>
          </GlassButton>
        )}
        {history.saveError && (
          <GlassButton
            onPress={() => void session.flush()}
            style={styles.status}
          >
            <Text style={{ color: palette.text }}>
              대화를 저장하지 못했습니다. 저장 다시 시도
            </Text>
          </GlassButton>
        )}
        <View style={styles.screen}>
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
              <Pressable
                accessible={false}
                onPressIn={() => ring.current?.pressIn()}
                onPressOut={() => ring.current?.pressOut()}
                style={styles.welcome}
              >
                {/* Web Parity Brand Hero */}
                <View style={styles.heroTextContainer}>
                  <RingLogo ref={ring} size={88} />
                  <Text
                    style={[styles.webTitle, { color: palette.text }]}
                    accessibilityRole="header"
                  >
                    OZic AI
                  </Text>
                  <Text
                    style={[
                      styles.webDescription,
                      { color: palette.secondary },
                    ]}
                  >
                    성경, 신학, 신앙, 교리 무엇이 궁금하신가요?
                  </Text>
                </View>
              </Pressable>
            ) : (
              turns.map((turn, idx) => (
                <Answer
                  key={turn.id}
                  turn={turn}
                  palette={palette}
                  onExpandSources={() => {
                    followBottom.current = false;
                  }}
                  onRetry={() => {
                    setEditingId(undefined);
                    setDraft(turn.question);
                  }}
                  onResume={
                    !busy &&
                    idx === turns.length - 1 &&
                    turn.status === 'interrupted'
                      ? () => regenerate(turn, true)
                      : undefined
                  }
                  onEdit={
                    busy
                      ? undefined
                      : (newQuestion) => {
                          setEditingId(turn.id);
                          setDraft(newQuestion);
                        }
                  }
                  canRegenerate={!busy}
                  isLast={idx === turns.length - 1}
                  onRegenerate={() => {
                    regenerate(turn);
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
              hitSlop={5}
              onPress={() => {
                followBottom.current = true;
                setShowLatest(false);
                scroll.current?.scrollToEnd({ animated: true });
              }}
              style={({ pressed }) => [
                styles.latest,
                pressed && styles.actionPressed,
              ]}
            >
              <SymbolView
                name={{
                  ios: 'arrow.down',
                  android: 'arrow_downward',
                  web: 'arrow_downward',
                }}
                size={17}
                tintColor="#DECAB7"
              />
            </Pressable>
          )}
        </View>

        {/* Bottom Composer Area */}
        <View style={styles.composerWrapper}>
          {history.privateMode && (
            <Text style={{ color: palette.secondary }}>
              임시 대화 · 이 대화는 기록에 저장되지 않습니다
            </Text>
          )}
          {editingId && (
            <Pressable accessibilityRole="button" onPress={resetComposer}>
              <Text style={[styles.meta, { color: palette.secondary }]}>
                이전 질문 수정 중 · 취소
              </Text>
            </Pressable>
          )}
          <ChatInputBar
            key={history.selectedConversationId}
            value={draft}
            onChange={setDraft}
            onSend={send}
            onStop={() => session.stop()}
            isStreaming={busy}
            selectedAge={age}
            onSelectAge={session.setAge}
            palette={palette}
          />

          {/* 답변 안내 */}
          <View style={styles.disclaimerRow}>
            <Text style={[styles.disclaimerText, { color: palette.secondary }]}>
              OZic AI는 정통 장로교 개혁주의 신학 자료를 바탕으로 답변하지만,
              AI의 답변에는 오류가 있을 수 있습니다. 중요한 내용은 목회자와
              상담해 주세요.
            </Text>
          </View>
        </View>

        {/* AI Notice Modal */}
        {historyOpen && (
          <ChatHistory
            visible
            onClose={() => setHistoryOpen(false)}
            onOpen={resetComposer}
            state={history}
            session={session}
            palette={palette}
          />
        )}
        <AiNoticeModal
          visible={isNoticeOpen}
          onClose={() => setIsNoticeOpen(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  status: { padding: 10 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyMenu: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,235,211,.38)',
    backgroundColor: 'rgba(61,43,32,.64)',
  },
  menuLines: { width: 18, gap: 5 },
  menuLine: {
    width: 18,
    height: 2.2,
    borderRadius: 2,
    backgroundColor: '#FFF6EA',
  },
  shortLine: { width: 12 },
  headerNoticeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1.5,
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
    padding: 0,
    paddingBottom: 0,
    maxWidth: '100%',
  },
  welcome: {
    flexGrow: 1,
    width: '100%',
    justifyContent: 'center',
    paddingVertical: 20,
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 24,
  },
  heroTextContainer: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  versionBadgeHero: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  versionTextHero: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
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
  questionImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 6,
    maxWidth: 260,
  },
  questionImageWrapMulti: { maxWidth: 126 },
  questionImage: {
    width: 240,
    height: 180,
  },
  questionImageMulti: {
    width: 126,
    height: 126,
  },
  question: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  turn: { gap: 16 },
  answer: { gap: 10 },
  answerHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  answerLogo: { width: 22, height: 22 },
  waitingMessage: { fontSize: 13.5, lineHeight: 20, fontWeight: '500' },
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
  textAction: {
    minHeight: 40,
    minWidth: 44,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: { opacity: 0.6 },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notebooks: {
    marginTop: 12,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  notebook: {
    borderWidth: 2,
    borderRadius: 16,
    borderColor: 'rgba(96,165,250,0.4)',
    overflow: 'hidden',
  },
  notebookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  notebookContent: { flex: 1, minWidth: 0, gap: 4 },
  notebookIcon: {
    backgroundColor: 'rgba(59,130,246,0.12)',
    padding: 10,
    borderRadius: 12,
  },
  notebookLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  notebookDescription: { fontSize: 13, lineHeight: 20 },
  notebookLink: { fontSize: 13, lineHeight: 20, fontWeight: '700' },
  latest: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.25,
    borderColor: '#8E725D',
    backgroundColor: '#4D3420',
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerWrapper: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 8,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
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
  landingBackground: {
    ...StyleSheet.absoluteFill,
    backgroundImage:
      'radial-gradient(ellipse at 50% 40%, #98795c 0%, #87684b 19%, #694c32 38%, #49321f 57%, #322216 76%, #2b1d13 92%)',
  },
});
