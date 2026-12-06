import { GlassButton } from '@/components/GlassButton';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { readNoticeState, writeNoticeState } from '@/lib/storage/noticeCounter';
import type { ThemePalette } from '@/theme/colors';

/** 새 안내를 낼 때 키를 올리면 모든 기기에서 횟수가 다시 시작된다. */
export const UPDATE_NOTICE_KEY = 'update-multi-image-v1';
export const UPDATE_NOTICE_MAX_VIEWS = 3;
const AUTO_HIDE_MS = 20_000;

const UPDATE_NOTICE_ITEMS = [
  '사진을 한 번에 최대 10장까지 첨부할 수 있어요.',
  '답변을 만드는 동안 로고가 천천히 회전해요.',
];

export function UpdateNoticeBanner({ palette }: { palette: ThemePalette }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    void (async () => {
      const state = await readNoticeState(UPDATE_NOTICE_KEY);
      if (!active || state.dismissed || state.views >= UPDATE_NOTICE_MAX_VIEWS)
        return;
      await writeNoticeState(UPDATE_NOTICE_KEY, {
        ...state,
        views: state.views + 1,
      });
      if (active) {
        setVisible(true);
        hideTimer = setTimeout(() => {
          if (active) setVisible(false);
        }, AUTO_HIDE_MS);
      }
    })();
    return () => {
      active = false;
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    void readNoticeState(UPDATE_NOTICE_KEY).then((state) =>
      writeNoticeState(UPDATE_NOTICE_KEY, { ...state, dismissed: true }),
    );
  };

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { backgroundColor: palette.cardBg, borderColor: palette.accent },
      ]}
    >
      <View style={styles.text}>
        <Text style={[styles.title, { color: palette.text }]}>
          ✨ 업데이트 안내
        </Text>
        {UPDATE_NOTICE_ITEMS.map((item) => (
          <Text key={item} style={[styles.item, { color: palette.secondary }]}>
            • {item}
          </Text>
        ))}
      </View>
      <GlassButton
        accessibilityRole="button"
        accessibilityLabel="업데이트 안내 닫기"
        hitSlop={8}
        onPress={dismiss}
        style={styles.close}
      >
        <Text style={[styles.closeText, { color: palette.text }]}>✕</Text>
      </GlassButton>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderWidth: 1,
    borderRadius: 14,
    gap: 8,
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 13.5, fontWeight: '700', marginBottom: 2 },
  item: { fontSize: 12.5, lineHeight: 18 },
  close: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 12, fontWeight: 'bold' },
});
