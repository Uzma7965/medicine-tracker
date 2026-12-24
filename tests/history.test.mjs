import assert from 'node:assert/strict';
import test from 'node:test';
import { historyRows } from '../src/history.ts';

const today = '2026-12-23';
const meds = [1,2,3,4,5].map(id => ({id, time:'10:00', name:'Example', dose:'test'}));
const logs = meds.slice(0,3).map(m => ({...m, day:today, status:m.id === 3 ? 'Skipped' : 'Taken'}));
test('five reminders appear once with three logged doses', () => {
  const all = historyRows(meds,logs,today,'All');
  assert.deepEqual(all.map(row=>row.status),['Pending','Pending','Taken','Taken','Skipped']);
  assert.equal(new Set(all.map(row=>row.id)).size,5);
  assert.deepEqual(historyRows(meds,logs,today,'Taken'),logs.slice(0,2));
  assert.deepEqual(historyRows(meds,logs,today,'Skipped'),logs.slice(2));
});
test('selected dates, deleted medicine snapshots, and undo', () => {
  const selected = [{...meds[0],scheduled_dates:['2026-12-22',today,'2026-12-24']}];
  assert.deepEqual(historyRows(selected,logs,today,'All').map(r=>r.status),['Scheduled','Unmarked','Taken','Taken','Skipped']);
  assert.equal(historyRows(selected,[],today,'All')[0].status,'Pending');
});
