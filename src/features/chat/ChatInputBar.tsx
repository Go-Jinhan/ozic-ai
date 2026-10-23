import { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { ChatInputMenu } from './ChatInputMenu';
import { getAgeTier, type AgeTierId } from './content/ageTiers';
import { MAX_QUESTION_LENGTH } from './request';

interface ChatInputBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  selectedAge: AgeTierId;
  onSelectAge: (age: AgeTierId) => void;
  palette: ThemePalette;
  onFocus?: () => void;
  onBlur?: () => void;
}

const AGE_PLACEHOLDERS: Record<string, string> = {
  child: '어린이 눈높이로 쉬운 질문을 입력하세요...',
  youth: '청소년 눈높이로 질문을 입력하세요...',
  seeker: '기독교 신앙에 대해 궁금한 점을 편하게 물어보세요...',
  deep: '신학적, 교리적으로 깊이 있는 질문을 입력하세요...',
};

export function ChatInputBar({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  selectedAge,
  onSelectAge,
  palette,
  onFocus,
  onBlur,
}: ChatInputBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const tier = getAgeTier(selectedAge);

  const canSend = value.trim().length > 0 && !isStreaming;

  const placeholder =
    AGE_PLACEHOLDERS[selectedAge] ??
    '신앙, 성경, 설교에 대해 무엇이든 물어보세요...';

  return (
    <View style={styles.container}>
      {/* Glassmorphism Border/Card */}
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
          },
        ]}
      >
        {/* Left (+) Button for Age / Options */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="도구 및 옵션 메뉴 열기"
          disabled={isStreaming}
          onPress={() => setIsMenuOpen(true)}
          style={({ pressed }) => [
            styles.plusBtn,
            {
              backgroundColor: pressed ? palette.chipBg : 'transparent',
              opacity: isStreaming ? 0.4 : 1,
            },
          ]}
        >
          <Text style={[styles.plusIcon, { color: palette.text }]}>＋</Text>
        </Pressable>

        {/* Selected Age Chip (removable on click) */}
        {selectedAge !== 'general' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`현재 ${tier.label} 모드, 클릭 시 기본 모드로 변경`}
            onPress={() => onSelectAge('general')}
            style={[
              styles.selectedChip,
              {
                backgroundColor: palette.chipBg,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: palette.text }]}>
              {tier.emoji} {tier.badge}
            </Text>
            <Text style={[styles.chipRemove, { color: palette.secondary }]}>
              ✕
            </Text>
          </Pressable>
        )}

        {/* Text Input */}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={palette.secondary}
          multiline
          maxLength={MAX_QUESTION_LENGTH}
          onFocus={onFocus}
          onBlur={onBlur}
          style={[styles.textInput, { color: palette.text }]}
        />

        {/* Right Action: Send or Stop */}
        {isStreaming ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="답변 생성 중지"
            onPress={onStop}
            style={[styles.actionBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={styles.stopIcon}>■</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="질문 전송"
            disabled={!canSend}
            onPress={onSend}
            style={[
              styles.actionBtn,
              {
                backgroundColor: canSend ? palette.accent : palette.chipBg,
                opacity: canSend ? 1 : 0.45,
              },
            ]}
          >
            <Text
              style={[
                styles.sendIcon,
                { color: canSend ? '#FCFAF7' : palette.secondary },
              ]}
            >
              ↑
            </Text>
          </Pressable>
        )}
      </View>

      {/* Option Menu Modal */}
      <ChatInputMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        selectedAge={selectedAge}
        onSelectAge={onSelectAge}
        palette={palette}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minHeight: 52,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  plusIcon: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 22,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  chipRemove: {
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    minHeight: 38,
    paddingTop: Platform.OS === 'ios' ? 8 : 6,
    paddingBottom: Platform.OS === 'ios' ? 8 : 6,
    paddingHorizontal: 6,
    lineHeight: 20,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  sendIcon: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  stopIcon: {
    fontSize: 13,
    color: '#FCFAF7',
  },
});
