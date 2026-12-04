import { Image } from 'react-native';

export function SourceLogo({
  type,
  size = 18,
}: {
  type?: string;
  size?: number;
}) {
  const asset =
    type === 'YOUTUBE'
      ? require('../../../assets/source-logos/youtube.png')
      : type === 'CAFE' || type === 'NAVER_CAFE'
        ? require('../../../assets/source-logos/naver-cafe.jpeg')
        : undefined;
  return asset ? (
    <Image
      accessible={false}
      source={asset}
      style={{ width: size, height: size, borderRadius: 4 }}
    />
  ) : null;
}
