const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const root = process.env.OZIC_ANSWER_TEST_BUILD_DIR;
assert.ok(root, 'Run node tests/answer/run.mjs from the app root.');
const {
  parseAnswerMarkdown: parse,
  parseInline,
  answerLinkUrl,
  citationSource,
} = require(join(root, 'features/answer/markdown.js'));
const { content, sources } = require('./fixture.cjs');
const text = (nodes) =>
  nodes
    .map((node) => {
      if (node.type === 'break') return '\n';
      if (node.type === 'citation')
        return node.numbers.map((n) => `[${n}]`).join('');
      return node.text ?? text(node.children);
    })
    .join('');

test('web heading normalization, bold, brand name, code and Korean/emoji text', () => {
  const blocks = parse(content);
  assert.deepEqual(
    blocks
      .filter((b) => b.type === 'heading')
      .map((b) => [b.level, text(b.content)]),
    [
      [1, '답변 fixture 🙏'],
      [2, '두 번째 제목'],
      [3, '1. 목록 앞 제목'],
      [4, '작은 제목'],
    ],
  );
  const nodes = blocks[1].content;
  assert.deepEqual(
    nodes.filter((n) => n.type === 'strong').map((n) => text(n.children)),
    ['OZic', '굵은 설명'],
  );
  assert.equal(nodes.find((n) => n.type === 'code').text, '코드 [1]');
  assert.equal(
    parse('##### 미지원 제목')[0].content[0].text,
    '##### 미지원 제목',
  );
});

test('lists retain continuation text, indentation, blank-separated items and paragraph boundaries', () => {
  const blocks = parse(
    '- 첫째\n설명\n  - 하위\n  하위 설명\n\n- 둘째\n\n별도 문단\n1. 번호\n2) 다음',
  );
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['list', 'paragraph', 'list'],
  );
  assert.equal(blocks[0].items.length, 2);
  assert.equal(text(blocks[0].items[0].lines[0]), '설명');
  const child = blocks[0].items[0].children[0];
  assert.equal(text(child.items[0].content), '하위');
  assert.equal(text(child.items[0].lines[0]), '하위 설명');
  assert.equal(blocks[2].ordered, true);
  assert.equal(blocks[2].items.length, 2);
});

test('웹과 같이 목록 종류가 바뀌면 새 목록을 만들고 들여쓴 번호는 하위 글머리로 표시한다', () => {
  const blocks = parse('1. 첫째\n  1. 하위\n- 설명\n2) 다음');
  assert.deepEqual(
    blocks.map((block) => block.ordered),
    [true, false, true],
  );
  const nested = blocks[0].items[0].children[0];
  assert.equal(nested.ordered, false);
  assert.equal(text(nested.items[0].content), '하위');
});

test('table alignment, inline citations, escaped/code pipes and partial rows', () => {
  const table = parse(content).find((b) => b.type === 'table');
  assert.deepEqual(table.alignments, ['left', 'center', 'right']);
  assert.deepEqual(table.rows[2].map(text), ['a|b', 'x|y', '끝']);
  assert.deepEqual(table.rows[1][1], [{ type: 'citation', numbers: [1, 2] }]);
  const partial = parse('| A | B |\n| -- | -- |\n| 첫 셀\n\n후속')[0];
  assert.deepEqual(partial.rows[1].map(text), ['첫 셀', '']);
  const extra = parse('| A | B |\n| -- | -- |\n| a | b | c |')[0];
  assert.deepEqual(extra.rows[1].map(text), ['a', 'b', 'c']);
  assert.equal(extra.rows[0].length, 3);
});

test('unconfirmed tables stay visible and missing alignments default to left; quotes and rules flush', () => {
  assert.equal(parse('| A | B |')[0].type, 'paragraph');
  assert.deepEqual(parse('| A | B |\n| -- |')[0].alignments, ['left', 'left']);
  const blocks = parse(
    '> 첫 인용\n> **두 번째** [1]\n\n본문\n***\n| A |\n| -- |\n| B |\n끝',
  );
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['quote', 'paragraph', 'rule', 'table', 'paragraph'],
  );
  assert.equal(text(blocks[0].lines[1]), '두 번째 [1]');
});

test('citations keep original array positions and grouped/repeated numbers', () => {
  const nodes = parseInline('[2, 1], [2] [0] [99]');
  assert.deepEqual(
    nodes.filter((n) => n.type === 'citation').map((n) => n.numbers),
    [[2, 1, 2], [0], [99]],
  );
  assert.strictEqual(citationSource(sources, 2), sources[1]);
  for (const number of [
    -1,
    0,
    3,
    0.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.equal(citationSource(sources, number), undefined);
  assert.equal(citationSource([], 1), undefined);
  assert.equal(
    citationSource(
      [{ title: 'invalid', url: 'javascript:alert(1)' }, sources[1]],
      1,
    ),
    undefined,
  );
  assert.strictEqual(
    citationSource([{ title: 'invalid', url: '' }, sources[1]], 2),
    sources[1],
  );
});

test('code, escapes, explicit numeric links and bold citations do not overlap', () => {
  const nodes = parseInline(
    '`[1] **그대로**` \\[2] [1](https://example.test) **굵게 [2]**',
  );
  assert.equal(nodes[0].type, 'code');
  assert.equal(nodes.filter((n) => n.type === 'citation').length, 0);
  assert.equal(
    nodes.find((n) => n.type === 'link').url,
    'https://example.test/',
  );
  assert.deepEqual(nodes.at(-1).children.at(-1), {
    type: 'citation',
    numbers: [2],
  });
  assert.equal(text(parseInline('앞<BR />   뒤')), '앞\n뒤');
});

test('표 셀 안의 하이라이트(== 및 =)를 파싱하고 수식은 건드리지 않는다', () => {
  const table = parse(
    '| 항목 | 설명 |\n|---|---|\n| ==핵심== | =단일= 값 |',
  ).find((b) => b.type === 'table');
  assert.equal(table.rows[1][0][0].type, 'highlight');
  assert.equal(table.rows[1][1][0].type, 'highlight');
  assert.equal(text(table.rows[1][1]), '단일 값');
  assert.equal(parseInline('a = 1, b = 2')[0].type, 'text');
  assert.equal(parseInline('x=1 y=2').length, 1);
});

test('웹 강조와 이미지 및 교회 내부 링크를 파싱한다', () => {
  assert.equal(parseInline('==*강조*==')[0].children[0].type, 'emphasis');
  assert.equal(parseInline('==*강조*==')[0].type, 'highlight');
  assert.deepEqual(parseInline('![로고](/logo.png)')[0], {
    type: 'image',
    alt: '로고',
    url: 'https://www.reformedchurch.or.kr/logo.png',
  });
});

test('only safe web links activate; unknown cards and HTML remain literal', () => {
  for (const value of [
    'javascript:alert(1)',
    'data:text/html,test',
    'file:///tmp/a',
    '//example.test',
    '/\\untrusted.test',
    'https://u:p@example.test',
    'https://',
  ])
    assert.equal(answerLinkUrl(value), undefined);
  assert.equal(
    answerLinkUrl('https://example.test/a?b=1#c'),
    'https://example.test/a?b=1#c',
  );
  for (const value of [
    '[CHANNEL_CARD](youtube)',
    '[PASTOR_PROFILE_DETAIL](open)',
    '![그림](file:///tmp/a.png)',
    '<script>[x]</script>',
    '[위험](javascript:alert(1))',
  ]) {
    assert.equal(text(parseInline(value)), value);
    assert.ok(!parseInline(value).some((n) => n.type === 'link'));
  }
});

test('every streaming prefix is renderable, incomplete syntax stays visible and reset clears it', () => {
  for (let i = 0; i <= content.length; i++)
    assert.doesNotThrow(() => parse(content.slice(0, i)));
  for (const value of [
    '**미완성',
    '[1',
    '[1](',
    '[설명](https://',
    '`한글',
    '| 머리 | 값 |',
    '<br',
  ])
    assert.equal(text(parse(value)[0].content), value);
  const complete = parse(content);
  assert.deepEqual(parse(''), []);
  assert.deepEqual(parse('새 답변'), [
    { type: 'paragraph', content: [{ type: 'text', text: '새 답변' }] },
  ]);
  assert.deepEqual(parse(content), complete);
  assert.deepEqual(parse(content.replaceAll('\n', '\r\n')), complete);
});

test('long answers and deeply indented input keep the ending without recursion overflow', () => {
  const long = '한글 🙏 '.repeat(12000) + '\n마지막';
  assert.equal(text(parse(long).at(-1).content), '마지막');
  const nested = Array.from(
    { length: 150 },
    (_, i) => `${'  '.repeat(i)}- 항목 ${i}`,
  ).join('\n');
  assert.doesNotThrow(() => parse(nested));
  assert.match(JSON.stringify(parse(nested)), /항목 149/);
});

test('웹처럼 빈 줄을 사이에 둔 인용문에 강조와 출처를 유지한다', () => {
  const blocks = parse('> ==핵심== [1]\n\n> 다음 인용\n\n본문');
  assert.deepEqual(
    blocks.map((block) => block.type),
    ['quote', 'paragraph'],
  );
  assert.equal(blocks[0].lines.length, 2);
  assert.equal(blocks[0].lines[0][0].type, 'highlight');
  assert.deepEqual(blocks[0].lines[0].at(-1).numbers, [1]);
});
