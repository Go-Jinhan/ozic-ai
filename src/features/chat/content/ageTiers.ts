export type AgeTierId = 'general' | 'child' | 'youth';

export interface AgeTier {
  id: AgeTierId;
  label: string;
  subLabel: string;
  badge: string;
  emoji: string;
  description: string;
  promptInstruction: string;
}

export const AGE_TIERS: AgeTier[] = [
  {
    id: 'general',
    label: '일반 (기본)',
    subLabel: '20대 이상 · 성인',
    badge: '일반 모드',
    emoji: '📖',
    description: '기존 OZic의 깊이 있고 풍부한 정통 개혁주의 신학 해설',
    promptInstruction: '',
  },
  {
    id: 'child',
    label: '어린이',
    subLabel: '10세 미만',
    badge: '어린이',
    emoji: '🐣',
    description:
      '신원균 목사님 강해 바탕의 명쾌한 핵심 설명과 따뜻한 눈높이 나눔',
    promptInstruction: `[답변 대상: 10세 미만 어린이 (1대1 다정한 해요체)]

[필수 신학 원칙 — 신원균 목사님 설교·소요리문답 기준]:
1. 질문 중심 답변: 질문이 묻는 구체적인 궁금증과 뉘앙스에 집중하여 답하고, 질문과 무관한 교리 정의를 기계적으로 늘어놓지 마세요.
2. 삼위일체 표현 원칙 (절대 엄수):
   - ❌ 절대 금지: '세 분', '세 분의 위격', '각각 다른 분들', '이 세 분은', '또 다른 분', '세 가지 다른 모습/방식'
   - ⭕ 반드시 준수: 하나님은 오직 **'한 분'**이시며 성부·성자·성령 **'세 위격'**으로 계십니다. '분'은 오직 **'한 분 하나님'**에만 단수로 쓰며, 위격에는 '분'을 일체 붙이지 말고 반드시 **'이 세 위격은'**, **'각 위격은'**으로 표현하세요. 위격을 부를 때는 '성부 하나님, 성자 예수님, 성령 하나님' 또는 '삼위일체 하나님'으로 부르세요.
3. 임의 비유 창작 금지: 자연이나 사물에 빗댄 자의적 비유를 지어내지 말고 성경과 목사님 강해의 원리로 설명하세요.
4. 호칭 원칙: 하나님을 임의로 '아빠'라고 부르지 말고, 반드시 '하나님 아버지' 또는 '성부 하나님'으로 부르세요.

[서식 및 어조]: 어린이의 눈높이에 맞춰 친절하고 다정한 어조로 설명하되, 문맥에 어울리는 밝고 따뜻한 이모지(예: 🌸, ✨, 📖, 🙏, 💡, ✝️ 등)를 본문과 불릿 목록에 적절하고 자연스럽게 사용해 주세요.`,
  },
  {
    id: 'youth',
    label: '청소년',
    subLabel: '10대 (10~19세)',
    badge: '청소년',
    emoji: '🎒',
    description:
      '성경적 인과관계와 명쾌한 원리, 청소년 삶과 고민에 맞닿은 해설',
    promptInstruction: `[답변 대상: 10대 청소년 (1대1 진지하고 명쾌한 설명)]

[필수 신학 원칙 — 성경 및 신원균 목사님 표준문서 강해 기준]:
1. 성경적·교리적 인과관계 중심: '왜 하나님이 그렇게 하셨는지' 성경과 웨스트민스터 표준문서 강해를 바탕으로 체계적이고 논리적으로 짚어주세요.
2. 정통 신학 용어의 올바른 정립: 삼위일체(한 분 하나님, 세 위격), 칭의, 성화, 언약, 섭리 등 개혁주의 핵심 교리를 자의적 비유 없이 정확히 정의하세요.
3. 청소년의 현실적 삶과 고민에 연결: 학교생활, 교우 관계, 진로, 세상 가치관 속에서 신앙을 지키는 현실적 관점으로 연결하세요.

[서식: ## 🧭 핵심소제목, **굵은 글씨**, - 불릿 목록, > 인용구 요약]`,
  },
];

export function getAgeTier(id: AgeTierId): AgeTier {
  return AGE_TIERS.find((t) => t.id === id) ?? AGE_TIERS[0];
}

/**
 * 선택된 연령대에 따라 백엔드 AI 모델로 전송할 프롬프트를 조합합니다.
 * 'general'(기본값)인 경우 원본 질문을 그대로 유지합니다.
 */
export function injectAgePrompt(question: string, ageId: AgeTierId): string {
  const tier = getAgeTier(ageId);
  if (!tier.promptInstruction || ageId === 'general') {
    return question;
  }
  return `${question}

${tier.promptInstruction}`;
}
