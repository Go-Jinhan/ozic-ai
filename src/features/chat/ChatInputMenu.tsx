import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '@/theme/colors';
import { AGE_TIERS, type AgeTierId } from './content/ageTiers';

interface ChatInputMenuProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAge: AgeTierId;
  onSelectAge: (age: AgeTierId) => void;
  palette: ThemePalette;
}

export function ChatInputMenu({
  isOpen,
  onClose,
  selectedAge,
  onSelectAge,
  palette,
}: ChatInputMenuProps) {
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheetContainer}>
          <Pressable
            style={[
              styles.menuCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.cardBorder,
              },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={[styles.menuHeader, { borderBottomColor: palette.border }]}
            >
              <Text style={[styles.menuTitle, { color: palette.text }]}>
                👤 답변 눈높이 설정
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={[
                  styles.closeBtn,
                  {
                    backgroundColor: palette.chipBg,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Text style={[styles.closeIcon, { color: palette.text }]}>
                  ✕
                </Text>
              </Pressable>
            </View>

            <View style={styles.optionsList}>
              {AGE_TIERS.map((tier) => {
                const isSelected = selectedAge === tier.id;
                return (
                  <Pressable
                    key={tier.id}
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectAge(tier.id);
                      onClose();
                    }}
                    style={[
                      styles.optionItem,
                      {
                        backgroundColor: isSelected
                          ? palette.chipBg
                          : 'transparent',
                        borderColor: isSelected
                          ? palette.accent
                          : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      <Text style={styles.optionEmoji}>{tier.emoji}</Text>
                      <View style={styles.optionTextContainer}>
                        <View style={styles.optionTitleRow}>
                          <Text
                            style={[
                              styles.optionTitle,
                              { color: palette.text },
                              isSelected && { fontWeight: '700' },
                            ]}
                          >
                            {tier.label}
                          </Text>
                          {tier.id === 'general' && (
                            <Text
                              style={[
                                styles.badgeDefault,
                                { color: palette.secondary },
                              ]}
                            >
                              (기본)
                            </Text>
                          )}
                        </View>
                        <Text
                          style={[
                            styles.optionDesc,
                            { color: palette.secondary },
                          ]}
                        >
                          {tier.description}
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
          </Pressable>
        </View>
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
  sheetContainer: {
    width: '100%',
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  menuCard: {
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  optionsList: {
    gap: 6,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionEmoji: {
    fontSize: 22,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  badgeDefault: {
    fontSize: 12,
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  checkMark: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});
