const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');
const { sources } = require('./fixture.cjs');
const root = process.env.OZIC_ANSWER_TEST_BUILD_DIR;
assert.ok(root, 'Run npm test or node tests/answer/run.mjs.');

let turns = [];
let rendered = [];
let opened = [];
const host = (name) =>
  function NativeHost(props) {
    rendered.push({ name, props });
    return React.createElement(
      `mock-${name.toLowerCase()}`,
      null,
      props.children,
    );
  };
const native = Object.fromEntries(
  [
    'ActivityIndicator',
    'Image',
    'KeyboardAvoidingView',
    'Pressable',
    'ScrollView',
    'Text',
    'TextInput',
    'View',
  ].map((name) => [name, host(name)]),
);
Object.assign(native, {
  Animated: {
    Value: class {
      interpolate() {
        return '0deg';
      }
    },
    Text: native.Text,
    Image: native.Image,
  },
  Easing: { linear: 'linear' },
  Alert: {
    alert: () =>
      assert.fail('Rendering must not show a network/consent dialog.'),
  },
  Platform: { OS: 'ios' },
  StyleSheet: {
    create: (styles) => styles,
    flatten: (style) =>
      Object.assign({}, ...[style].flat(Infinity).filter(Boolean)),
    hairlineWidth: 1,
  },
  useWindowDimensions: () => ({ fontScale: 1 }),
  useColorScheme: () => 'light',
});

// Render the real ChatScreen and AnswerMarkdown. Only native hosts, chat state
// and unrelated P2 UI are mocked; source URL construction is the real function.
const originalLoad = Module._load;
let answer;
try {
  Module._load = function (name, ...args) {
    if (name === 'expo-linear-gradient')
      return { LinearGradient: host('LinearGradient') };
    if (name === './SourceLogo') return { SourceLogo: host('SourceLogo') };
    return name === 'react-native'
      ? native
      : originalLoad.call(this, name, ...args);
  };
  answer = require(join(root, 'features/answer/index.js'));
} finally {
  Module._load = originalLoad;
}
const mocks = {
  '../../../assets/ozic-answer-ring.png': 1,
  'expo-symbols': { SymbolView: host('SymbolView') },
  'expo-linear-gradient': { LinearGradient: host('LinearGradient') },
  'expo-clipboard': { setStringAsync: async () => true },
  'react-native': native,
  '@/components/GlassButton': { GlassButton: native.Pressable },
  './ChatHistory': { ChatHistory: () => null },
  'react-native-safe-area-context': { SafeAreaView: host('SafeAreaView') },
  '@/theme/colors': require(join(root, 'theme/colors.js')),
  '@/features/answer': answer,
  '@/features/brand/RingLogo': { RingLogo: () => null },
  '@/lib/links/openExternalLink': {
    openExternalLink: (makeUrl) => opened.push(makeUrl()),
  },
  './ChatSuggestions': { AgeSelector: () => null, ChatSuggestions: () => null },
  './content/ageTiers': { getAgeTier: () => ({ badge: '일반' }) },
  './content/selection': { findPreset: () => null },
  './PresetAnswer': {
    PresetAnswer: (props) => {
      rendered.push({ name: 'PresetAnswer', props });
      return React.createElement('mock-preset', null, props.content);
    },
  },
  './notebooks': {
    GEMINI_NOTEBOOKS_DATA: [
      {
        id: 'fixture',
        title: '성경강해',
        desc: '설명',
        url: 'https://example.test/notebook',
      },
    ],
  },
  './protocol': require(join(root, 'features/chat/protocol.js')),
  './request': { MAX_QUESTION_LENGTH: 10000 },
  './session': {
    turnImages: (turn) =>
      turn.images?.length ? turn.images : turn.image ? [turn.image] : [],
  },
  './UpdateNoticeBanner': { UpdateNoticeBanner: () => null },
  './useChat': {
    useChat: () => ({
      turns,
      age: 'general',
      loadStatus: 'ready',
      activeId: null,
      session: {},
    }),
  },
  './ChatInputBar': { ChatInputBar: () => null },
  './AiNoticeModal': { AiNoticeModal: () => null },
  './TheologyQuestionsCloud': { TheologyQuestionsCloud: () => null },
  './SourceCardsList': {
    SourceCardsList: () => React.createElement('span', null, '참고한 자료'),
  },
};
const filename = resolve('src/features/chat/ChatScreen.tsx');
const screen = new Module(filename, module);
screen.filename = filename;
screen.paths = module.paths;
const originalRequire = screen.require.bind(screen);
screen.require = (name) =>
  Object.hasOwn(mocks, name) ? mocks[name] : originalRequire(name);
screen._compile(
  ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: filename,
  }).outputText,
  filename,
);
const { ChatScreen } = screen.exports;
const render = (turn) => {
  turns = [
    {
      id: 1,
      question: '질문 fixture',
      status: 'completed',
      answer: '',
      sources,
      notebookIds: [],
      ...turn,
    },
  ];
  rendered = [];
  opened = [];
  return renderToStaticMarkup(React.createElement(ChatScreen));
};

test('chat renders AI markdown and numbered source links using the real timestamp builder', () => {
  const html = render({
    answer:
      '# 답변 제목\n**핵심** [2] 또는 [1]\n[문서](https://example.test/path)',
  });
  assert.ok(html.includes('답변 제목'));
  assert.ok(!html.includes('**핵심**'));
  assert.ok(
    rendered.some(
      ({ props }) =>
        props.accessibilityRole === 'header' &&
        props.children?.includes?.('답변 제목'),
    ),
  );
  const inlineLinks = rendered.filter(
    ({ name, props }) =>
      ['Text', 'Pressable'].includes(name) &&
      props.accessibilityRole === 'link',
  );
  assert.deepEqual(opened, []);
  inlineLinks.forEach(({ props }) => props.onPress());
  assert.deepEqual(opened, [
    'https://example.test/document',
    'https://youtube.com/watch?v=fixture&t=12#part',
    'https://example.test/path',
  ]);
  assert.ok(!rendered.some(({ name }) => name === 'PresetAnswer'));
});

test('chat keeps P2 special cards on their original renderer', () => {
  const content = '[PASTOR_PROFILE_DETAIL](open)';
  render({ kind: 'preset', answer: content, sources: [] });
  assert.equal(
    rendered.find(({ name }) => name === 'PresetAnswer').props.content,
    content,
  );
  assert.ok(
    !rendered.some(
      ({ name, props }) =>
        ['Text', 'Pressable'].includes(name) &&
        props.accessibilityRole === 'link',
    ),
  );
});

test('empty/reset answers retain waiting UI and interrupted markdown retains its notice', () => {
  assert.ok(
    render({ status: 'streaming' }).includes('자료를 살펴보고 있어요…'),
  );
  assert.ok(
    render({ status: 'cancelled' }).includes('아직 받은 답변이 없습니다.'),
  );
  const html = render({
    status: 'interrupted',
    answer: '**받은 본문**\n- 항목',
    notice: '중단 fixture',
  });
  assert.ok(html.includes('받은 본문'));
  assert.ok(html.includes('중단 fixture'));
  assert.ok(html.includes('질문을 입력창에 다시 넣기'));
});

test('노트북 링크가 참고한 자료 앞에 표시된다', () => {
  const html = render({ answer: '본문', notebookIds: ['fixture'] });
  assert.ok(html.includes('Gemini Notebook'));
  assert.ok(
    html.indexOf('노트북에서 이어서 질문하기') < html.indexOf('참고한 자료'),
  );
});
