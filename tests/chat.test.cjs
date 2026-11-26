const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const root = process.env.OZIC_TEST_BUILD_DIR;
assert.ok(root, 'Use npm test.');
const { consumeNdjson, StreamInterruptedError } = require(
  join(root, 'lib/http/ndjson.js'),
);
const { streamChat } = require(join(root, 'features/chat/stream.js'));
const { parseOzicEvent, buildSourceLink, safeExternalUrl } = require(
  join(root, 'features/chat/protocol.js'),
);
const { prepareRequest } = require(join(root, 'features/chat/request.js'));
const { ChatSession } = require(join(root, 'features/chat/session.js'));
const source = {
  title: '테스트 자료',
  source: 'YOUTUBE',
  url: 'https://youtube.com/watch?v=test&t=8#part',
  category: null,
  startTime: 12.7,
  endTime: null,
  similarity: 0.8,
};
const tick = () => new Promise((resolve) => setImmediate(resolve));
const bytes = (text) => new TextEncoder().encode(text);
const lines = (events) =>
  events.map((event) => JSON.stringify(event)).join('\n');
function response(text, size = 7) {
  const data = bytes(text);
  return {
    ok: true,
    status: 200,
    body: new ReadableStream({
      start(c) {
        for (let i = 0; i < data.length; i += size)
          c.enqueue(data.slice(i, i + size));
        c.close();
      },
    }),
  };
}
const options = (onEvent = () => {}) => ({
  messages: [{ role: 'user', content: '질문' }],
  sessionId: 'test',
  signal: new AbortController().signal,
  onEvent,
});
const consume = (text, size = 7, onEvent) =>
  streamChat(
    'https://example.test',
    async () => response(text, size),
    options(onEvent),
  );
function controlled() {
  const requests = [];
  const session = new ChatSession(
    (props) =>
      new Promise((resolve, reject) =>
        requests.push({ ...props, resolve, reject }),
      ),
  );
  return { session, requests };
}

test('Korean/emoji at every UTF-8 boundary, CRLF, batched lines, final done without newline', async () => {
  const events = [
    { type: 'sources', items: [source] },
    { type: 'delta', text: '한글 🙏 답변' },
    { type: 'done' },
  ];
  for (const size of [1, 2, 3, 7, 4096]) {
    const actual = [];
    await consume(
      '\r\n' + lines(events).replaceAll('\n', '\r\n'),
      size,
      (event) => actual.push(event),
    );
    assert.deepEqual(actual, events);
  }
});
test('legacy/current notebooks and forward compatible unknown events', () => {
  assert.equal(parseOzicEvent({ type: 'notebook', id: 'a' }).id, 'a');
  assert.deepEqual(
    parseOzicEvent({ type: 'notebook', id: 'a', ids: ['a', 'b'] }).ids,
    ['a', 'b'],
  );
  assert.equal(parseOzicEvent({ type: 'future-event' }), null);
  for (const value of [
    null,
    { type: 'delta', text: 1 },
    { type: 'notebook', id: 'a', ids: [1] },
    { type: 'sources', items: [{ ...source, similarity: NaN }] },
  ])
    assert.throws(() => parseOzicEvent(value));
});
test('done is terminal and prevents subsequent deltas', async () => {
  const seen = [];
  await consume(
    lines([{ type: 'done' }, { type: 'delta', text: 'late' }]),
    4096,
    (event) => seen.push(event.type),
  );
  assert.deepEqual(seen, ['done']);
});
test('EOF retains partial output but is interrupted', async () => {
  const seen = [];
  await assert.rejects(
    consume(lines([{ type: 'delta', text: '부분 답변' }]), 1, (event) =>
      seen.push(event),
    ),
    StreamInterruptedError,
  );
  assert.equal(seen[0].text, '부분 답변');
});
test('invalid JSON, known malformed event and server errors cannot become completed', async () => {
  await assert.rejects(consume('{"type":"delta"\n'), /형식/);
  await assert.rejects(consume('{"type":"delta","text":1}\n'), /빠져/);
  const seen = [];
  await assert.rejects(
    consume(
      lines([{ type: 'error', message: '한도 초과' }, { type: 'done' }]),
      4096,
      (event) => seen.push(event),
    ),
    /한도/,
  );
  assert.deepEqual(seen, []);
});
test('callback exceptions propagate without being mistaken for parse failures', async () => {
  const body = response('{"type":"done"}').body;
  await assert.rejects(
    consumeNdjson(body.getReader(), new AbortController().signal, () => {
      throw new Error('callback failed');
    }),
    /callback failed/,
  );
  assert.equal(body.locked, false);
});
test('abort during a pending read and before a read cancels/unlocks the reader', async () => {
  for (const before of [true, false]) {
    let cancelled = false;
    const body = new ReadableStream({
      cancel() {
        cancelled = true;
      },
    });
    const controller = new AbortController();
    if (before) controller.abort();
    const pending = consumeNdjson(
      body.getReader(),
      controller.signal,
      () => true,
    );
    if (!before) controller.abort();
    await assert.rejects(pending, StreamInterruptedError);
    assert.equal(cancelled, true);
    assert.equal(body.locked, false);
  }
});
test('network and reader failures are interruptions; HTTP error responses fail', async () => {
  await assert.rejects(
    streamChat(
      'https://example.test',
      async () => {
        throw new Error('offline');
      },
      options(),
    ),
    StreamInterruptedError,
  );
  await assert.rejects(
    streamChat(
      'https://example.test',
      async () => ({
        ok: true,
        status: 200,
        body: new ReadableStream({
          start(c) {
            c.error(new Error('lost'));
          },
        }),
      }),
      options(),
    ),
    StreamInterruptedError,
  );
  for (const status of [413, 429, 503]) {
    await assert.rejects(
      streamChat(
        'https://example.test',
        async () => ({ ok: false, status, body: null }),
        options(),
      ),
    );
  }
});
test('wire request preserves path, roles and session header/body', async () => {
  let request;
  await streamChat(
    'https://example.test',
    async (url, init) => {
      request = { url, ...init };
      return response('{"type":"done"}');
    },
    options(),
  );
  assert.equal(request.url, 'https://example.test/ozic/chat');
  assert.equal(request.method, 'POST');
  assert.equal(request.headers['x-session-id'], 'test');
  assert.deepEqual(JSON.parse(request.body), {
    messages: [{ role: 'user', content: '질문' }],
    sessionId: 'test',
  });
});
test('request caps history, drops leading model, preserves tail and validates content', () => {
  const history = Array.from({ length: 15 }, (_, i) => ({
    role: i % 2 ? 'model' : 'user',
    content: String(i),
  }));
  const bounded = JSON.parse(prepareRequest(history, 'id'));
  assert.ok(bounded.messages.length <= 10);
  assert.equal(bounded.messages[0].role, 'user');
  const trimmed = JSON.parse(
    prepareRequest(
      [
        { role: 'user', content: 'q' },
        { role: 'model', content: '가'.repeat(30000) + 'TAIL' },
        { role: 'user', content: 'q2' },
      ],
      'id',
    ),
  );
  assert.equal(trimmed.messages[1].content.length, 20000);
  assert.ok(trimmed.messages[1].content.endsWith('TAIL'));
  assert.ok(bytes(JSON.stringify(trimmed)).length < 3 * 1024 * 1024);
  assert.throws(() => prepareRequest([], 'id'));
  assert.throws(() =>
    prepareRequest([{ role: 'user', content: 'x'.repeat(20001) }], 'id'),
  );
});
test('links preserve existing query/fragment, replace timestamp, reject unsafe schemes/credentials', () => {
  const url = new URL(buildSourceLink(source));
  assert.equal(url.searchParams.get('v'), 'test');
  assert.equal(url.searchParams.get('t'), '12');
  assert.equal(url.hash, '#part');
  for (const value of [
    'javascript:alert(1)',
    'file:///tmp/a',
    'https://user:pass@example.test',
  ])
    assert.throws(() => safeExternalUrl(value));
});
test('empty/oversized/duplicate questions cannot send, reset replaces partial output', () => {
  const { session, requests } = controlled();
  assert.equal(session.send('  '), false);
  assert.equal(session.send('x'.repeat(10001)), false);
  assert.equal(session.send('q'), true);
  assert.equal(session.send('duplicate'), false);
  requests[0].onEvent({ type: 'delta', text: 'old' });
  requests[0].onEvent({ type: 'notebook', id: 'a' });
  requests[0].onEvent({ type: 'reset' });
  requests[0].onEvent({ type: 'delta', text: 'new' });
  assert.equal(session.getSnapshot().turns[0].answer, 'new');
  assert.deepEqual(session.getSnapshot().turns[0].notebookIds, []);
  session.stop();
});
test('normal done completes while a transport return without done is interrupted', async () => {
  const { session, requests } = controlled();
  session.send('q');
  requests[0].onEvent({ type: 'delta', text: 'partial' });
  requests[0].resolve();
  await tick();
  assert.equal(session.getSnapshot().turns[0].status, 'interrupted');
  assert.equal(session.getSnapshot().turns[0].answer, 'partial');
  session.send('q2');
  requests[1].onEvent({ type: 'delta', text: 'answer' });
  requests[1].onEvent({ type: 'done' });
  requests[1].resolve();
  await tick();
  assert.equal(session.getSnapshot().turns[1].status, 'completed');
});
test('cancel/clear guards late events and failures from a previous request', async () => {
  const { session, requests } = controlled();
  session.send('old');
  requests[0].onEvent({ type: 'delta', text: 'partial' });
  session.stop();
  assert.equal(session.getSnapshot().turns[0].status, 'cancelled');
  assert.equal(requests[0].signal.aborted, true);
  session.clear();
  session.send('new');
  requests[0].onEvent({ type: 'delta', text: 'late' });
  requests[0].onEvent({ type: 'done' });
  requests[0].reject(new Error('late failure'));
  await tick();
  const current = session.getSnapshot();
  assert.equal(current.turns.length, 1);
  assert.equal(current.turns[0].answer, '');
  assert.equal(current.turns[0].status, 'streaming');
  assert.notEqual(requests[0].sessionId, requests[1].sessionId);
  session.stop();
});
test('only completed pairs enter subsequent context, interrupted pairs remain visible', () => {
  const { session, requests } = controlled();
  session.send('q1');
  requests[0].onEvent({ type: 'delta', text: 'a1' });
  requests[0].onEvent({ type: 'done' });
  session.send('q2');
  requests[1].onEvent({ type: 'delta', text: 'partial' });
  session.stop('interrupted');
  session.send('q3');
  assert.deepEqual(requests[2].messages, [
    { role: 'user', content: 'q1' },
    { role: 'model', content: 'a1' },
    { role: 'user', content: 'q3' },
  ]);
  assert.equal(session.getSnapshot().turns[1].status, 'interrupted');
  session.stop();
});

test('사진 질문에 JPEG 본문을 포함한다', () => {
  const image = { data: '/9j/AA==', mimeType: 'image/jpeg' };
  const body = JSON.parse(
    prepareRequest([{ role: 'user', content: '사진 설명' }], 'fixture', image),
  );
  assert.deepEqual(body.image, image);
});
