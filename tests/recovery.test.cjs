const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const root = process.env.OZIC_TEST_BUILD_DIR;
assert.ok(root, 'Use npm test.');
const { readHistory } = require(
  join(root, 'features/chat/recovery/history.js'),
);

function fixture() {
  return {
    schemaVersion: 1,
    selectedConversationId: 'conversation-a',
    conversations: [
      {
        id: 'conversation-a',
        sessionId: 'rn_fixture',
        createdAt: 1000,
        updatedAt: 2000,
        selectedAge: 'youth',
        turns: [
          {
            id: 'turn-a',
            age: 'general',
            question: '은혜란 무엇인가요?',
            answer: '## 은혜 🙏\n본문 [1]',
            sources: [
              {
                title: '검증용 자료',
                source: 'YOUTUBE',
                url: 'https://youtube.com/watch?v=fixture',
                category: null,
                startTime: 12.7,
                endTime: null,
                similarity: 0.8,
              },
            ],
            notebookIds: ['fixture-notebook'],
            status: 'completed',
          },
        ],
      },
    ],
  };
}
const decode = (value) => readHistory(JSON.stringify(value));

test('history restores exact content, metadata, age, selection and persistent IDs', () => {
  const input = fixture();
  const result = decode(input);
  assert.equal(result.kind, 'ready');
  assert.deepEqual(result.history, input);
  assert.deepEqual(decode(result.history), result);
});

test('saved streaming becomes interrupted even when the partial answer is empty', () => {
  for (const answer of ['', '받은 한글 🙏 내용']) {
    const input = fixture();
    const before = input.conversations[0].turns[0];
    before.status = 'streaming';
    before.answer = answer;
    const result = decode(input);
    assert.equal(result.kind, 'ready');
    const restored = result.history.conversations[0].turns[0];
    assert.equal(restored.status, 'interrupted');
    assert.equal(restored.answer, answer);
    assert.deepEqual(restored.sources, before.sources);
    assert.deepEqual(restored.notebookIds, before.notebookIds);
    assert.match(restored.notice, /중단/);
    assert.equal(before.status, 'streaming');
  }
});

test('terminal states and preset remain terminal; text length never decides completion', () => {
  for (const status of ['completed', 'cancelled', 'interrupted', 'error']) {
    const input = fixture();
    Object.assign(input.conversations[0].turns[0], {
      status,
      answer: '',
      notice: '기존 안내',
    });
    assert.deepEqual(decode(input), { kind: 'ready', history: input });
  }
  const preset = fixture();
  preset.conversations[0].turns[0].kind = 'preset';
  assert.deepEqual(decode(preset), { kind: 'ready', history: preset });
  preset.conversations[0].turns[0].status = 'streaming';
  assert.equal(decode(preset).kind, 'corrupt');
});

test('missing, empty valid history, corrupt and future versions stay distinct', () => {
  assert.deepEqual(readHistory(null), { kind: 'missing' });
  const empty = {
    schemaVersion: 1,
    selectedConversationId: null,
    conversations: [],
  };
  assert.deepEqual(decode(empty), { kind: 'ready', history: empty });
  assert.deepEqual(decode({ schemaVersion: 2 }), {
    kind: 'unsupported',
    version: 2,
  });
  for (const raw of ['', '{', 'null', '[]', '{}', '"private content"'])
    assert.deepEqual(readHistory(raw), { kind: 'corrupt' });
});

test('invalid status, IDs, source shapes, ages, times and schema are rejected', () => {
  const changes = [
    (h) => (h.schemaVersion = '1'),
    (h) => (h.schemaVersion = 0),
    (h) => (h.selectedConversationId = 'missing'),
    (h) => (h.conversations[0].id = ''),
    (h) => (h.conversations[0].sessionId = null),
    (h) => (h.conversations[0].createdAt = 1.5),
    (h) => (h.conversations[0].updatedAt = 999),
    (h) => (h.conversations[0].selectedAge = 'invalid'),
    (h) => (h.conversations[0].turns[0].id = 1),
    (h) => (h.conversations[0].turns[0].age = 'invalid'),
    (h) => (h.conversations[0].turns[0].status = 'done'),
    (h) => (h.conversations[0].turns[0].kind = 'unknown'),
    (h) => (h.conversations[0].turns[0].question = ' '),
    (h) => (h.conversations[0].turns[0].question = '가'.repeat(10001)),
    (h) => (h.conversations[0].turns[0].answer = null),
    (h) => (h.conversations[0].turns[0].notice = {}),
    (h) => (h.conversations[0].turns[0].sources = [{}]),
    (h) => (h.conversations[0].turns[0].sources[0].startTime = '12'),
    (h) => (h.conversations[0].turns[0].notebookIds = [1]),
  ];
  changes.forEach((change, index) => {
    const input = fixture();
    change(input);
    assert.deepEqual(decode(input), { kind: 'corrupt' }, `case ${index}`);
  });
});

test('duplicate conversation and turn IDs cannot silently select another record', () => {
  const input = fixture();
  input.conversations.push(structuredClone(input.conversations[0]));
  assert.equal(decode(input).kind, 'corrupt');
  input.conversations[1].id = 'conversation-b';
  assert.equal(decode(input).kind, 'corrupt');
  input.conversations[1].turns[0].id = 'turn-b';
  assert.equal(decode(input).kind, 'ready');
  input.conversations[0].turns.push(
    structuredClone(input.conversations[0].turns[0]),
  );
  assert.equal(decode(input).kind, 'corrupt');
});

test('unrecognized fields never leak into the restored chat or source objects', () => {
  const input = fixture();
  input.extra = 'fixture-only';
  input.conversations[0].extra = 'fixture-only';
  input.conversations[0].turns[0].extra = 'fixture-only';
  input.conversations[0].turns[0].sources[0].extra = 'fixture-only';
  assert.deepEqual(decode(input), { kind: 'ready', history: fixture() });
});
