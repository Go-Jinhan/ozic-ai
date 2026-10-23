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
import type { ThemePalette } from '@/theme/colors';
import { AGE_TIERS, type AgeTierId } from './content/ageTiers';
import { ChatInputMenu } from './ChatInputMenu';
import type { OzicAttachedImage } from './types';

interface ChatInputBarProps {
  inputText: string;
  onChangeText: (text: string) => void;
  onSend: (image?: OzicAttachedImage | null) => void;
  onStop: () => void;
  isGenerating: boolean;
  placeholder?: string;
  selectedAge?: AgeTierId;
  onSelectAge?: (tierId: AgeTierId) => void;
  palette: ThemePalette;
}

export function ChatInputBar({
  inputText,
  onChangeText,
  onSend,
  onStop,
  isGenerating,
  placeholder = '질문을 입력하세요... (Enter로 전송)',
  selectedAge = 'general',
  onSelectAge,
  palette,
}: ChatInputBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [attachedImage, setAttachedImage] = useState<OzicAttachedImage | null>(null);
  const inputRef = useRef<TextInput>(null);

  const selectedTier = AGE_TIERS.find((t) => t.id === selectedAge);

  // 갤러리 이미지 선택 처리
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

  // 클립보드 이미지 확인 및 붙여넣기 시도
  const handleCheckClipboardImage = async () => {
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
    if (isGenerating) return;
    if (!inputText.trim() && !attachedImage) return;
    const imgToSend = attachedImage;
    setAttachedImage(null);
    onSend(imgToSend);
  };

  const canSend = Boolean(inputText.trim() || attachedImage);

  return (
    <View style={styles.outerContainer}>
      {/* 첨부된 사진 미리보기 바 */}
      {attachedImage && (
        <View style={styles.previewContainer}>
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: palette.cardBackground,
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
              <Text style={[styles.previewSubtext, { color: palette.subtext }]}>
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
          styles.container,
          {
            backgroundColor: palette.cardBackground,
            borderColor: palette.cardBorder,
          },
        ]}
      >
        {/* 좌측 ＋ 버튼 (메뉴 열기) */}
        <Pressable
          onPress={() => setIsMenuOpen(true)}
          style={({ pressed }) => [
            styles.iconButton,
            pressed && { opacity: 0.6 },
          ]}
          accessibilityLabel="메뉴 열기"
        >
          <Text style={[styles.plusIcon, { color: palette.text }]}>＋</Text>
        </Pressable>

        {/* 선택된 연령대 칩 */}
        {selectedTier && selectedAge !== 'general' && onSelectAge && (
          <Pressable
            onPress={() => onSelectAge('general')}
            style={[
              styles.ageChip,
              {
                backgroundColor: palette.accentBackground,
                borderColor: palette.primary,
              },
            ]}
            accessibilityLabel={`현재 ${selectedTier.label}. 기본 모드로 해제`}
          >
            <Text style={styles.ageChipEmoji}>{selectedTier.emoji}</Text>
            <Text style={[styles.ageChipText, { color: palette.primary }]}>
              {selectedTier.badge}
            </Text>
            <Text style={[styles.ageChipClose, { color: palette.primary }]}>✕</Text>
          </Pressable>
        )}

        {/* 텍스트 입력 필드 */}
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: palette.text }]}
          placeholder={
            attachedImage
              ? '사진과 함께 전송할 질문을 입력하세요...'
              : placeholder
          }
          placeholderTextColor={palette.subtext}
          value={inputText}
          onChangeText={onChangeText}
          onFocus={handleCheckClipboardImage}
          multiline
          maxLength={1000}
          returnKeyType={Platform.OS === 'ios' ? 'default' : 'send'}
          onSubmitEditing={() => {
            if (Platform.OS !== 'web') {
              handleSend();
            }
          }}
        />

        {/* 중단 또는 전송 버튼 */}
        {isGenerating ? (
          <Pressable
            onPress={onStop}
            style={({ pressed }) => [
              styles.sendButton,
              { backgroundColor: palette.primary },
              pressed && { opacity: 0.8 },
            ]}
            accessibilityLabel="생성 중단"
          >
            <Text style={styles.stopIcon}>■</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSend}
            disabled={!canSend}
            style={({ pressed }) => [
              styles.sendButton,
              {
                backgroundColor: canSend ? palette.primary : palette.disabled,
              },
              pressed && canSend && { opacity: 0.8 },
            ]}
            accessibilityLabel="질문 전송"
          >
            <Text style={styles.sendIcon}>↑</Text>
          </Pressable>
        )}

        {/* 계층형 팝업 메뉴 */}
        {onSelectAge && (
          <ChatInputMenu
            isOpen={isMenuOpen}
            onClose={() => setIsMenuOpen(false)}
            selectedAge={selectedAge}
            onSelectAge={onSelectAge}
            onAttachImage={handlePickImage}
            palette={palette}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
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
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusIcon: {
    fontSize: 20,
    fontWeight: '300',
  },
  ageChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
  },
  ageChipEmoji: {
    fontSize: 13,
  },
  ageChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ageChipClose: {
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    maxHeight: 100,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  sendButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  stopIcon: {
    color: '#FFFFFF',
    fontSize: 12,
  },
});
