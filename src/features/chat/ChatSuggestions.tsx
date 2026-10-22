import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { colors } from '@/theme/colors';
import { AGE_TIERS, getAgeTier, type AgeTierId } from './content/ageTiers';
import { CHURCH_INFO_CHIPS } from './content/presetAnswers';
import { createQuestionSelection, rotateQuestion } from './content/selection';
import { ALL_QUESTION_LABELS } from './content/theologyQuestions';

type Palette = typeof colors.light | typeof colors.dark;

export function AgeSelector({
  age,
  onChange,
  palette,
  disabled,
  onOpenChange,
}: {
  age: AgeTierId;
  onChange: (age: AgeTierId) => void;
  palette: Palette;
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const tier = getAgeTier(age);
  const close = () => {
    setOpen(false);
    onOpenChange(false);
  };
  return (
    <>
      <Pressable
        testID="age-selector"
        accessibilityRole="button"
        accessibilityLabel={`답변 눈높이 선택, 현재 ${tier.label}`}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => {
          setOpen(true);
          onOpenChange(true);
        }}
        style={[
          styles.ageButton,
          { borderColor: palette.border, opacity: disabled ? 0.5 : 1 },
        ]}
      >
        <Text style={[styles.label, { color: palette.text }]}>
          {tier.emoji} {tier.badge} ▾
        </Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaView
          style={[styles.modal, { backgroundColor: palette.background }]}
        >
          <View style={styles.modalHeading}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: palette.text }]}
            >
              답변 눈높이
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={close}
              style={styles.close}
            >
              <Text style={[styles.label, { color: palette.text }]}>닫기</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.options}>
            {AGE_TIERS.map((option) => (
              <Pressable
                key={option.id}
                testID={`age-${option.id}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: age === option.id }}
                onPress={() => {
                  onChange(option.id);
                  close();
                }}
                style={[
                  styles.option,
                  {
                    backgroundColor: palette.surface,
                    borderColor:
                      age === option.id ? palette.accent : palette.border,
                    borderWidth: age === option.id ? 2 : 1,
                  },
                ]}
              >
                <Text style={[styles.optionTitle, { color: palette.text }]}>
                  {option.emoji} {option.label}
                  {age === option.id ? ' ✓' : ''}
                </Text>
                <Text style={[styles.label, { color: palette.secondary }]}>
                  {option.subLabel}
                </Text>
                <Text
                  style={[styles.description, { color: palette.secondary }]}
                >
                  {option.description}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

export function ChatSuggestions({
  age,
  palette,
  onSelect,
  paused,
}: {
  age: AgeTierId;
  palette: Palette;
  onSelect: (question: string) => void;
  paused: boolean;
}) {
  // Parent keys this component by age, so a mode change replaces the whole deck.
  const [selection, setSelection] = useState(() =>
    createQuestionSelection(age),
  );
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [reduceMotion, setReduceMotion] = useState(true);
  const [screenReader, setScreenReader] = useState(true);
  const [manualPause, setManualPause] = useState(false);
  const touching = useRef(false);
  const focused = useRef(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted) setReduceMotion(value);
      })
      .catch(() => {});
    void AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => {
        if (mounted) setScreenReader(value);
      })
      .catch(() => {});
    const motion = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    const reader = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setScreenReader,
    );
    const app = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      touching.current = false;
      focused.current = false;
    });
    return () => {
      mounted = false;
      motion.remove();
      reader.remove();
      app.remove();
    };
  }, []);

  useEffect(() => {
    if (paused || !active || reduceMotion || screenReader || manualPause)
      return;
    const timer = setInterval(() => {
      if (!touching.current && !focused.current)
        setSelection((current) => rotateQuestion(current, age));
    }, 4500);
    return () => clearInterval(timer);
  }, [active, age, paused, reduceMotion, screenReader, manualPause]);

  return (
    <View style={styles.sections}>
      <View style={styles.sections}>
        <Text
          accessibilityRole="header"
          style={[styles.sectionTitle, { color: palette.secondary }]}
        >
          신앙에 관한 질문
        </Text>
        <View
          style={styles.chips}
          onTouchStart={() => {
            touching.current = true;
          }}
          onTouchEnd={() => {
            touching.current = false;
          }}
          onTouchCancel={() => {
            touching.current = false;
          }}
        >
          {selection.questions.map((question) => {
            const displayLabel = ALL_QUESTION_LABELS.get(question) ?? question;
            return (
              <Pressable
                key={question}
                accessibilityRole="button"
                accessibilityLabel={displayLabel}
                onFocus={() => {
                  focused.current = true;
                }}
                onBlur={() => {
                  focused.current = false;
                }}
                onPress={() => onSelect(displayLabel)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.label, { color: palette.text }]}>
                  {displayLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.chips}>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              setSelection((current) => rotateQuestion(current, age))
            }
            style={styles.close}
          >
            <Text style={[styles.label, { color: palette.secondary }]}>
              다른 질문 보기 ↻
            </Text>
          </Pressable>
          {!reduceMotion && !screenReader && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setManualPause((value) => !value)}
              style={styles.close}
            >
              <Text style={[styles.label, { color: palette.secondary }]}>
                {manualPause ? '자동 전환 켜기' : '자동 전환 멈추기'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.sections}>
        <Text
          accessibilityRole="header"
          style={[styles.sectionTitle, { color: palette.secondary }]}
        >
          교회 안내
        </Text>
        <View style={styles.chips}>
          {CHURCH_INFO_CHIPS.map((question) => (
            <Pressable
              key={question}
              accessibilityRole="button"
              onPress={() => onSelect(question)}
              style={[styles.chip, { borderColor: palette.border }]}
            >
              <Text style={[styles.label, { color: palette.text }]}>
                {question}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ageButton: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  label: { fontSize: 13, lineHeight: 21 },
  modal: { flex: 1 },
  modalHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  title: { fontSize: 24, fontWeight: '700' },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  options: { padding: 22, gap: 12 },
  option: { borderRadius: 16, padding: 16, gap: 6 },
  optionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 26 },
  description: { fontSize: 14, lineHeight: 22 },
  sections: { gap: 14 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    maxWidth: '100%',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
