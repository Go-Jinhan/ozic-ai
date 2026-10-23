import { useRef, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import type { ThemePalette } from '@/theme/colors';
import { AGE_TIERS, type AgeTierId } from './content/ageTiers';
import { ChatInputMenu } from './ChatInputMenu';

export interface AppAttachedImage {
  data: string; // base64
  mimeType: string;
  uri: string;
}

interface ChatInputBarProps {
  inputText: string;
  onChangeInputText: (text: string) => void;
  isGenerating: boolean;
  isCompact: boolean;
  palette: ThemePalette;
  onSend: (image?: AppAttachedImage | null) => void;
  onStop: () => void;
  selectedAge: AgeTierId;
  onSelectAge: (tier: AgeTierId) => void;
}

export function ChatInputBar({
  inputText,
  onChangeInputText,
  isGenerating,
  isCompact,
  palette,
  onSend,
  onStop,
  selectedAge,
  onSelectAge,
}: ChatInputBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [attachedImage, setAttachedImage] = useState<AppAttachedImage | null>(null);
  const inputRef = useRef<TextInput>(null);

  const handleAttachImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          '권한 필요',
          '사진을 첨부하려면 사진 보관함 접근 권한이 필요합니다.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.base64) {
          const mimeType = asset.mimeType || 'image/jpeg';
          setAttachedImage({
            data: asset.base64,
            mimeType,
            uri: asset.uri,
          });
        }
      }
    } catch (err) {
      Alert.alert('사진 오류', '사진을 불러오는 중 오류가 발생했습니다.');
    }
  };

  // 클립보드 이미지 감지 및 붙여넣기 시도
  const checkClipboardForImage = async () => {
    try {
      const hasImg = await Clipboard.hasImageAsync();
      if (hasImg) {
        const imageObj = await Clipboard.getImageAsync({ format: 'jpeg' });
        if (imageObj && imageObj.data) {
          setAttachedImage({
            data: imageObj.data,
            mimeType: 'image/jpeg',
            uri: `data:image/jpeg;base64,${imageObj.data}`,
          });
          return true;
        }
      }
    } catch {
      // 클립보드 이미지 지원 안 되거나 실패 시 pass
    }
    return false;
  };

  const handleSendPress = () => {
    if ((!inputText.trim() && !attachedImage) || isGenerating) return;
    const img = attachedImage;
    setAttachedImage(null);
    onSend(img);
  };

  const canSend = Boolean(inputText.trim() || attachedImage);
  const currentTier = AGE_TIERS.find((t) => t.id === selectedAge);

  return (
    <View style={styles.container}>
      {/* 첨부된 사진 미리보기 바 */}
      {attachedImage && (
        <View style={styles.previewContainer}>
          <View
            style={[
              styles.previewBadge,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.accentGold,
              },
            ]}
          >
            <Image source={{ uri: attachedImage.uri }} style={styles.previewThumbnail} />
            <View style={styles.previewTextGroup}>
              <Text style={[styles.previewTitle, { color: palette.text }]}>
                📷 사진 첨부됨
              </Text>
              <Text style={[styles.previewSub, { color: palette.textMuted }]}>
                질문과 함께 분석됩니다
              </Text>
            </View>
            <Pressable
              onPress={() => setAttachedImage(null)}
              style={styles.previewRemoveBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.previewRemoveText}>✕</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: palette.surfaceElevated,
            borderColor: palette.borderLight,
          },
        ]}
      >
        {/* ＋ / ✕ 토글 버튼 (메뉴 열기) */}
        <Pressable
          onPress={() => setIsMenuOpen((prev) => !prev)}
          style={({ pressed }) => [
            styles.plusButton,
            {
              backgroundColor: isMenuOpen
                ? palette.cardSelected
                : pressed
                  ? palette.surface
                  : 'transparent',
            },
          ]}
        >
          <Text style={[styles.plusIcon, { color: palette.text }]}>
            {isMenuOpen ? '✕' : '＋'}
          </Text>
        </Pressable>

        {/* Selected Age Tier Badge (if not general) */}
        {selectedAge !== 'general' && currentTier && (
          <Pressable
            onPress={() => onSelectAge('general')}
            style={[
              styles.tierChip,
              {
                backgroundColor: palette.cardSelected,
                borderColor: palette.accentGold,
              },
            ]}
          >
            <Text style={styles.tierChipEmoji}>{currentTier.emoji}</Text>
            {!isCompact && (
              <Text
                style={[
                  styles.tierChipText,
                  { color: palette.accentBurgundy },
                ]}
              >
                {currentTier.label}
              </Text>
            )}
            <Text style={[styles.tierChipRemove, { color: palette.accentBurgundy }]}>
              ✕
            </Text>
          </Pressable>
        )}

        <TextInput
          ref={inputRef}
          value={inputText}
          onChangeText={onChangeInputText}
          onFocus={checkClipboardForImage}
          placeholder={attachedImage ? '사진에 대해 질문을 적어주세요 (선택)' : '신앙과 교회에 대해 물어보세요'}
          placeholderTextColor={palette.textMuted}
          style={[styles.input, { color: palette.text }]}
          multiline
          maxLength={10000}
          returnKeyType="send"
          onSubmitEditing={handleSendPress}
        />

        {/* Action Button: Send or Stop */}
        {isGenerating ? (
          <Pressable
            onPress={onStop}
            style={[
              styles.actionButton,
              { backgroundColor: palette.accentBurgundy },
            ]}
          >
            <View style={styles.stopIcon} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSendPress}
            disabled={!canSend}
            style={[
              styles.actionButton,
              {
                backgroundColor: canSend
                  ? palette.accentGold
                  : palette.surface,
              },
            ]}
          >
            <Text
              style={[
                styles.sendIcon,
                { color: canSend ? '#FFFFFF' : palette.textMuted },
              ]}
            >
              ↑
            </Text>
          </Pressable>
        )}
      </View>

      {/* Input Options / Age Tier Menu Modal */}
      <ChatInputMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        selectedAge={selectedAge}
        onSelectAge={onSelectAge}
        onAttachImage={handleAttachImage}
        palette={palette}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  previewContainer: {
    marginBottom: 8,
    flexDirection: 'row',
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  previewThumbnail: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#000',
  },
  previewTextGroup: {
    justifyContent: 'center',
  },
  previewTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: 10,
  },
  previewRemoveBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  previewRemoveText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 48,
  },
  plusButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plusIcon: {
    fontSize: 18,
    fontWeight: '600',
  },
  tierChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    marginLeft: 4,
  },
  tierChipEmoji: {
    fontSize: 13,
  },
  tierChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tierChipRemove: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 2,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingHorizontal: 8,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    maxHeight: 120,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    fontSize: 18,
    fontWeight: '700',
  },
  stopIcon: {
    width: 12,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
});
