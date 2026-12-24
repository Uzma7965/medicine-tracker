import assert from 'node:assert/strict';
import test from 'node:test';
import {plan} from '../src/reminders/plan.ts';
const med = {id:1,name:'Example',dose:'example',scheduled_dates:['2026-12-25'],time:'01:30'};
const now = Date.parse('2026-12-24T19:00');
test('snoozing a due dose survives midnight and stops on logging or expiry',()=>{
  const daily={...med,time:'23:59',scheduled_dates:null};
  const start=Date.parse('2026-12-24T23:59');
  for(const minutes of [5,10,15]){
    const at=start+minutes*60000;
    const snoozes={'1/2026-12-24/23:59':at};
    const pending=(logs,when)=>plan([daily],logs,2,when,snoozes).filter(i=>i.id.startsWith('dose-snooze'));
    assert.equal(pending([],start+120000)[0].at,at);
    assert.equal(pending([],at).length,0);
    for(const status of ['Taken','Skipped']) assert.equal(pending([{...daily,day:'2026-12-24',status}],start).length,0);
  }
});
test('early reminders cross midnight, preserving the selected dose date',()=>{
  for (const lead of [2,3]) {
    const items=plan([med],[],lead,now);
    assert.deepEqual(items.map(i=>i.at),[Date.parse('2026-12-24T'+(25-lead)+':30'),Date.parse('2026-12-25T01:30')]);
  }
});
test('no past reminders, already recorded doses, or removed medicines',()=>{
  assert.equal(plan([med],[],2,Date.parse('2026-12-25T00:00')).length,1);
  assert.equal(plan([med],[],0,now).length,1);
  for (const status of ['Taken','Skipped']) assert.equal(plan([med],[{...med,status,day:'2026-12-25'}],2,now).length,0);
  assert.equal(plan([],[],2,now).length,0);
  assert.equal(plan([med],[],3,Date.parse('2026-12-26T00:00')).length,0);
});
test('daily and multi-date schedules are ordered and bounded',()=>{
  assert.equal(plan([{...med,scheduled_dates:null}],[],3,now).length,60);
  const events=plan([{...med,scheduled_dates:['2026-12-27','2026-12-25']}],[],3,now);
  assert.equal(events.length,4);
  assert.ok(events.every((e,i)=>!i || events[i-1].at<e.at));
});
