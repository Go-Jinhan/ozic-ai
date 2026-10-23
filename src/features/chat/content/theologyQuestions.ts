import type { AgeTierId } from './ageTiers';

/**
 * 검토 기준: 교회 DB의 신앙고백서 강해·조직신학 자료와 웨스트민스터 표준문서(소요리문답·대요리문답·신앙고백서).
 * 전사문을 그대로 인용하지 않고, 표준문서의 교리적 구별을 살려 작성한 질문이다.
 */
export interface TheologyQuestionGroup {
  topic: string;
  reference: string;
  questions: readonly (readonly [string, string, string])[];
}

export interface TheologyQuestionItem {
  question: string;
  reference?: string;
  label: string;
  topic?: string;
}

export const THEOLOGY_QUESTION_GROUPS: readonly TheologyQuestionGroup[] = [
  {
    topic: '서론 — 성경과 계시',
    reference: '신앙고백서 1장, 소요리문답 2~3문',
    questions: [
      [
        '성경만이 신앙과 삶의 유일한 규칙인 이유는 무엇인가요?',
        '신앙고백서 1장 2항',
        '성경이 유일한 규칙인 이유는?',
      ],
      [
        '자연계시만으로는 왜 구원에 이를 수 없나요?',
        '신앙고백서 1장 1항',
        '자연계시와 구원의 한계는?',
      ],
      [
        '성경의 명료성이란 무엇이며, 모든 본문이 똑같이 쉬운가요?',
        '신앙고백서 1장 7항',
        '성경의 명료성이란?',
      ],
      [
        '성경을 바르게 해석하기 위한 최고 원리는 무엇인가요?',
        '신앙고백서 1장 9항',
        '성경 해석의 최고 원리는?',
      ],
    ],
  },
  {
    topic: '신론 — 하나님과 삼위일체',
    reference: '신앙고백서 2장, 소요리문답 4~6문',
    questions: [
      [
        '하나님은 한 분이신데 왜 세 위격으로 계시나요?',
        '신앙고백서 2장 3항',
        '삼위일체 하나님이란?',
      ],
      [
        '하나님의 불변성과 단순성이란 무엇인가요?',
        '신앙고백서 2장 1항',
        '하나님의 불변성과 단순성은?',
      ],
      [
        '하나님의 작정과 인간의 자유의지는 어떻게 조화를 이루나요?',
        '신앙고백서 3장 1항',
        '하나님의 작정과 자유의지는?',
      ],
      [
        '섭리란 무엇이며, 일어나는 모든 일에 하나님의 뜻이 있나요?',
        '신앙고백서 5장 1항',
        '하나님의 섭리와 일상의 일은?',
      ],
    ],
  },
  {
    topic: '인간론 — 창조와 타락',
    reference: '신앙고백서 4·6·9장, 소요리문답 9~19문',
    questions: [
      [
        '하나님의 형상으로 창조되었다는 것은 무슨 뜻인가요?',
        '신앙고백서 4장 2항',
        '하나님의 형상이란?',
      ],
      [
        '원죄란 무엇이며, 왜 아담의 죄가 우리에게 전가되나요?',
        '신앙고백서 6장 3항',
        '원죄와 죄의 전가란?',
      ],
      [
        '전적 타락이란 인간이 전혀 선을 행할 수 없다는 뜻인가요?',
        '신앙고백서 6장 4항, 9장 3항',
        '전적 타락의 참된 의미는?',
      ],
    ],
  },
  {
    topic: '기독론 — 그리스도의 위격과 직분',
    reference: '신앙고백서 8장, 소요리문답 21~28문',
    questions: [
      [
        '왜 중보자는 참 하나님이자 참 사람이어야 하나요?',
        '대요리문답 38–40문',
        '왜 참 하나님이자 참 사람이신가요?',
      ],
      [
        '그리스도의 삼중직은 우리 구원과 어떤 관계인가요?',
        '소요리문답 23문',
        '선지자·제사장·왕의 삼중직이란?',
      ],
      [
        '그리스도의 능동적 순종과 수동적 순종은 왜 둘 다 필요한가요?',
        '신앙고백서 8장 5항',
        '능동적 순종과 수동적 순종이란?',
      ],
    ],
  },
  {
    topic: '구원론 — 성령의 사역과 구원의 서정',
    reference: '신앙고백서 10~18장, 소요리문답 29~38문',
    questions: [
      [
        '효력 있는 부르심이란 무엇이며, 복음의 외적 부르심과 어떻게 다른가요?',
        '신앙고백서 10장 1항',
        '효력 있는 부르심이란?',
      ],
      [
        "오직 믿음으로만 의롭다 함을 받는다는 '이신칭의'의 의미는 무엇인가요?",
        '신앙고백서 11장 1항',
        '이신칭의와 믿음의 역할은?',
      ],
      [
        '성화는 칭의와 어떻게 다르며, 평생 계속되는 이유는 무엇인가요?',
        '신앙고백서 13장 1항',
        '성화가 평생 계속되는 이유는?',
      ],
      [
        '구원의 확신은 반드시 가져야 하나요, 흔들릴 수도 있나요?',
        '신앙고백서 18장 3–4항',
        '구원의 확신이 흔들릴 때는?',
      ],
    ],
  },
  {
    topic: '교회론 및 성례',
    reference: '신앙고백서 25~29장, 소요리문답 88~97문',
    questions: [
      [
        '참된 교회의 표지는 무엇인가요?',
        '신앙고백서 25장 4항',
        '참된 교회의 표지란?',
      ],
      [
        '성례는 구원을 주나요, 아니면 어떤 유익이 있나요?',
        '신앙고백서 27장 1–3항',
        '성례의 본질과 유익은?',
      ],
      [
        '유아세례는 성경적으로 어떤 근거가 있나요?',
        '신앙고백서 28장 4항',
        '유아세례의 성경적 근거는?',
      ],
      [
        '성찬에서 어떻게 그리스도와 영적으로 교제하나요?',
        '신앙고백서 29장 7항',
        '성찬에서 누리는 교제란?',
      ],
      [
        '장로의 치리와 권징은 왜 필요한가요?',
        '신앙고백서 30장 1–3항',
        '교회의 치리와 권징의 이유는?',
      ],
    ],
  },
  {
    topic: '종말론 — 마지막 때와 영원한 삶',
    reference: '신앙고백서 32~33장, 소요리문답 37~38문',
    questions: [
      [
        '성도가 죽은 후 몸과 영혼은 각각 어떻게 되나요?',
        '신앙고백서 32장 1항',
        '사후 몸과 영혼의 상태는?',
      ],
      [
        '최후 심판 때 신자도 심판대 앞에 서나요?',
        '신앙고백서 33장 1항',
        '최후 심판과 신자의 지위는?',
      ],
      [
        '그리스도의 재림은 성도에게 어떤 소망인가요?',
        '신앙고백서 33장 3항',
        '재림은 성도에게 어떤 소망인가요?',
      ],
    ],
  },
] as const;

export const THEOLOGY_QUESTIONS: TheologyQuestionItem[] =
  THEOLOGY_QUESTION_GROUPS.flatMap((group) =>
    group.questions.map(([question, reference, label]) => ({
      question,
      label,
      reference,
      topic: group.topic,
    })),
  );

/**
 * 🐣 어린이 (10세 미만) 눈높이 신학 및 소요리문답 질문 목록 (총 20개)
 */
export const CHILD_THEOLOGY_QUESTIONS: TheologyQuestionItem[] = [
  {
    question: '하나님은 우리 사람을 왜 만드셨을까요? (소요리문답 1문)',
    label: '우리는 왜 태어났을까요?',
  },
  {
    question: '하나님은 어떤 분이신가요? (소요리문답 4문)',
    label: '하나님은 어떤 분이세요?',
  },
  {
    question: '하나님은 세상을 어떻게 만드셨나요? (소요리문답 9문)',
    label: '세상은 어떻게 지으셨나요?',
  },
  {
    question: "하나님이 슬퍼하시는 '죄'란 무엇인가요? (소요리문답 14문)",
    label: '죄는 무엇인가요?',
  },
  {
    question:
      "사람이 '하나님의 형상'대로 지음받았다는 것은 무슨 뜻인가요? (소요리문답 10문)",
    label: '하나님의 형상이란 무엇인가요?',
  },
  {
    question:
      '예수님을 믿으면 어떻게 하나님의 자녀가 되나요? (소요리문답 34문)',
    label: '어떻게 하나님 자녀가 되나요?',
  },
  {
    question:
      '왜 예수님만이 우리를 죄에서 구원해주시는 유일한 분인가요? (소요리문답 21문)',
    label: '왜 예수님만 구원자인가요?',
  },
  {
    question: '예수님이 십자가에서 돌아가신 진짜 이유는 무엇인가요?',
    label: '예수님은 왜 십자가를 지셨나요?',
  },
  {
    question: '기도는 하나님께 무엇을 이야기하는 시간인가요? (소요리문답 98문)',
    label: '기도는 무엇인가요?',
  },
  {
    question: '하나님은 왜 사람의 눈에 안 보이나요?',
    label: '하나님은 왜 눈에 안 보여요?',
  },
  {
    question: '하나님은 정말 내 모든 기도를 다 들으시나요?',
    label: '하나님이 내 기도를 들으시나요?',
  },
  { question: '성경책은 어떤 이야기인가요?', label: '성경책은 어떤 책인가요?' },
  {
    question: '왜 성경 말씀만 믿어야 하나요? (소요리문답 2문)',
    label: '왜 성경만 믿어야 하나요?',
  },
  {
    question: '십계명은 하나님이 왜 우리에게 주셨나요?',
    label: '십계명은 왜 주셨나요?',
  },
  {
    question: '성령님은 우리 마음속에서 무슨 일을 하시나요?',
    label: '성령님은 무슨 일을 하시나요?',
  },
  {
    question: '교회에는 주일마다 왜 꼭 가야 하나요?',
    label: '교회는 왜 매주 가야 하나요?',
  },
  {
    question: '주일날은 왜 거룩하게 구별해서 예배해야 하나요?',
    label: '주일은 어떻게 지켜야 하나요?',
  },
  {
    question: '하나님을 사랑하고 이웃을 사랑하는 건 어떻게 하는 거예요?',
    label: '이웃 사랑은 어떻게 하나요?',
  },
  {
    question: '찬양은 왜 기쁘고 신나게 부르는 건가요?',
    label: '찬양은 왜 기쁘게 부르나요?',
  },
  {
    question: '천국은 어떤 곳이고 누가 갈 수 있나요?',
    label: '천국은 어떤 곳인가요?',
  },
];

/**
 * 🎒 청소년 (10대, 10~19세) 눈높이 신학 질문 목록 (총 20개)
 */
export const YOUTH_THEOLOGY_QUESTIONS: TheologyQuestionItem[] = [
  {
    question:
      '삼위일체는 무슨 뜻인가요? (한 하나님 안의 성부, 성자, 성령 세 위격)',
    label: '삼위일체의 참된 뜻은?',
  },
  {
    question: '하나님이 세상을 다스리시는데 왜 세상에 악과 고통이 존재하나요?',
    label: '악과 고통은 왜 존재하나요?',
  },
  {
    question: '하나님의 작정과 섭리는 운명론이나 우연과 어떻게 다른가요?',
    label: '작정·섭리와 운명론의 차이는?',
  },
  {
    question:
      '구원받은 성도는 이미 용서받았는데 왜 날마다 죄를 회개해야 하나요?',
    label: '구원받고도 왜 회개하나요?',
  },
  {
    question:
      '오직 은혜, 오직 믿음으로 구원받는다면 착한 행실은 왜 필요한가요? (소요리문답 35문)',
    label: '믿음으로 구원받는데 행실은 왜?',
  },
  {
    question: '칭의와 성화는 어떻게 다르며, 왜 평생 자라가야 하나요?',
    label: '칭의와 성화의 차이는?',
  },
  {
    question: '예수님의 부활은 역사적으로 정말 실제로 일어난 사건인가요?',
    label: '예수님의 부활은 역사적 사실인가요?',
  },
  {
    question: '성경은 하나님 말씀인데 왜 사람이 기록했나요?',
    label: '성경은 왜 사람이 썼나요?',
  },
  {
    question:
      '하나님이 미리 구원할 자를 정하셨다면(예정) 우리의 기도는 왜 필요한가요?',
    label: '예정과 기도는 어떻게 조화되나요?',
  },
  {
    question: '학교와 친구 관계 속에서 그리스도인다운 삶이란 무엇인가요?',
    label: '학교와 친구 관계 속 신앙은?',
  },
  {
    question:
      '세상의 상대주의 가치관 속에서 절대적인 성경 진리를 어떻게 지키나요?',
    label: '상대주의 속 진리 수호는?',
  },
  {
    question:
      '그리스도인의 참된 자유와 성경이 말하는 양심의 자유란 무엇인가요?',
    label: '그리스도인의 참된 자유란?',
  },
  {
    question:
      '구약의 의식법·시민법과 신약 성도에게 여전히 유효한 도덕법의 차이는 무엇인가요?',
    label: '구약 율법과 도덕법의 관계는?',
  },
  {
    question: '성도의 견인 교리는 영적 방종이나 도덕적 나태를 낳지 않나요?',
    label: '성도의 견인과 방종의 문제는?',
  },
  {
    question: '주일 성수와 안식일의 원리는 오늘날 어떻게 지켜야 하나요?',
    label: '주일 안식의 참된 의미는?',
  },
  {
    question: '교회의 권징과 치리는 사랑의 원리와 어떻게 일치하나요?',
    label: '교회의 치리와 사랑의 조화는?',
  },
  {
    question:
      '그리스도의 능동적 순종과 수동적 순종은 왜 우리 구원에 모두 필수적인가요?',
    label: '그리스도의 온전한 순종이란?',
  },
  {
    question: '세례와 성찬은 우리의 믿음을 어떻게 굳세게 하나요? (은혜의 방편)',
    label: '성례가 믿음을 굳세게 하는 원리는?',
  },
  {
    question:
      '그리스도의 재림을 기다리는 청소년 신자의 올바른 삶의 자세는 무엇인가요?',
    label: '재림을 기다리는 삶의 태도는?',
  },
  {
    question:
      '아담의 타락 이후 인류가 처한 죄의 상태와 실존적 무능력은 무엇인가요? (소요리문답 18문)',
    label: '타락 후 인간의 실존적 무능력은?',
  },
];

/**
 * 연령대별 질문 풀 맵 (3단계: 일반, 어린이, 청소년)
 */
export const AGE_THEOLOGY_QUESTIONS: Record<AgeTierId, TheologyQuestionItem[]> =
  {
    general: THEOLOGY_QUESTIONS,
    child: CHILD_THEOLOGY_QUESTIONS,
    youth: YOUTH_THEOLOGY_QUESTIONS,
  };

export function getQuestionsByAgeTier(
  ageId?: AgeTierId,
): TheologyQuestionItem[] {
  if (!ageId) return THEOLOGY_QUESTIONS;
  return AGE_THEOLOGY_QUESTIONS[ageId] ?? THEOLOGY_QUESTIONS;
}

export const ALL_QUESTION_LABELS = new Map<string, string>([
  ...THEOLOGY_QUESTIONS.map(
    ({ question, label }) => [question, label] as const,
  ),
  ...CHILD_THEOLOGY_QUESTIONS.map(
    ({ question, label }) => [question, label] as const,
  ),
  ...YOUTH_THEOLOGY_QUESTIONS.map(
    ({ question, label }) => [question, label] as const,
  ),
]);

// 서버와 첫 클라이언트 렌더에서는 같은 질문을 사용해 hydration을 일치시킨다.
export const INITIAL_THEOLOGY_QUESTIONS = [18, 0, 12, 6, 20, 2].map(
  (index) => THEOLOGY_QUESTIONS[index % THEOLOGY_QUESTIONS.length].question,
);
