import { useState, useEffect } from 'react';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { AGE_TIERS, type AgeTierId } from './content/ageTiers';

interface ChatInputMenuProps {
  visible: boolean;
  onClose: () => void;
  selectedAge: AgeTierId;
  onSelectAge: (tier: AgeTierId) => void;
  onAttachImage?: () => void;
  palette: ThemePalette;
}

export function ChatInputMenu({
  visible,
  onClose,
  selectedAge,
  onSelectAge,
  onAttachImage,
  palette,
}: ChatInputMenuProps) {
  // 1단계: 메인 메뉴 (사진 첨부 / 답변 눈높이 설정)
  // 2단계: 연령대 선택 서브메뉴
  const [menuView, setMenuView] = useState<'main' | 'age'>('main');

  useEffect(() => {
    if (!visible) {
      setMenuView('main');
    }
  }, [visible]);

  const handleTierPress = (tierId: AgeTierId) => {
    onSelectAge(tierId);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: palette.surfaceElevated,
              borderColor: palette.borderLight,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {menuView === 'main' ? (
            /* 1단계: 사진 첨부 / 답변 눈높이 설정 선택 */
            <>
              <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  메뉴 선택
                </Text>
              </View>

              <View style={styles.tierList}>
                {/* 사진 첨부 버튼 */}
                <Pressable
                  style={({ pressed }) => [
                    styles.tierItem,
                    {
                      backgroundColor: pressed
                        ? palette.surface
                        : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    onClose();
                    onAttachImage?.();
                  }}
                >
                  <View style={styles.tierInfo}>
                    <Text style={styles.tierEmoji}>📷</Text>
                    <View style={styles.tierTextGroup}>
                      <Text style={[styles.tierLabel, { color: palette.text }]}>
                        사진 첨부
                      </Text>
                      <Text
                        style={[
                          styles.tierSubLabel,
                          { color: palette.textMuted },
                        ]}
                      >
                        앨범에서 사진 선택하여 질문과 함께 전송
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.arrowIcon, { color: palette.textMuted }]}>
                    ›
                  </Text>
                </Pressable>

                {/* 답변 눈높이 설정 진입 버튼 */}
                <Pressable
                  style={({ pressed }) => [
                    styles.tierItem,
                    {
                      backgroundColor: pressed
                        ? palette.surface
                        : 'transparent',
                    },
                  ]}
                  onPress={() => setMenuView('age')}
                >
                  <View style={styles.tierInfo}>
                    <Text style={styles.tierEmoji}>👤</Text>
                    <View style={styles.tierTextGroup}>
                      <Text style={[styles.tierLabel, { color: palette.text }]}>
                        답변 눈높이 설정
                      </Text>
                      <Text
                        style={[
                          styles.tierSubLabel,
                          { color: palette.textMuted },
                        ]}
                      >
                        현재: {AGE_TIERS.find((t) => t.id === selectedAge)?.label ?? '일반'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.arrowIcon, { color: palette.textMuted }]}>
                    ›
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            /* 2단계: 답변 눈높이 세부 티어 선택 */
            <>
              <View style={styles.headerWithBack}>
                <Pressable
                  style={styles.backButton}
                  onPress={() => setMenuView('main')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={[styles.backButtonText, { color: palette.accentGold }]}>
                    ‹ 이전
                  </Text>
                </Pressable>
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  답변 눈높이 설정
                </Text>
                <View style={{ width: 40 }} />
              </View>

              <View style={styles.tierList}>
                {AGE_TIERS.map((tier) => {
                  const isSelected = tier.id === selectedAge;
                  return (
                    <Pressable
                      key={tier.id}
                      style={({ pressed }) => [
                        styles.tierItem,
                        isSelected && {
                          backgroundColor: palette.cardSelected,
                          borderColor: palette.accentGold,
                          borderWidth: 1,
                        },
                        pressed && !isSelected && {
                          backgroundColor: palette.surface,
                        },
                      ]}
                      onPress={() => handleTierPress(tier.id)}
                    >
                      <View style={styles.tierInfo}>
                        <Text style={styles.tierEmoji}>{tier.emoji}</Text>
                        <View style={styles.tierTextGroup}>
                          <Text
                            style={[
                              styles.tierLabel,
                              { color: palette.text },
                              isSelected && {
                                color: palette.accentBurgundy,
                                fontWeight: '700',
                              },
                            ]}
                          >
                            {tier.label}
                          </Text>
                          <Text
                            style={[
                              styles.tierSubLabel,
                              { color: palette.textMuted },
                            ]}
                          >
                            {tier.subLabel}
                          </Text>
                        </View>
                      </View>
                      {isSelected && (
                        <Text
                          style={[
                            styles.checkMark,
                            { color: palette.accentBurgundy },
                          ]}
                        >
                          ✓
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    marginBottom: 12,
    alignItems: 'center',
  },
  headerWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  tierList: {
    gap: 8,
  },
  tierItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  tierInfo: {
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
    marginBottom: 2,
  },
  tierSubLabel: {
    fontSize: 11,
  },
  arrowIcon: {
    fontSize: 18,
    fontWeight: '600',
    paddingLeft: 8,
  },
  checkMark: {
    fontSize: 16,
    fontWeight: '700',
  },
});
