// Ported verbatim data from hmchurch frontend 8314e769 (2026-10-15).
export interface GeminiNotebookItem {
  id: string;
  title: string;
  category: string;
  desc: string;
  url: string;
  badge: string;
  lastUpdated: string;
  docCount: number;
}

export const GOOGLE_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1RjKqmpG1DXkaUoR4MbI3a7WKQZutajG3';

export const GEMINI_NOTEBOOKS_DATA: GeminiNotebookItem[] = [
  {
    id: 'old-testament',
    title: '성경강해(구약)',
    category: '구약 성경 39권',
    desc: '신원균 목사님의 구약 성경 강해 자막 및 카페 정리 자료 기반 학습 데이터',
    url: 'https://notebooklm.google.com/notebook/53db2bb1-7bf7-4c9c-b17b-9c14f95f5f05',
    badge: '구약 전편 학습',
    lastUpdated: '2026.10.12',
    docCount: 43,
  },
  {
    id: 'new-testament',
    title: '성경강해(신약)',
    category: '신약 성경 27권',
    desc: '신원균 목사님의 신약 성경 강해 자막 및 카페 정리 자료 기반 학습 데이터',
    url: 'https://notebooklm.google.com/notebook/1906c021-2f0e-4eee-bdee-d424e36d19ea',
    badge: '신약 전편 학습',
    lastUpdated: '2026.10.12',
    docCount: 35,
  },
  {
    id: 'institutes',
    title: '기독교 강요',
    category: '존 칼빈 명저',
    desc: '기독교 강요 강의 자막 및 핵심 요약 문서 기반 개혁주의 핵심 가치 데이터',
    url: 'https://notebooklm.google.com/notebook/1d4880d3-20dc-49c8-9da7-5eff5b35c59a',
    badge: '존 칼빈 명저',
    lastUpdated: '2026.10.12',
    docCount: 28,
  },
  {
    id: 'catechism',
    title: '교리문답 및 신조',
    category: '웨스트민스터 & 하이델베르크',
    desc: '장로교 표준 신조, 웨스트민스터 신앙고백서, 하이델베르크 교리문답 자막',
    url: 'https://notebooklm.google.com/notebook/d04e63ef-8a23-49de-a655-a112c207b284',
    badge: '정통 교리 문답',
    lastUpdated: '2026.10.12',
    docCount: 31,
  },
  {
    id: 'reformed-etc',
    title: '개혁주의(기타)',
    category: '교회사 & 신앙 상담',
    desc: '초대·중세 교회사, 청교도 신앙 역사, 시편 찬송 및 목회 상담 자료',
    url: 'https://notebooklm.google.com/notebook/6f585385-87d9-4112-a74b-46f85d33dc16',
    badge: '개혁 신학 자료',
    lastUpdated: '2026.10.12',
    docCount: 24,
  },
  {
    id: 'systematic-theology',
    title: '조직신학',
    category: '기독교 7대 교리',
    desc: '성경론, 신론, 인간론, 기독론, 구원론, 교회론, 종말론 핵심 강의 및 칼럼',
    url: 'https://notebooklm.google.com/notebook/ebf5a88f-fba5-4482-816b-a0ff56c9282d',
    badge: '조직신학 교리',
    lastUpdated: '2026.10.12',
    docCount: 39,
  },
];
