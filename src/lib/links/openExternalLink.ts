import { Alert, Linking } from 'react-native';

/** Callers supply a validated URL; resolve lazily so failures stay in the UI. */
export function openExternalLink(makeUrl: () => string) {
  try {
    void Linking.openURL(makeUrl()).catch(() =>
      Alert.alert(
        '링크를 열지 못했어요',
        '연결 상태를 확인하고 다시 눌러 주세요.',
      ),
    );
  } catch {
    Alert.alert('링크를 열지 못했어요', '주소를 확인할 수 없습니다.');
  }
}
