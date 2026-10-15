// Ported from hmchurch/frontend/src/data/churchLinks.ts @ 8314e769. Preserve source wording.
export const CHURCH_ADDRESS = '경기 성남시 분당구 야탑로 243, 부건프라자 501호';
export const CHURCH_LOT_ADDRESS = '성남시 분당구 야탑3동 174-6';
export const PASTOR_PHONE = {
  label: '010 - 5130 - 6803',
  href: 'tel:+821051306803',
} as const;

export const CAFE_GUIDE_LINKS = {
  onlineRegistration: {
    label: '한마음교회 온라인 등록 안내',
    value: '네이버 카페 등록 안내글',
    href: 'https://cafe.naver.com/f-e/cafes/20136214/articles/47423?menuid=53&referrerAllArticles=false',
  },
} as const;

export const CHURCH_LINKS = {
  naverCafe: {
    label: '네이버 카페',
    shortLabel: '카페',
    value: 'cafe.naver.com/hmchurch',
    href: 'https://cafe.naver.com/hmchurch',
  },
  youtube: {
    label: '공식 유튜브',
    shortLabel: '유튜브',
    value: '@hanmaumch',
    href: 'https://www.youtube.com/@hanmaumch',
  },
  naverBand: {
    label: '네이버 밴드',
    shortLabel: '밴드',
    value: 'band.us/band/69305006',
    href: 'https://www.band.us/band/69305006/post',
  },
  facebook: {
    label: '페이스북',
    shortLabel: '페이스북',
    value: 'facebook.com/HanmaumCH',
    href: 'https://www.facebook.com/HanmaumCH',
  },
  instagram: {
    label: '인스타그램',
    shortLabel: '인스타',
    value: '@hanmaeumch_reformed',
    href: 'https://www.instagram.com/hanmaeumch_reformed',
  },
} as const;

export const SOCIAL_LINKS = [
  CHURCH_LINKS.naverBand,
  CHURCH_LINKS.facebook,
  CHURCH_LINKS.instagram,
] as const;

export const PRIMARY_ONLINE_LINKS = [
  CHURCH_LINKS.naverCafe,
  CHURCH_LINKS.youtube,
  ...SOCIAL_LINKS,
] as const;
