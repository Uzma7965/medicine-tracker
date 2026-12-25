import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../supabase/functions/delete-account/index.ts', import.meta.url), 'utf8');
const code = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test('account deletion requires a verified session, confirmation and matching password identity', async () => {
  let handle;
  const removed = [];
  function createClient() {
    return { auth: {
      getUser: async token => ({ data: { user: token === 'valid' ? { id: 'owner', email: 'example@example.org' } : null } }),
      signInWithPassword: async ({password}) => password === 'limited' ? {error:{status:429}}
        : password === 'offline' ? {error:{status:500}}
        : password === 'invalid' ? {error:{code:'invalid_credentials'}}
        : ({data:{user:{id:password === 'correct' ? 'owner' : 'other'}}}),
      admin: { deleteUser: async id => { removed.push(id); return { error:null }; } },
    } };
  }
  runInNewContext(code, { exports: {}, require: () => ({createClient}), Response,
    Deno: {env:{get:()=> 'local'}, serve: callback => {handle=callback;}} });
  async function invoke(token, password, confirmation) {
    const result = await handle(new Request('https://example.org', {
      method: 'POST', headers:{authorization:'Bearer '+token},
      body:JSON.stringify({password,confirmation,user_id:'other'}),
    }));
    return result.status;
  }
  assert.equal(await invoke('invalid','correct','DELETE'),401);
  assert.equal(await invoke('valid','correct',''),400);
  assert.equal(await invoke('valid','wrong','DELETE'),403);
  assert.equal(await invoke('valid','invalid','DELETE'),403);
  assert.equal(await invoke('valid','limited','DELETE'),429);
  assert.equal(await invoke('valid','offline','DELETE'),503);
  assert.deepEqual(removed,[]);
  assert.equal(await invoke('valid','correct','DELETE'),200);
  assert.deepEqual(removed,['owner']);
});
