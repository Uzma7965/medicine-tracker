import test from 'node:test';
import assert from 'node:assert/strict';
import {clockTime, weekIndex, doseReport} from '../src/report.ts';

test('clock formats midnight, noon and afternoon',()=>{
  assert.equal(clockTime('00:00',false),'12:00 AM');
  assert.equal(clockTime('12:30',false),'12:30 PM');
  assert.equal(clockTime('14:30',true),'14:30');
});
test('Sunday can start or end a week',()=>{
  assert.equal(weekIndex(0,true),6);
  assert.equal(weekIndex(0,false),0);
  assert.equal(weekIndex(1,true),0);
});
test('report includes both endpoints, excluding future and older logs',()=>{
  const logs=['2025-12-25','2025-12-26','2026-01-01','2026-01-02'].map((day,i)=>({day,time:'14:30',status:i===1?'Skipped':'Taken'}));
  const r=doseReport(logs,'2026-01-01',7,false);
  assert.equal(r.taken,1);
  assert.equal(r.skipped,1);
  assert.match(r.text,/2:30 PM/);
  assert.equal(doseReport(logs,'2026-01-01',30,true).taken,2);
});
