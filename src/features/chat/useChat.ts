import { fetch } from 'expo/fetch';
import { randomUUID } from 'expo-crypto';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { getApiBaseUrl } from '@/lib/config/env';
import { createLocalHistoryStorage } from '@/lib/storage/localHistory';
import { ChatHistoryStore } from './recovery/store';
import { streamChat } from './stream';

let sharedStore: ChatHistoryStore | undefined;

function getStore() {
  if (!sharedStore) {
    sharedStore = new ChatHistoryStore(
      (options) => {
        let baseUrl: string;
        try {
          baseUrl = getApiBaseUrl();
        } catch {
          throw new Error(
            '서버 연결 설정이 아직 준비되지 않았습니다. 연결 설정 후 다시 질문해 주세요.',
          );
        }
        return streamChat(baseUrl, fetch, options);
      },
      createLocalHistoryStorage(),
      randomUUID,
    );
  }
  return sharedStore;
}

export function useChat() {
  const session = getStore();
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  useEffect(() => {
    void session.load();
    let suspendedId: string | null = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        suspendedId = session.getSnapshot().activeId ?? suspendedId;
        session.suspend();
        return;
      }
      const last = session.getSnapshot().turns.at(-1);
      if (last && last.id === suspendedId && last.status === 'interrupted') {
        session.regenerate(last.id, last.age, true);
      }
      suspendedId = null;
    });
    return () => {
      subscription.remove();
      session.suspend();
    };
  }, [session]);
  return { ...snapshot, session };
}
