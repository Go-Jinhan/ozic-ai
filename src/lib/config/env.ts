/** Only public configuration belongs here. Expo embeds EXPO_PUBLIC_* in the app. */
export function getApiBaseUrl(): string {
  // Static property access is required for Expo's environment substitution.
  const value = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!value) {
    throw new Error('EXPO_PUBLIC_API_URL을 설정해 주세요.');
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('EXPO_PUBLIC_API_URL에는 절대 URL이 필요합니다.');
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'API 주소는 인증 정보·쿼리·fragment 없는 HTTP(S) URL이어야 합니다.',
    );
  }
  if (!__DEV__ && url.protocol !== 'https:') {
    throw new Error('배포 앱의 API 주소는 HTTPS여야 합니다.');
  }

  return url.toString().replace(/\/+$/, '');
}
