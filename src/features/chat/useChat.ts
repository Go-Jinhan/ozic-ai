import { fetch } from 'expo/fetch';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { getApiBaseUrl } from '@/lib/config/env';
import { ChatSession } from './session';
import { streamChat } from './stream';

export function useChat() {
  const [session] = useState(
    () =>
      new ChatSession((options) => {
        let baseUrl: string;
        try {
          baseUrl = getApiBaseUrl();
        } catch {
          throw new Error(
            '서버 연결 설정이 아직 준비되지 않았습니다. 연결 설정 후 다시 질문해 주세요.',
          );
        }
        return streamChat(baseUrl, fetch, options);
      }),
  );
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') session.stop('interrupted');
    });
    return () => {
      subscription.remove();
      session.stop('interrupted');
    };
  }, [session]);
  return { ...snapshot, session };
}
