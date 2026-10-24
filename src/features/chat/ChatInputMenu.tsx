import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { AGE_TIERS, type AgeTierId } from './content/ageTiers';

interface ChatInputMenuProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAge: AgeTierId;
  onSelectAge: (tierId: AgeTierId) => void;
  onAttachImage: () => void;
  palette: ThemePalette;
}

export function ChatInputMenu({
  isOpen,
  onClose,
  selectedAge,
  onSelectAge,
  onAttachImage,
  palette,
}: ChatInputMenuProps) {
  // 1단계: 'main' (사진 첨부 / 답변 눈높이 설정)
  // 2단계: 'age' (어린이 / 청소년 / 일반)
  const [menuView, setMenuView] = useState<'main' | 'age'>('main');

  const handleClose = () => {
    setMenuView('main');
    onClose();
  };

  const currentTier = AGE_TIERS.find((t) => t.id === selectedAge);

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.cardBorder,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* 드래그 핸들 바 */}
          <View
            style={[styles.handleBar, { backgroundColor: palette.secondary }]}
          />

          {menuView === 'main' ? (
            /* 1단계: 메인 메뉴 (사진 첨부 / 답변 눈높이 설정) */
            <View>
              <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  메뉴 선택
                </Text>
                <Pressable onPress={handleClose} hitSlop={8}>
                  <Text
                    style={[styles.closeText, { color: palette.secondary }]}
                  >
                    ✕
                  </Text>
                </Pressable>
              </View>

              <View style={styles.tierList}>
                {/* 1) 사진 첨부 */}
                <Pressable
                  style={({ pressed }) => [
                    styles.actionCard,
                    { borderColor: palette.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => {
                    handleClose();
                    onAttachImage();
                  }}
                >
                  <View style={styles.actionLeft}>
                    <Text style={styles.actionEmoji}>📷</Text>
                    <View>
                      <Text style={[styles.tierLabel, { color: palette.text }]}>
                        사진 첨부
                      </Text>
                      <Text
                        style={[
                          styles.tierSubLabel,
                          { color: palette.secondary },
                        ]}
                      >
                        갤러리에서 사진 선택 (글자 인식 및 질문 연계)
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.chevron, { color: palette.secondary }]}>
                    ›
                  </Text>
                </Pressable>

                {/* 2) 답변 눈높이 설정 */}
                <Pressable
                  style={({ pressed }) => [
                    styles.actionCard,
                    { borderColor: palette.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => setMenuView('age')}
                >
                  <View style={styles.actionLeft}>
                    <Text style={styles.actionEmoji}>
                      {currentTier?.emoji ?? '👤'}
                    </Text>
                    <View>
                      <Text style={[styles.tierLabel, { color: palette.text }]}>
                        답변 눈높이 설정
                      </Text>
                      <Text
                        style={[
                          styles.tierSubLabel,
                          { color: palette.secondary },
                        ]}
                      >
                        현재: {currentTier?.label ?? '일반'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.chevron, { color: palette.secondary }]}>
                    ›
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            /* 2단계: 답변 눈높이 세부 선택 */
            <View>
              <View style={styles.header}>
                <Pressable
                  onPress={() => setMenuView('main')}
                  hitSlop={8}
                  style={styles.backButton}
                >
                  <Text style={[styles.backText, { color: palette.accent }]}>
                    ‹ 이전으로
                  </Text>
                </Pressable>
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  답변 눈높이 선택
                </Text>
                <Pressable onPress={handleClose} hitSlop={8}>
                  <Text
                    style={[styles.closeText, { color: palette.secondary }]}
                  >
                    ✕
                  </Text>
                </Pressable>
              </View>

              <View style={styles.tierList}>
                {AGE_TIERS.map((tier) => {
                  const isSelected = selectedAge === tier.id;
                  return (
                    <Pressable
                      key={tier.id}
                      style={({ pressed }) => [
                        styles.tierCard,
                        {
                          borderColor: isSelected
                            ? palette.accent
                            : palette.cardBorder,
                          backgroundColor: isSelected
                            ? palette.chipBg
                            : 'transparent',
                        },
                        pressed && { opacity: 0.7 },
                      ]}
                      onPress={() => {
                        onSelectAge(tier.id);
                        handleClose();
                      }}
                    >
                      <View style={styles.tierLeft}>
                        <Text style={styles.tierEmoji}>{tier.emoji}</Text>
                        <View style={styles.tierTextGroup}>
                          <Text
                            style={[
                              styles.tierLabel,
                              {
                                color: isSelected
                                  ? palette.accent
                                  : palette.text,
                              },
                            ]}
                          >
                            {tier.label}
                          </Text>
                          <Text
                            style={[
                              styles.tierSubLabel,
                              { color: palette.secondary },
                            ]}
                          >
                            {tier.subLabel}
                          </Text>
                        </View>
                      </View>
                      {isSelected && (
                        <Text
                          style={[styles.checkMark, { color: palette.accent }]}
                        >
                          ✓
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
    opacity: 0.3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  closeText: {
    fontSize: 18,
    fontWeight: 'bold',
    paddingHorizontal: 4,
  },
  tierList: {
    gap: 10,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  actionEmoji: {
    fontSize: 22,
  },
  chevron: {
    fontSize: 22,
    fontWeight: '300',
    paddingLeft: 8,
  },
  tierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  tierLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  tierEmoji: {
    fontSize: 22,
  },
  tierTextGroup: {
    flex: 1,
  },
  tierLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  tierSubLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  checkMark: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
