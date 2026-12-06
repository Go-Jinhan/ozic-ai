const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const root = process.env.OZIC_TEST_BUILD_DIR;
const { ChatHistoryStore } = require(
  join(root, 'features/chat/recovery/store.js'),
);
const { readHistory } = require(
  join(root, 'features/chat/recovery/history.js'),
);
const { createSnapshotStorage } = require(
  join(root, 'lib/storage/snapshotStorage.js'),
);

const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function memory(raw = null) {
  return {
    raw,
    writes: [],
    async read() {
      return this.raw;
    },
    async write(value) {
      this.writes.push(value);
      this.raw = value;
    },
  };
}
function setup(storage = memory()) {
  let id = 0;
  let time = 1000;
  const requests = [];
  const store = new ChatHistoryStore(
    (request) => {
      const pending = deferred();
      requests.push({ ...request, ...pending });
      return pending.promise;
    },
    storage,
    () => `fixture-${++id}`,
    () => ++time,
    10000,
  );
  return { store, storage, requests };
}
const source = {
  title: '자료',
  source: 'YOUTUBE',
  url: 'https://youtube.com/watch?v=test',
  category: null,
  startTime: 12.5,
  endTime: null,
  similarity: 0.9,
};
function finish(request, answer = '완료된 답변') {
  request.onEvent({ type: 'sources', items: [source] });
  request.onEvent({ type: 'delta', text: answer });
  request.onEvent({ type: 'notebook', id: 'fixture-notebook' });
  request.onEvent({ type: 'done' });
  request.resolve();
}

test('delayed initial read blocks sends and writes, restores without an AI request', async () => {
  const original = setup();
  await original.store.load();
  original.store.send('원래 질문');
  finish(original.requests[0]);
  await original.store.flush();
  const pending = deferred();
  const storage = memory(original.storage.raw);
  storage.read = () => pending.promise;
  const { store, requests } = setup(storage);
  const loading = store.load();
  assert.equal(store.send('먼저 보내면 안 됨'), false);
  assert.equal(store.newConversation(), false);
  store.suspend();
  assert.equal(storage.writes.length, 0);
  pending.resolve(storage.raw);
  await loading;
  assert.equal(store.getSnapshot().loadStatus, 'ready');
  assert.equal(store.getSnapshot().turns[0].answer, '완료된 답변');
  assert.deepEqual(store.getSnapshot().turns[0].sources, [source]);
  assert.equal(requests.length, 0);
  assert.equal(storage.writes.length, 0);
});

test('new conversation preserves history; reopening restores age, IDs, context and selection', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.setAge('youth');
  store.send('첫 번째 질문');
  finish(requests[0]);
  await store.flush();
  const first = store.getSnapshot().selectedConversationId;
  const firstTurn = store.getSnapshot().turns[0].id;
  store.newConversation();
  store.setAge('general');
  store.send('두 번째 질문');
  finish(requests[1]);
  await store.flush();
  assert.equal(requests[1].messages.length, 1);
  assert.equal(
    store.getSnapshot().conversations.filter((item) => item.turns.length)
      .length,
    2,
  );
  assert.equal(store.openConversation(first), true);
  assert.equal(store.getSnapshot().age, 'youth');
  assert.equal(store.getSnapshot().turns[0].id, firstTurn);
  store.send('이어서 질문');
  assert.equal(requests[2].messages[0].content, '첫 번째 질문');
  assert.equal(requests[2].sessionId, requests[0].sessionId);
  assert.notEqual(requests[1].sessionId, requests[0].sessionId);
  store.stop();
  await store.flush();
  const restored = setup(memory(storage.raw));
  await restored.store.load();
  assert.equal(restored.store.getSnapshot().selectedConversationId, first);
  assert.equal(restored.store.getSnapshot().age, 'youth');
  assert.equal(restored.store.getSnapshot().turns[1].status, 'cancelled');
  assert.equal(restored.requests.length, 0);
});

test('복원한 부분 답변은 중단 상태를 보존하고 웹처럼 다음 질문의 문맥에 포함된다', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.send('중단될 질문');
  requests[0].onEvent({ type: 'delta', text: '일부 🙏' });
  requests[0].onEvent({ type: 'sources', items: [source] });
  await store.flush();
  const restored = setup(memory(storage.raw));
  await restored.store.load();
  const turn = restored.store.getSnapshot().turns[0];
  assert.equal(turn.status, 'interrupted');
  assert.equal(turn.answer, '일부 🙏');
  assert.deepEqual(turn.sources, [source]);
  assert.equal(restored.requests.length, 0);
  restored.store.send('새 질문');
  assert.deepEqual(
    restored.requests[0].messages.map((m) => m.content),
    ['중단될 질문', '일부 🙏', '새 질문'],
  );
  restored.store.suspend();
  store.suspend();
  await Promise.all([store.flush(), restored.store.flush()]);
});

test('delete while a stale write is pending waits for the tombstone and ignores late events', async () => {
  const gate = deferred();
  const storage = memory();
  let calls = 0;
  storage.write = async function (value) {
    this.writes.push(value);
    if (++calls === 1) await gate.promise;
    this.raw = value;
  };
  const { store, requests } = setup(storage);
  await store.load();
  store.send('지울 질문');
  requests[0].onEvent({ type: 'delta', text: '지울 답변' });
  const oldWrite = store.flush();
  const deletion = store.deleteAll();
  assert.equal(store.getSnapshot().deleting, true);
  assert.equal(store.send('삭제 중 질문'), false);
  requests[0].onEvent({ type: 'delta', text: '늦은 답변' });
  requests[0].onEvent({ type: 'done' });
  requests[0].resolve();
  gate.resolve();
  assert.equal(await deletion, true);
  await oldWrite;
  assert.equal(store.getSnapshot().turns.length, 0);
  assert.ok(!storage.raw.includes('지울 질문'));
  assert.ok(!storage.raw.includes('늦은 답변'));
  assert.equal(storage.writes.length, 2);
  const restored = setup(memory(storage.raw));
  await restored.store.load();
  assert.equal(restored.store.getSnapshot().turns.length, 0);
});

test('individual deletion keeps other history and prevents old request events from changing it', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.send('보관할 질문');
  finish(requests[0]);
  const kept = store.getSnapshot().selectedConversationId;
  store.newConversation();
  store.send('삭제할 질문');
  const removed = store.getSnapshot().selectedConversationId;
  requests[1].onEvent({ type: 'delta', text: '부분' });
  assert.equal(await store.deleteConversation(removed), true);
  requests[1].onEvent({ type: 'delta', text: '늦게 온 부분' });
  requests[1].reject(new Error('late failure'));
  await tick();
  assert.equal(store.getSnapshot().selectedConversationId, kept);
  assert.equal(store.getSnapshot().turns[0].answer, '완료된 답변');
  assert.ok(!storage.raw.includes('삭제할 질문'));
  assert.equal(readHistory(storage.raw).kind, 'ready');
});

test('a change during write settlement is included before flush resolves', async () => {
  const storage = memory();
  const { store } = setup(storage);
  let mutate = true;
  storage.write = async function (value) {
    this.writes.push(value);
    this.raw = value;
    if (mutate) {
      mutate = false;
      queueMicrotask(() => queueMicrotask(() => store.newConversation()));
    }
  };
  await store.load();
  store.setAge('youth');
  assert.equal(await store.flush(), true);
  assert.equal(
    JSON.parse(storage.raw).selectedConversationId,
    store.getSnapshot().selectedConversationId,
  );
  assert.equal(storage.writes.length, 2);
});

test('write failure retains memory; retry persists the latest revision including deletions', async () => {
  const storage = memory();
  let fail = true;
  storage.write = async function (value) {
    if (fail) throw new Error('disk full');
    this.raw = value;
  };
  const { store, requests } = setup(storage);
  await store.load();
  store.send('원래 질문');
  finish(requests[0]);
  assert.equal(await store.flush(), false);
  assert.equal(store.getSnapshot().saveError, true);
  assert.equal(store.getSnapshot().turns[0].answer, '완료된 답변');
  assert.equal(await store.deleteAll(), false);
  fail = false;
  assert.equal(await store.flush(), true);
  assert.equal(store.getSnapshot().saveError, false);
  assert.ok(!storage.raw.includes('원래 질문'));
});

test('corrupt, future and failed reads preserve storage until explicit reset or successful retry', async () => {
  for (const [raw, expected] of [
    ['{bad', 'corrupt'],
    ['{"schemaVersion":9}', 'unsupported'],
  ]) {
    const { store, storage } = setup(memory(raw));
    await store.load();
    assert.equal(store.getSnapshot().loadStatus, expected);
    assert.equal(store.send('질문'), false);
    assert.equal(await store.flush(), false);
    assert.equal(storage.raw, raw);
    assert.equal(await store.deleteAll(), true);
    assert.equal(readHistory(storage.raw).kind, 'ready');
  }
  const storage = memory();
  let fail = true;
  storage.read = async () => {
    if (fail) throw new Error('read failed');
    return null;
  };
  const { store } = setup(storage);
  await store.load();
  assert.equal(store.getSnapshot().loadStatus, 'read-error');
  assert.equal(storage.writes.length, 0);
  fail = false;
  await store.load();
  assert.equal(store.getSnapshot().loadStatus, 'ready');
});

test('reset and done-less EOF persist partial data without a completed answer', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.send('검증 질문');
  requests[0].onEvent({ type: 'delta', text: '이전 본문' });
  requests[0].onEvent({ type: 'reset' });
  requests[0].onEvent({ type: 'delta', text: '새 부분 본문' });
  requests[0].resolve();
  await tick();
  await store.flush();
  const saved = readHistory(storage.raw).history.conversations[0].turns[0];
  assert.equal(saved.status, 'interrupted');
  assert.equal(saved.answer, '새 부분 본문');
});

function fakeFiles() {
  const data = new Map();
  return {
    data,
    failWrite: false,
    failMove: false,
    failRemove: false,
    async list() {
      return [...data.keys()];
    },
    async read(name) {
      if (!data.has(name)) throw new Error('missing');
      return data.get(name);
    },
    async write(name, value) {
      if (this.failWrite) {
        data.set(name, 'partial');
        throw new Error('disk full');
      }
      data.set(name, value);
    },
    async move(from, to) {
      if (this.failMove) throw new Error('move failed');
      assert.ok(!data.has(to));
      data.set(to, data.get(from));
      data.delete(from);
    },
    async remove(name) {
      if (this.failRemove) throw new Error('remove failed');
      data.delete(name);
    },
  };
}
test('file commits survive partial writes and failed renames; latest corrupt commit never revives deleted history', async () => {
  const files = fakeFiles();
  const storage = createSnapshotStorage(files);
  await storage.write('original');
  files.failWrite = true;
  await assert.rejects(storage.write('new'));
  assert.equal(await storage.read(), 'original');
  files.failWrite = false;
  files.failMove = true;
  await assert.rejects(storage.write('new'));
  assert.equal(await storage.read(), 'original');
  files.failMove = false;
  await storage.write('deleted');
  assert.equal(await storage.read(), 'deleted');
  assert.equal(files.data.size, 1);
  files.data.set('history-3.json', '{corrupt');
  assert.equal(await storage.read(), '{corrupt');
});

test('deletion cleanup errors are reported; retry removes old copies and abandoned temp files', async () => {
  const files = fakeFiles();
  const storage = createSnapshotStorage(files);
  await storage.write('private history');
  files.failRemove = true;
  await assert.rejects(storage.write('empty'));
  assert.equal(await storage.read(), 'empty');
  assert.ok([...files.data.values()].includes('private history'));
  files.failRemove = false;
  files.data.set('history-8.json.tmp', 'partial');
  await storage.write('empty');
  assert.deepEqual([...files.data.values()], ['empty']);
});

test('사진 원본과 URI는 저장하지 않고 질문과 답변을 복원한다', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.send('사진 질문', 'general', {
    data: 'image-secret',
    mimeType: 'image/png',
    uri: 'private-uri',
  });
  finish(requests[0]);
  await store.flush();
  assert.doesNotMatch(storage.raw, /image-secret|private-uri/);
  const restored = setup(memory(storage.raw));
  await restored.store.load();
  assert.equal(restored.store.getSnapshot().turns[0].question, '사진 질문');
});

test('임시 대화를 열거나 중단해도 마지막 일반 대화가 복원된다', async () => {
  const { store, requests, storage } = setup();
  await store.load();
  store.send('저장할 질문');
  finish(requests[0]);
  await store.flush();
  store.newConversation(true);
  store.send('저장하지 않을 질문');
  finish(requests[1]);
  store.suspend();
  await store.flush();
  assert.equal(store.getSnapshot().privateMode, true);
  assert.doesNotMatch(storage.raw, /저장하지 않을 질문/);
  const restored = setup(memory(storage.raw));
  await restored.store.load();
  assert.equal(restored.store.getSnapshot().turns[0].question, '저장할 질문');
});
