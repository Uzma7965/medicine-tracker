import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync(new URL('../src/db/database.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

for (const [method, count, key] of [['listMedicines', 1000, 'id'], ['listLogs', 1205, 'medicine_id']]) {
  test(method + ' reads every page with a stable tie breaker', async () => {
    const records = Array.from({ length: count }, (_, id) => ({ id }));
    const ranges = [];
    const supabase = {
      from() {
        return {
          select() { return this; },
          order(column) { this.last = column; return this; },
          range(start, end) {
            assert.equal(this.last, key);
            assert.equal(start, ranges.length * 500);
            assert.equal(end, start + 499);
            ranges.push(start);
            return { throwOnError: async () => ({ data: records.slice(start, end + 1) }) };
          },
        };
      },
    };
    const db = {};
    runInNewContext(code, { exports: db, require: () => ({ supabase }) });
    assert.deepEqual(Array.from(await db[method]()), records);
    assert.deepEqual(ranges, [0, 500, 1000]);
  });
}
