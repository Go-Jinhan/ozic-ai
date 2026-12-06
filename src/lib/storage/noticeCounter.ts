import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export interface NoticeState {
  views: number;
  dismissed: boolean;
}

const emptyState: NoticeState = { views: 0, dismissed: false };

function fileName(key: string) {
  return `ozic-notice-${key.replace(/[^\w.-]/g, '_')}.json`;
}

/** Device-local notice state. Never synced and never sent to the server. */
export async function readNoticeState(key: string): Promise<NoticeState> {
  try {
    let raw: string | null;
    if (Platform.OS === 'web') {
      raw = localStorage.getItem(fileName(key));
    } else {
      const file = new File(Paths.document, fileName(key));
      raw = file.exists ? await file.text() : null;
    }
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as Partial<NoticeState>;
    return {
      views: Number.isFinite(parsed.views) ? Math.max(0, parsed.views!) : 0,
      dismissed: parsed.dismissed === true,
    };
  } catch {
    return emptyState;
  }
}

export async function writeNoticeState(key: string, state: NoticeState) {
  try {
    const raw = JSON.stringify(state);
    if (Platform.OS === 'web') {
      localStorage.setItem(fileName(key), raw);
      return;
    }
    const file = new File(Paths.document, fileName(key));
    if (!file.exists) file.create();
    await file.write(raw);
  } catch {
    // 저장 실패 시 안내가 다시 보일 수 있을 뿐 채팅에는 영향이 없다.
  }
}
