import { useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import type { TextInputInstance } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { getAgeTier, type AgeTierId } from './content/ageTiers';
import { ChatInputMenu } from './ChatInputMenu';
import { MAX_QUESTION_LENGTH } from './request';
import type { OzicAttachedImage } from './types';

export type AppAttachedImage = OzicAttachedImage;

interface ChatInputBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (image?: OzicAttachedImage | null) => void;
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
  const [attachedImage, setAttachedImage] = useState<OzicAttachedImage | null>(
    null,
  );
  const inputRef = useRef<TextInputInstance>(null);
  const tier = getAgeTier(selectedAge);

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.base64) {
          setAttachedImage({
            data: asset.base64,
            mimeType: asset.mimeType ?? 'image/jpeg',
            uri: asset.uri,
          });
        }
      }
    } catch (err) {
      console.warn('이미지 선택 실패:', err);
    }
  };

  const handleCheckClipboardImage = async () => {
    onFocus?.();
    try {
      const hasImage = await Clipboard.hasImageAsync();
      if (hasImage) {
        const image = await Clipboard.getImageAsync({ format: 'jpeg' });
        if (image?.data) {
          setAttachedImage({
            data: image.data,
            mimeType: 'image/jpeg',
            uri: `data:image/jpeg;base64,${image.data}`,
          });
        }
      }
    } catch (err) {
      console.warn('클립보드 확인 오류:', err);
    }
  };

  const handleSend = () => {
    if (isStreaming) return;
    if (!value.trim() && !attachedImage) return;
    const imgToSend = attachedImage;
    setAttachedImage(null);
    onSend(imgToSend);
  };

  const canSend =
    (value.trim().length > 0 || Boolean(attachedImage)) && !isStreaming;

  const defaultPlaceholder =
    AGE_PLACEHOLDERS[selectedAge] ??
    '신앙, 성경, 설교에 대해 무엇이든 물어보세요...';

  return (
    <View style={styles.container}>
      {/* 첨부된 사진 미리보기 바 */}
      {attachedImage && (
        <View style={styles.previewContainer}>
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: palette.cardBg,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <Image
              source={{
                uri:
                  attachedImage.uri ||
                  `data:${attachedImage.mimeType};base64,${attachedImage.data}`,
              }}
              style={styles.previewThumb}
            />
            <View style={styles.previewTextGroup}>
              <Text style={[styles.previewTitle, { color: palette.text }]}>
                📷 사진 첨부됨
              </Text>
              <Text
                style={[styles.previewSubtext, { color: palette.secondary }]}
              >
                텍스트 질문과 함께 전송됩니다
              </Text>
            </View>
            <Pressable
              style={styles.removeImageBtn}
              onPress={() => setAttachedImage(null)}
              hitSlop={8}
            >
              <Text style={styles.removeImageText}>✕</Text>
            </Pressable>
          </View>
        </View>
      )}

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
          placeholder={
            attachedImage
              ? '사진과 함께 전송할 질문을 입력하세요...'
              : defaultPlaceholder
          }
          placeholderTextColor={palette.secondary}
          multiline
          maxLength={MAX_QUESTION_LENGTH}
          onFocus={handleCheckClipboardImage}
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
            onPress={handleSend}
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
        onAttachImage={handlePickImage}
        palette={palette}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  previewContainer: {
    marginBottom: 8,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 6,
    paddingRight: 12,
  },
  previewThumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#00000010',
  },
  previewTextGroup: {
    flex: 1,
    marginLeft: 10,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewSubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  removeImageBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#00000040',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImageText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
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
