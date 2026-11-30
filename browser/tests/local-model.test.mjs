import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalModel } from '../local-model.mjs';
import { Dictation } from '../voice.mjs';
const key = 'synthetic_test_token_not_a_real_secret_123456';
test('local transport remains same origin; ignores model catalogue destinations and strips provider controls', async () => {
  const calls = [];
  const client = new LocalModel('https://pea.example', async (url, options) => {
    calls.push([url, options]);
    return new Response(
      url.endsWith('models')
        ? JSON.stringify({
            data: [
              { id: 'tiny:test', url: 'https://evil.example' },
              { id: 'bad model' },
              { id: 'tiny:test' },
            ],
          })
        : 'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\ndata: [DONE]\n\n',
      { status: 200 },
    );
  });
  const models = await client.catalogue(key);
  assert.equal(models.length, 1);
  assert.equal(models[0].wireID, 'tiny:test');
  let reply = '';
  await client.stream(
    key,
    { model: 'tiny:test', stream: true, provider: { only: ['cloud'] } },
    (s) => (reply += s),
  );
  assert.equal(reply, 'Hello');
  assert.ok(
    calls.every(
      ([url, o]) =>
        url.startsWith('https://pea.example/v1/') && o.redirect === 'error' && o.credentials === 'omit',
    ),
  );
  assert.ok(!('provider' in JSON.parse(calls[1][1].body)));
});
test('local transport refuses foreign origins, routes, malformed tokens and 429 without fallback', async () => {
  assert.throws(() => new LocalModel('https://user:pw@pea.example'));
  assert.throws(() => new LocalModel('https://pea.example/other'));
  let count = 0;
  const client = new LocalModel('https://pea.example', async () => {
    count++;
    return new Response('', { status: 429 });
  });
  await assert.rejects(client.request('/arbitrary', key));
  await assert.rejects(client.request('/v1/models', 'bad'));
  assert.equal(count, 0);
  await assert.rejects(client.catalogue(key), /busy/);
  assert.equal(count, 1);
});
test('a token the server accepts connects with no models when its model machine is not answering', async () => {
  const asked = [];
  // answers: { path: [status, body] }
  const server = (answers) =>
    new LocalModel('https://pea.example', async (url, options) => {
      asked.push([new URL(url).pathname, options.method, options.headers.Authorization]);
      const [status, body] = answers[new URL(url).pathname];
      return new Response(body, { status });
    });
  const down = '{"error":"Local model server unavailable or invalid model list. No cloud fallback."}';

  // The model machine is down and the token is right: connected, nothing to choose.
  assert.deepEqual(
    await server({ '/v1/models': [502, down], '/v1/reminders': [200, '{"available": false}'] }).connect(key),
    [],
  );
  assert.deepEqual(asked, [
    ['/v1/models', 'GET', 'Bearer ' + key],
    ['/v1/reminders', 'GET', 'Bearer ' + key],
  ]);
  // A list with nothing usable in it is treated the same way.
  assert.deepEqual(
    await server({ '/v1/models': [200, '{"data":[]}'], '/v1/reminders': [200, '{"available":true}'] }).connect(key),
    [],
  );
  // With a model answering, nothing more is asked.
  asked.length = 0;
  const models = await server({ '/v1/models': [200, '{"data":[{"id":"synthetic-model"}]}'] }).connect(key);
  assert.deepEqual(models.map((m) => m.id), ['local:synthetic-model']);
  assert.equal(asked.length, 1);

  // A wrong token is still refused, whichever answer says so.
  await assert.rejects(server({ '/v1/models': [401, ''] }).connect(key), (e) => e.rejected === true);
  await assert.rejects(
    server({ '/v1/models': [502, down], '/v1/reminders': [401, ''] }).connect(key),
    (e) => e.rejected === true && /token rejected/.test(e.message),
  );
  // A 502 from something that is not this server (a proxy in front of a stopped one) connects nothing.
  for (const second of [[502, 'Bad Gateway'], [404, ''], [200, '<html>'], [200, '{"available":"yes"}'], [200, '{}']])
    await assert.rejects(
      server({ '/v1/models': [502, 'Bad Gateway'], '/v1/reminders': second }).connect(key),
      (e) => !e.rejected && /Local model unavailable/.test(e.message),
    );
  // A busy server or one without the gateway is not mistaken for a server with no model.
  asked.length = 0;
  await assert.rejects(server({ '/v1/models': [429, ''] }).connect(key), /busy/);
  await assert.rejects(server({ '/v1/models': [404, ''] }).connect(key), /gateway first/);
  assert.equal(asked.length, 2);
});
class FakeSpeech {
  static instances = [];
  constructor() {
    FakeSpeech.instances.push(this);
  }
  start() {
    this.started = true;
  }
  abort() {
    this.aborted = true;
    this.onend?.();
  }
}
test('dictation never delivers stale audio across stop/profile changes or auto restarts', () => {
  const texts = [];
  const voice = new Dictation({
    Recognition: FakeSpeech,
    onText: (target, text) => texts.push([target, text]),
  });
  voice.start('personal');
  const old = voice.active;
  voice.stop();
  old.onresult({ results: [[{ transcript: 'private' }]] });
  assert.deepEqual(texts, []);
  assert.equal(voice.active, null);
  voice.start('work');
  const current = voice.active;
  current.onresult({ results: [[{ transcript: 'new draft' }]] });
  assert.deepEqual(texts, [['work', 'new draft']]);
  current.onend();
  assert.equal(voice.active, null);
  assert.equal(current.started, true);
});
test('missing recognition and permission failures stay stopped', () => {
  let errors = 0;
  const voice = new Dictation({ onText: () => assert.fail(), onError: () => errors++ });
  assert.equal(voice.start('draft'), false);
  assert.equal(errors, 1);
  class Denied extends FakeSpeech {
    start() {
      throw new Error();
    }
  }
  voice.Recognition = Denied;
  assert.equal(voice.start('draft'), false);
  assert.equal(voice.active, null);
  assert.equal(errors, 2);
});
import { parseConfiguration } from '../shared-config.mjs';
test('portable config is profile-bound and contains choices rather than credentials/grants/endpoints', () => {
  const value = {
    schema: 'pea-config-v1',
    profile: 'personal',
    models: {
      chat: { provider: 'local', id: 'tiny:test' },
      collaboration: { provider: 'openRouter', id: 'sample/model' },
    },
  };
  assert.deepEqual(parseConfiguration(JSON.stringify(value), 'personal'), value);
  for (const invalid of [
    { ...value, key: 'a private key' },
    { ...value, profile: 'work' },
    { ...value, models: { chat: { provider: 'local', id: 'test', endpoint: 'https://evil.example' } } },
    { ...value, models: { image: { provider: 'local', id: 'test' } } },
    { ...value, schema: 'future' },
  ])
    assert.throws(() => parseConfiguration(JSON.stringify(invalid), 'personal'));
});

test('reminders go only to this gateway, with the token, as an exact list', async () => {
  const calls = [];
  let answer = '{"available":true,"scheduled":1}';
  const key = 'k'.repeat(43);
  const client = new LocalModel('https://pea.example', async (url, options) => {
    calls.push({ url, options });
    return new Response(answer, { status: 200 });
  });
  assert.deepEqual(await client.reminders(key), { available: true, scheduled: 0 + 1 });
  assert.equal(calls[0].url, 'https://pea.example/v1/reminders');
  assert.equal(calls[0].options.method, 'GET');
  assert.equal(calls[0].options.body, undefined);
  assert.equal(calls[0].options.headers.Authorization, 'Bearer ' + key);
  assert.equal(calls[0].options.credentials, 'omit');
  const list = [{ id: 'a-1', title: 'Synthetic reminder', due: 1_900_000_000_000 }];
  await client.reminders(key, list);
  assert.equal(calls[1].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[1].options.body), { reminders: list });
  await client.reminders(key, []);
  assert.deepEqual(
    JSON.parse(calls[2].options.body),
    { reminders: [] },
    'an empty list is still sent, to withdraw',
  );
  for (const text of [
    '{"available":false}',
    '{"available":"yes","scheduled":"3"}',
    'not json',
    '[]',
    'null',
  ]) {
    answer = text;
    assert.deepEqual(await client.reminders(key), { available: false, scheduled: 0 }, text);
  }
  await assert.rejects(client.reminders('short'), /connection token/);
  const refused = new LocalModel('https://pea.example', async () => new Response('{}', { status: 404 }));
  await assert.rejects(refused.reminders(key), /gateway/);
});
