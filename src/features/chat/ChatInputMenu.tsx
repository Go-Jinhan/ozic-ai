import { GlassButton } from '@/components/GlassButton';
import { useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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

function MenuControl({
  back = false,
  onPress,
}: {
  back?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={back ? '이전 메뉴로' : '메뉴 닫기'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        pressed && styles.controlPressed,
      ]}
    >
      {back ? (
        <View style={styles.backIcon} />
      ) : (
        <View style={styles.cross}>
          <View style={[styles.stroke, { transform: [{ rotate: '45deg' }] }]} />
          <View
            style={[styles.stroke, { transform: [{ rotate: '-45deg' }] }]}
          />
        </View>
      )}
    </Pressable>
  );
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

  const pickAfterDismiss = useRef(false);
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
      onDismiss={() => {
        if (pickAfterDismiss.current) {
          pickAfterDismiss.current = false;
          onAttachImage();
        }
      }}
      onRequestClose={handleClose}
    >
      <Pressable
        accessible={false}
        style={styles.backdrop}
        onPress={handleClose}
      >
        <Pressable
          accessible={false}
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
                <MenuControl onPress={handleClose} />
              </View>

              <View style={styles.tierList}>
                {/* 1) 사진 첨부 */}
                <GlassButton
                  style={({ pressed }) => [
                    styles.actionCard,
                    { borderColor: palette.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  onPress={() => {
                    pickAfterDismiss.current = Platform.OS === 'ios';
                    handleClose();
                    if (Platform.OS !== 'ios') onAttachImage();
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
                </GlassButton>

                {/* 2) 답변 눈높이 설정 */}
                <GlassButton
                  style={({ pressed }) => [
                    styles.actionCard,
                    { borderColor: palette.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  accessibilityLabel="답변 눈높이 설정, 베타"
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
                  <View style={styles.betaBadge}>
                    <Text style={styles.betaText}>BETA</Text>
                  </View>
                </GlassButton>
              </View>
            </View>
          ) : (
            /* 2단계: 답변 눈높이 세부 선택 */
            <View>
              <View style={styles.header}>
                <MenuControl back onPress={() => setMenuView('main')} />
                <Text style={[styles.headerTitle, { color: palette.text }]}>
                  답변 눈높이 선택
                </Text>
                <MenuControl onPress={handleClose} />
              </View>

              <View style={styles.tierList}>
                {AGE_TIERS.map((tier) => {
                  const isSelected = selectedAge === tier.id;
                  return (
                    <GlassButton
                      key={tier.id}
                      accessibilityLabel={tier.label}
                      accessibilityState={{ selected: isSelected }}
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
                    </GlassButton>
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
  control: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#423024',
    borderWidth: 1,
    borderColor: '#715746',
  },
  controlPressed: { backgroundColor: '#594031' },
  backIcon: {
    width: 12,
    height: 12,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#F7E5D1',
    transform: [{ rotate: '45deg' }],
    marginLeft: 4,
  },
  cross: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stroke: {
    position: 'absolute',
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#F7E5D1',
  },
  betaBadge: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#E7CCAB',
  },
  betaText: {
    color: '#503522',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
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
