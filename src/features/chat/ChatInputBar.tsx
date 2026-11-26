import { GlassButton } from '@/components/GlassButton';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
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
  onSend: (image?: OzicAttachedImage | null, onAccepted?: () => void) => void;
  onStop?: () => void;
  isStreaming: boolean;
  selectedAge: AgeTierId;
  onSelectAge: (age: AgeTierId) => void;
  palette: ThemePalette;
  onFocus?: () => void;
  onBlur?: () => void;
}

let checkedClipboard = false;

const AGE_PLACEHOLDERS: Record<AgeTierId, string> = {
  general: '신앙·성경·신학에 대해 물어보세요',
  child: '궁금한 것을 물어보세요',
  youth: '신앙과 고민을 물어보세요',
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

  const [labelAge, setLabelAge] = useState<AgeTierId | null>(null);
  const labelTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(labelTimer.current), []);
  const selectAge = (age: AgeTierId) => {
    clearTimeout(labelTimer.current);
    onSelectAge(age);
    setLabelAge(age);
    if (age !== 'general')
      labelTimer.current = setTimeout(() => setLabelAge(null), 1800);
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const context = ImageManipulator.manipulate(asset.uri);
      if (Math.max(asset.width, asset.height) > 1600) {
        context.resize(
          asset.width >= asset.height ? { width: 1600 } : { height: 1600 },
        );
      }
      const rendered = await context.renderAsync();
      const photo = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.76,
        base64: true,
      });
      if (!photo.base64 || photo.base64.length > 2900000) throw new Error();
      setAttachedImage({
        data: photo.base64,
        mimeType: 'image/jpeg',
        uri: photo.uri,
      });
    } catch {
      Alert.alert(
        '사진을 첨부할 수 없습니다',
        '사진을 다시 선택하거나 더 작은 사진을 사용해 주세요.',
      );
    }
  };

  const handleCheckClipboardImage = async () => {
    onFocus?.();
    if (checkedClipboard) return;
    checkedClipboard = true;
    try {
      const key = 'ozic-clipboard-checked-v1';
      if (Platform.OS === 'web') {
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
      } else {
        const marker = new File(Paths.document, key);
        if (marker.exists) return;
        marker.create();
      }
      const hasImage = await Clipboard.hasImageAsync();
      if (hasImage) {
        const image = await Clipboard.getImageAsync({ format: 'jpeg' });
        if (image?.data) {
          setAttachedImage({
            data: image.data.replace(/^data:image\/jpeg;base64,/i, ''),
            mimeType: 'image/jpeg',
            uri: image.data,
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
    onSend(attachedImage, () => setAttachedImage(null));
  };

  const canSend =
    (value.trim().length > 0 || Boolean(attachedImage)) && !isStreaming;

  const placeholder = attachedImage
    ? '사진과 함께 보낼 질문을 입력하세요'
    : AGE_PLACEHOLDERS[selectedAge];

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
            <GlassButton
              style={styles.removeImageBtn}
              onPress={() => setAttachedImage(null)}
              hitSlop={8}
            >
              <Text style={styles.removeImageText}>✕</Text>
            </GlassButton>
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
        <GlassButton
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
        </GlassButton>

        {/* Selected Age Chip (removable on click) */}
        {selectedAge !== 'general' && (
          <GlassButton
            accessibilityRole="button"
            accessibilityLabel={`현재 ${tier.label} 모드, 클릭 시 기본 모드로 변경`}
            onPress={() => selectAge('general')}
            style={[
              styles.selectedChip,
              labelAge !== selectedAge && styles.compactChip,
              {
                backgroundColor: palette.chipBg,
                borderColor: palette.cardBorder,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: palette.text }]}>
              {tier.emoji}
              {labelAge === selectedAge ? ' ' + tier.badge : ''}
            </Text>
          </GlassButton>
        )}

        {/* Text Input */}
        <View style={styles.inputField}>
          {!value && (
            <Text
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.inputTypography, styles.placeholderMeasure]}
            >
              {placeholder}
            </Text>
          )}
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChange}
            accessibilityLabel="질문 입력"
            placeholder={placeholder}
            placeholderTextColor={palette.accent}
            multiline
            maxLength={MAX_QUESTION_LENGTH}
            onFocus={handleCheckClipboardImage}
            onBlur={onBlur}
            style={[
              styles.inputTypography,
              !value && StyleSheet.absoluteFill,
              { color: palette.text },
            ]}
          />
        </View>

        {/* Right Action: Send or Stop */}
        {isStreaming ? (
          <GlassButton
            accessibilityRole="button"
            accessibilityLabel="답변 생성 중지"
            onPress={onStop}
            style={[styles.actionBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={styles.stopIcon}>■</Text>
          </GlassButton>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="질문 전송"
            disabled={!canSend}
            onPress={handleSend}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: canSend
                  ? pressed
                    ? '#BA8850'
                    : '#E4B67F'
                  : palette.chipBg,
                opacity: canSend ? 1 : 0.45,
              },
            ]}
          >
            <Text
              style={[
                styles.sendIcon,
                { color: canSend ? '#2C1B10' : palette.secondary },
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
        onSelectAge={selectAge}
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
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  plusIcon: {
    fontSize: 30,
    fontWeight: '600',
    lineHeight: 36,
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
  compactChip: {
    minWidth: 34,
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  inputField: { flex: 1, minWidth: 0 },
  placeholderMeasure: { opacity: 0 },
  inputTypography: {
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
