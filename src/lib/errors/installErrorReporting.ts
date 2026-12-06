import Constants from 'expo-constants';
import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';

import { getApiBaseUrl } from '@/lib/config/env';
import { createClientErrorReporter } from './clientErrorReporter';

type GlobalErrorHandler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsLike {
  getGlobalHandler: () => GlobalErrorHandler;
  setGlobalHandler: (handler: GlobalErrorHandler) => void;
}
interface HermesLike {
  hasPromise?: () => boolean;
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, error: unknown) => void;
  }) => void;
}

let installed = false;

/** 루트 엔트리에서 한 번 호출한다. 개발 모드에서는 핸들러를 달지 않아 기존 RedBox/LogBox를 유지한다. */
export function installErrorReporting() {
  if (installed || __DEV__) return;
  installed = true;

  const reporter = createClientErrorReporter({
    getBaseUrl: getApiBaseUrl,
    fetcher: (url, init) => fetch(url, init),
    disabled: __DEV__,
    platform: Platform.OS,
    appVersion: Constants.expoConfig?.version ?? 'unknown',
  });

  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (errorUtils) {
    const previous = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      reporter.report(error, { source: 'global', isFatal: Boolean(isFatal) });
      previous(error, isFatal);
    });
  }

  const onUnhandled = (_id: number, error: unknown) => {
    reporter.report(error, { source: 'unhandledrejection' });
  };

  if (Platform.OS === 'web') {
    window.addEventListener('unhandledrejection', (event) => {
      reporter.report(event.reason, { source: 'unhandledrejection' });
    });
    return;
  }

  const hermes = (globalThis as { HermesInternal?: HermesLike }).HermesInternal;
  if (hermes?.hasPromise?.() && hermes.enablePromiseRejectionTracker) {
    hermes.enablePromiseRejectionTracker({ allRejections: true, onUnhandled });
  } else {
    // React Native가 폴리필한 Promise(`promise` 패키지)용 추적기.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('promise/setimmediate/rejection-tracking').enable({
      allRejections: true,
      onUnhandled,
    });
  }
}
