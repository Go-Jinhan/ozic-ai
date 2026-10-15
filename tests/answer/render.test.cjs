const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const Module = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { content, sources } = require('./fixture.cjs');
const root = process.env.OZIC_ANSWER_TEST_BUILD_DIR;
assert.ok(root, 'Run node tests/answer/run.mjs from the app root.');

// Executes the production React component with native host mocks, not a DOM
// port. Native layout, gestures and screen-reader behavior require device tests.
let recorded = [];
let scheme = 'light';
const host = (name) =>
  function NativeHost(props) {
    recorded.push({ name, props });
    return React.createElement(
      `mock-${name.toLowerCase()}`,
      null,
      props.children,
    );
  };
const native = {
  Text: host('Text'),
  View: host('View'),
  ScrollView: host('ScrollView'),
  StyleSheet: { create: (styles) => styles, hairlineWidth: 1 },
  useColorScheme: () => scheme,
};
const originalLoad = Module._load;
let AnswerMarkdown;
try {
  Module._load = function (name, ...args) {
    return name === 'react-native'
      ? native
      : originalLoad.call(this, name, ...args);
  };
  ({ AnswerMarkdown } = require(join(root, 'features/answer/index.js')));
} finally {
  Module._load = originalLoad;
}
const render = (props) => {
  recorded = [];
  return renderToStaticMarkup(React.createElement(AnswerMarkdown, props));
};
const flattenStyle = (style) =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

test('actual renderer exposes headings, horizontally scrollable tables and unclipped text', () => {
  const markup = render({ content, sources });
  assert.ok(markup.includes('답변 fixture 🙏'));
  assert.equal(
    recorded.filter(({ props }) => props.accessibilityRole === 'header').length,
    4,
  );
  const table = recorded.find(({ name }) => name === 'ScrollView');
  assert.equal(table.props.horizontal, true);
  assert.equal(table.props.nestedScrollEnabled, true);
  assert.match(table.props.accessibilityHint, /좌우/);
  for (const { props } of recorded.filter(({ name }) => name === 'Text')) {
    assert.equal(props.numberOfLines, undefined);
    assert.notEqual(props.allowFontScaling, false);
    assert.equal(flattenStyle(props.style).height, undefined);
  }
  assert.ok(
    recorded.some(
      ({ props }) => flattenStyle(props.style).textAlign === 'right',
    ),
  );
});

test('source taps use one-based original indexes; absent/invalid sources have no action', () => {
  const pressed = [];
  const fixtures = [
    sources[0],
    { title: 'invalid', url: 'javascript:alert(1)' },
    sources[1],
  ];
  render({
    content: '[3, 1], [3] [2] [0] [9]',
    sources: fixtures,
    onSourcePress: (n) => pressed.push(n),
  });
  const links = recorded.filter(
    ({ props }) => props.accessibilityRole === 'link',
  );
  assert.equal(links.length, 3);
  assert.equal(links[0].props.accessibilityLabel, '출처 3. 문서 fixture');
  assert.equal(links[1].props.accessibilityLabel, '출처 1. 영상 fixture');
  assert.deepEqual(pressed, []);
  links.forEach(({ props }) => props.onPress());
  assert.deepEqual(pressed, [3, 1, 3]);
  render({ content: '[1]', sources: fixtures });
  assert.ok(!recorded.some(({ props }) => props.onPress));
});

test('general links only invoke the supplied callback and cannot nest source actions', () => {
  const opened = [];
  render({
    content: '[열기](https://example.test/a?b=1#c) [위험](file:///tmp/a)',
    onLinkPress: (url) => opened.push(url),
  });
  const links = recorded.filter(
    ({ props }) => props.accessibilityRole === 'link',
  );
  assert.equal(links.length, 1);
  assert.deepEqual(opened, []);
  links[0].props.onPress();
  assert.deepEqual(opened, ['https://example.test/a?b=1#c']);
});

test('theme changes and empty/new answers do not retain prior content or citations', () => {
  scheme = 'dark';
  render({ content: '본문 [1]', sources });
  assert.ok(
    recorded.some(({ props }) => flattenStyle(props.style).color === '#FCFAF7'),
  );
  render({
    content: '다음',
    palette: {
      text: '#123456',
      secondary: '#123456',
      accent: '#123456',
      border: '#123456',
      background: '#123456',
      surface: '#123456',
    },
  });
  assert.ok(
    recorded.some(({ props }) => flattenStyle(props.style).color === '#123456'),
  );
  assert.equal(render({ content: '', sources }), '<mock-view></mock-view>');
  assert.equal(recorded.length, 1);
  scheme = 'light';
});

test('all streamed fixture prefixes execute the component without throwing', () => {
  for (let i = 0; i <= content.length; i++)
    assert.doesNotThrow(() =>
      render({ content: content.slice(0, i), sources }),
    );
});
