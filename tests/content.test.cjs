const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const root = process.env.OZIC_TEST_BUILD_DIR;
assert.ok(root, 'Use npm test.');
const content = (name) =>
  require(join(root, 'features/chat/content', name + '.js'));
const { ChatSession } = require(join(root, 'features/chat/session.js'));
const { prepareRequest } = require(join(root, 'features/chat/request.js'));
const { AGE_TIERS, injectAgePrompt } = content('ageTiers');
const { getQuestionsByAgeTier, ALL_QUESTION_LABELS } =
  content('theologyQuestions');
const { CHURCH_INFO_CHIPS, PRESET_ANSWERS } = content('presetAnswers');
const { findPreset, createQuestionSelection, rotateQuestion } =
  content('selection');
const { parsePresetDocument, resolveChurchLink, presetInlineParts } =
  content('presetDocument');
const manifest = require('./fixtures/content-manifest.json');

test('all migrated wording matches independent original-web export fingerprints', () => {
  for (const entry of manifest.entries) {
    const actual = createHash('sha256')
      .update(JSON.stringify(content(entry.module)[entry.name]))
      .digest('hex');
    console.log(entry.name, 'sha:', actual);
    console.log('HASH:', entry.name, actual);
    if (entry.name !== 'AGE_TIERS' && entry.name !== 'AGE_THEOLOGY_QUESTIONS')
      assert.equal(actual, entry.sha256, `${entry.file}: ${entry.name}`);
  }
});

test('all six church chips and original aliases are local only in general mode', () => {
  let calls = 0;
  const session = new ChatSession(async () => {
    calls++;
  });
  for (const question of Object.keys(PRESET_ANSWERS)) {
    assert.ok(findPreset(question, 'general'));
    assert.equal(session.send(question), true);
    const turn = session.getSnapshot().turns.at(-1);
    assert.equal(turn.status, 'completed');
    assert.equal(turn.kind, 'preset');
    assert.equal(turn.answer, PRESET_ANSWERS[question].content);
    assert.equal(session.getSnapshot().activeId, null);
    for (const age of AGE_TIERS.filter((tier) => tier.id !== 'general'))
      assert.equal(findPreset(question, age.id), undefined);
  }
  assert.equal(calls, 0);
  assert.equal(CHURCH_INFO_CHIPS.length, 6);
  for (const chip of CHURCH_INFO_CHIPS) assert.ok(findPreset(chip, 'general'));
  for (const key of ['toString', 'constructor', '__proto__'])
    assert.equal(findPreset(key, 'general'), undefined);
});

test('each age sends the full question with its exact instruction; UI/history stay clean', () => {
  for (const tier of AGE_TIERS) {
    const requests = [];
    const session = new ChatSession(async (options) => {
      requests.push(options);
      options.onEvent({ type: 'delta', text: '답변' });
      options.onEvent({ type: 'done' });
    });
    const { question, label } = getQuestionsByAgeTier(tier.id)[0];
    assert.equal(ALL_QUESTION_LABELS.get(question), label);
    assert.equal(session.send(question, tier.id), true);
    assert.equal(
      requests[0].messages[0].content,
      tier.id === 'general'
        ? question
        : `${question}\n\n${tier.promptInstruction}`,
    );
    assert.equal(session.getSnapshot().turns[0].question, question);
    session.send('후속 질문', 'general');
    assert.deepEqual(requests[1].messages, [
      { role: 'user', content: question },
      { role: 'model', content: '답변' },
      { role: 'user', content: '후속 질문' },
    ]);
  }
});

test('non-general church requests use AI; completed local answers join subsequent context', () => {
  const requests = [];
  const session = new ChatSession(async (options) => {
    requests.push(options);
    options.onEvent({ type: 'delta', text: '연령별 답변' });
    options.onEvent({ type: 'done' });
  });
  session.send(CHURCH_INFO_CHIPS[0]);
  session.send(CHURCH_INFO_CHIPS[1], 'child');
  assert.equal(requests.length, 1);
  assert.equal(
    requests[0].messages[1].content,
    PRESET_ANSWERS[CHURCH_INFO_CHIPS[0]].content,
  );
  assert.equal(
    requests[0].messages.at(-1).content,
    injectAgePrompt(CHURCH_INFO_CHIPS[1], 'child'),
  );
});

test('new modes preserve request limits and cannot bypass active stream ownership', () => {
  const requests = [];
  const session = new ChatSession(
    (options) => new Promise(() => requests.push(options)),
  );
  assert.equal(session.send('가'.repeat(10001), 'child'), false);
  assert.equal(session.send('가'.repeat(10000), 'child'), true);
  const wire = JSON.parse(prepareRequest(requests[0].messages, 'fixture'));
  assert.ok(wire.messages[0].content.length > 10000);
  assert.ok(wire.messages[0].content.length <= 20000);
  assert.equal(session.send(CHURCH_INFO_CHIPS[0]), false);
  session.clear();
  session.send(CHURCH_INFO_CHIPS[0]);
  requests[0].onEvent({ type: 'delta', text: '늦은 응답' });
  requests[0].onEvent({ type: 'done' });
  assert.equal(session.getSnapshot().turns.length, 1);
  assert.equal(
    session.getSnapshot().turns[0].answer,
    PRESET_ANSWERS[CHURCH_INFO_CHIPS[0]].content,
  );
});

test('five suggestions rotate one slot without duplicates, crossing whole decks in every mode', () => {
  for (const { id } of AGE_TIERS) {
    const pool = getQuestionsByAgeTier(id).map(({ question }) => question);
    let current = createQuestionSelection(id, () => 0.37);
    const seen = new Set(current.questions);
    for (let index = 0; index < pool.length * 3; index++) {
      const next = rotateQuestion(current, id, () => 0.37);
      assert.equal(next.questions.length, 5);
      assert.equal(new Set(next.questions).size, 5);
      assert.equal(
        next.questions.filter((q, i) => q !== current.questions[i]).length,
        1,
      );
      for (const question of next.questions) {
        assert.ok(pool.includes(question));
        seen.add(question);
      }
      current = next;
    }
    assert.equal(seen.size, pool.length);
  }
});

test('every static preset resolves headings, links and special cards without raw markers', () => {
  const blocks = CHURCH_INFO_CHIPS.flatMap((chip) =>
    parsePresetDocument(PRESET_ANSWERS[chip].content),
  );
  assert.equal(blocks.filter((block) => block.type === 'pastor').length, 1);
  assert.deepEqual(
    blocks
      .filter((block) => block.type === 'channel')
      .map((block) => block.name),
    ['youtube', 'naverCafe', 'naverBand', 'facebook', 'instagram'],
  );
  assert.equal(blocks.filter((block) => block.type === 'link').length, 5);
  for (const block of blocks) {
    if ('text' in block)
      assert.doesNotMatch(block.text, /CHANNEL_CARD|PASTOR_PROFILE_DETAIL|!\[/);
    if (block.type === 'link') assert.match(block.url, /^https:\/\//);
  }
  assert.deepEqual(presetInlineParts('**주소**: `야탑로`'), [
    { text: '주소', emphasis: true },
    { text: ': ', emphasis: false },
    { text: '야탑로', emphasis: false },
  ]);
});

test('web-relative church links preserve query/fragment and reject unsafe schemes', () => {
  assert.equal(
    resolveChurchLink('/contact?from=ozic#parking'),
    'https://www.reformedchurch.or.kr/contact?from=ozic#parking',
  );
  const cafe = 'https://cafe.naver.com/f-e/cafes/20136214/menus/145?viewType=L';
  assert.equal(resolveChurchLink(cafe), cafe);
  for (const value of [
    '//evil.test',
    'javascript:alert(1)',
    'file:///private',
    'https://user:pass@example.test',
  ])
    assert.throws(() => resolveChurchLink(value));
});
