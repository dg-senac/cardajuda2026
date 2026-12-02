import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

async function loadClient() {
  const result = await build({ entryPoints: ['mobile/client.ts'], bundle: true, write: false, platform: 'node', format: 'esm' });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}

test('logout limpa token local mesmo se a rede falhar', async () => {
  const { createConnectedClient } = await loadClient();
  const original = globalThis.fetch;
  const headers = [];
  globalThis.fetch = async (_url, init) => {
    headers.push(init.headers);
    const { op } = JSON.parse(init.body);
    if (op === 'logout') throw new Error('offline');
    return new Response(JSON.stringify(op === 'login' ? { result: {}, token: 'test-token' } : { result: {} }), { status: 200 });
  };
  try {
    const client = createConnectedClient('https://example.supabase.co');
    await client.call('login');
    await assert.rejects(client.call('logout'), /Sem conexão/);
    await client.call('login');
    assert.equal(headers[1].Authorization, 'Bearer test-token');
    assert.equal(headers[2].Authorization, undefined);
  } finally {
    globalThis.fetch = original;
  }
});
