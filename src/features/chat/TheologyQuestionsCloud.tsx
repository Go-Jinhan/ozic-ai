import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import type { AgeTierId } from './content/ageTiers';
import { createQuestionSelection, rotateQuestion } from './content/selection';
import { ALL_QUESTION_LABELS } from './content/theologyQuestions';

interface TheologyQuestionsCloudProps {
  age: AgeTierId;
  palette: ThemePalette;
  onSelect: (question: string) => void;
  paused: boolean;
}

export function TheologyQuestionsCloud({
  age,
  palette,
  onSelect,
  paused,
}: TheologyQuestionsCloudProps) {
  const [selection, setSelection] = useState(() =>
    createQuestionSelection(age),
  );
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [reduceMotion, setReduceMotion] = useState(false);
  const touching = useRef(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((val) => {
      if (mounted) setReduceMotion(val);
    });
    const motionListener = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    const appListener = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      touching.current = false;
    });
    return () => {
      mounted = false;
      motionListener.remove();
      appListener.remove();
    };
  }, []);

  // Rotate questions every 4.5s like web
  useEffect(() => {
    if (paused || !active || reduceMotion) return;
    const timer = setInterval(() => {
      if (!touching.current) {
        setSelection((curr) => rotateQuestion(curr, age));
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [active, age, paused, reduceMotion]);

  return (
    <View style={styles.container}>
      {/* Tag Cloud of Questions */}
      <View
        style={styles.cloudWrapper}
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
              onPress={() => onSelect(displayLabel)}
              style={({ pressed }) => [
                styles.chipButton,
                {
                  backgroundColor: palette.cardBg,
                  borderColor: palette.cardBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: palette.text }]}>
                {displayLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Rotate button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="다른 질문 보기"
        onPress={() => setSelection((curr) => rotateQuestion(curr, age))}
        style={styles.rotateBtn}
      >
        <Text style={[styles.rotateText, { color: palette.secondary }]}>
          다른 질문 보기 ↻
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  cloudWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  chipButton: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  rotateBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  rotateText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
});
