const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const root = process.env.OZIC_TEST_BUILD_DIR;
assert.ok(root, 'Use npm test.');
const { createClientErrorReporter } = require(
  join(root, 'lib/errors/clientErrorReporter.js'),
);

function setup(overrides = {}) {
  const calls = [];
  let time = 1_000_000;
  const reporter = createClientErrorReporter({
    getBaseUrl: () => 'https://api.example.test',
    fetcher: async (url, init) => {
      calls.push({ url, init });
    },
    disabled: false,
    platform: 'ios',
    appVersion: '1.2.3',
    now: () => time,
    ...overrides,
  });
  return { reporter, calls, advance: (ms) => (time += ms) };
}

test('POST /ozic/client-error로 정규화된 페이로드를 보낸다', () => {
  const { reporter, calls } = setup();
  assert.equal(
    reporter.report(new TypeError('boom'), { source: 'global', isFatal: true }),
    true,
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.example.test/ozic/client-error');
  assert.equal(calls[0].init.method, 'POST');
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.name, 'TypeError');
  assert.equal(body.message, 'boom');
  assert.equal(body.source, 'global');
  assert.equal(body.isFatal, true);
  assert.equal(body.platform, 'ios');
  assert.equal(body.appVersion, '1.2.3');
});

test('disabled(__DEV__)이면 전송하지 않는다', () => {
  const { reporter, calls } = setup({ disabled: true });
  assert.equal(reporter.report(new Error('x'), { source: 'global' }), false);
  assert.equal(calls.length, 0);
});

test('같은 오류는 창 안에서 중복 전송하지 않고 이후에는 허용한다', () => {
  const { reporter, calls, advance } = setup();
  reporter.report(new Error('dup'), { source: 'global' });
  assert.equal(reporter.report(new Error('dup'), { source: 'global' }), false);
  advance(61_000);
  assert.equal(reporter.report(new Error('dup'), { source: 'global' }), true);
  assert.equal(calls.length, 2);
});

test('세션당 최대 횟수를 넘기면 전송하지 않는다', () => {
  const { reporter, calls } = setup({ maxReports: 2 });
  for (let i = 0; i < 5; i += 1)
    reporter.report(new Error(`e${i}`), { source: 'global' });
  assert.equal(calls.length, 2);
});

test('Error가 아닌 값과 긴 메시지를 자른다', () => {
  const { reporter, calls } = setup();
  reporter.report({ code: 1 }, { source: 'unhandledrejection' });
  reporter.report(new Error('a'.repeat(5000)), { source: 'global' });
  assert.equal(JSON.parse(calls[0].init.body).message, '{"code":1}');
  assert.ok(JSON.parse(calls[1].init.body).message.length <= 501);
});

test('설정 누락·fetch 실패여도 throw하지 않는다', async () => {
  const missing = setup({
    getBaseUrl: () => {
      throw new Error('no url');
    },
  });
  assert.equal(
    missing.reporter.report(new Error('x'), { source: 'global' }),
    false,
  );
  const failing = setup({
    fetcher: async () => Promise.reject(new Error('net')),
  });
  assert.equal(
    failing.reporter.report(new Error('y'), { source: 'global' }),
    true,
  );
  await new Promise((resolve) => setImmediate(resolve));
});
