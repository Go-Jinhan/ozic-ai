import { GlassButton } from '@/components/GlassButton';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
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
import { MAX_IMAGES, MAX_QUESTION_LENGTH } from './request';
import type { OzicAttachedImage } from './types';

export type AppAttachedImage = OzicAttachedImage;

interface ChatInputBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (images: OzicAttachedImage[], onAccepted?: () => void) => void;
  onStop?: () => void;
  isStreaming: boolean;
  selectedAge: AgeTierId;
  onSelectAge: (age: AgeTierId) => void;
  palette: ThemePalette;
  onFocus?: () => void;
  onBlur?: () => void;
}

let checkedClipboard = false;

// 요청 본문 제한(3MB)에 10장이 모두 들어가도록 장당 base64 상한(약 240KB, 합산 2.4MB)을 둔다.
const MAX_IMAGE_BASE64 = Math.floor(2400000 / MAX_IMAGES);
const IMAGE_TIERS = [
  { side: 1600, compress: 0.76 },
  { side: 1280, compress: 0.6 },
  { side: 1024, compress: 0.5 },
  { side: 800, compress: 0.45 },
];

async function prepareImage(asset: {
  uri: string;
  width: number;
  height: number;
}): Promise<OzicAttachedImage> {
  for (const { side, compress } of IMAGE_TIERS) {
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > side) {
      context.resize(
        asset.width >= asset.height ? { width: side } : { height: side },
      );
    }
    const rendered = await context.renderAsync();
    const photo = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress,
      base64: true,
    });
    if (photo.base64 && photo.base64.length <= MAX_IMAGE_BASE64)
      return { data: photo.base64, mimeType: 'image/jpeg', uri: photo.uri };
  }
  throw new Error('image too large');
}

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
  const [attachedImages, setAttachedImages] = useState<OzicAttachedImage[]>([]);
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
    const remaining = MAX_IMAGES - attachedImages.length;
    if (remaining <= 0) {
      Alert.alert(
        '사진은 최대 ' + MAX_IMAGES + '장까지 첨부할 수 있습니다',
        '첨부한 사진을 삭제한 뒤 다시 선택해 주세요.',
      );
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.8,
      });
      if (result.canceled) return;
      const photos = await Promise.all(
        result.assets.slice(0, remaining).map(prepareImage),
      );
      setAttachedImages((previous) =>
        [...previous, ...photos].slice(0, MAX_IMAGES),
      );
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
          setAttachedImages((previous) =>
            previous.length >= MAX_IMAGES
              ? previous
              : [
                  ...previous,
                  {
                    data: image.data.replace(/^data:image\/jpeg;base64,/i, ''),
                    mimeType: 'image/jpeg',
                    uri: image.data,
                  },
                ],
          );
        }
      }
    } catch (err) {
      console.warn('클립보드 확인 오류:', err);
    }
  };

  const handleSend = () => {
    if (isStreaming) return;
    if (!value.trim() && !attachedImages.length) return;
    onSend(attachedImages, () => setAttachedImages([]));
  };

  const canSend =
    (value.trim().length > 0 || attachedImages.length > 0) && !isStreaming;

  const placeholder = attachedImages.length
    ? '사진과 함께 보낼 질문을 입력하세요'
    : AGE_PLACEHOLDERS[selectedAge];

  return (
    <View style={styles.container}>
      {/* 첨부된 사진 미리보기 바 */}
      {attachedImages.length > 0 && (
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.cardBorder,
            },
          ]}
        >
          <Text style={[styles.previewTitle, { color: palette.text }]}>
            📷 사진 {attachedImages.length}/{MAX_IMAGES}장 첨부됨
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.previewList}
          >
            {attachedImages.map((image, index) => (
              <View key={`${image.uri ?? 'image'}-${index}`}>
                <Image
                  source={{
                    uri:
                      image.uri ||
                      `data:${image.mimeType};base64,${image.data}`,
                  }}
                  style={styles.previewThumb}
                  accessibilityLabel={`첨부 사진 ${index + 1}`}
                />
                <GlassButton
                  accessibilityRole="button"
                  accessibilityLabel={`첨부 사진 ${index + 1} 삭제`}
                  style={styles.removeImageBtn}
                  onPress={() =>
                    setAttachedImages((previous) =>
                      previous.filter((_, position) => position !== index),
                    )
                  }
                  hitSlop={8}
                >
                  <Text style={styles.removeImageText}>✕</Text>
                </GlassButton>
              </View>
            ))}
          </ScrollView>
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
  previewCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 8,
    marginBottom: 8,
    gap: 8,
  },
  previewList: {
    gap: 10,
    paddingTop: 6,
    paddingRight: 8,
  },
  previewThumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#00000010',
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  removeImageBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#000000A0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImageText: {
    color: '#FFFFFF',
    fontSize: 11,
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
