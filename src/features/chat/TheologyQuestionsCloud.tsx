import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { AgeTierId } from './content/ageTiers';
import { createQuestionSelection, rotateQuestion } from './content/selection';
import { ALL_QUESTION_LABELS } from './content/theologyQuestions';

const questionEntrance = FadeInDown.duration(280).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});

interface TheologyQuestionsCloudProps {
  age: AgeTierId;
  onSelect: (question: string) => void;
  paused: boolean;
}

export function TheologyQuestionsCloud({
  age,
  onSelect,
  paused,
}: TheologyQuestionsCloudProps) {
  const [selection, setSelection] = useState(() =>
    createQuestionSelection(age),
  );
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [touching, setTouching] = useState(false);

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
      setTouching(false);
    });
    return () => {
      mounted = false;
      motionListener.remove();
      appListener.remove();
    };
  }, []);

  useEffect(() => {
    if (paused || !active || reduceMotion || touching) return;
    const timer = setInterval(() => {
      setSelection((current) => rotateQuestion(current, age));
    }, 2200);
    return () => clearInterval(timer);
  }, [active, age, paused, reduceMotion, touching]);

  return (
    <View style={styles.container}>
      {/* Tag Cloud of Questions */}
      <View
        style={styles.cloudWrapper}
        onTouchStart={() => {
          setTouching(true);
        }}
        onTouchEnd={(event) => {
          setTouching(event.nativeEvent.touches.length > 0);
        }}
        onTouchCancel={() => {
          setTouching(false);
        }}
      >
        {selection.questions.map((question) => {
          const displayLabel = ALL_QUESTION_LABELS.get(question) ?? question;
          return (
            <Animated.View
              key={question}
              entering={reduceMotion ? undefined : questionEntrance}
              style={styles.slot}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={displayLabel}
                onPress={() => onSelect(question)}
                style={({ pressed }) => [
                  styles.chipButton,
                  pressed && styles.pressedChip,
                ]}
              >
                <Text numberOfLines={2} style={styles.chipText}>
                  {displayLabel}
                </Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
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
    width: '100%',
    maxWidth: 580,
  },
  slot: { width: '48%' },
  chipButton: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: '#E3CDB3',
  },
  pressedChip: { backgroundColor: '#CDB18F' },
  chipText: {
    color: '#38281D',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
