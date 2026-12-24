import assert from 'node:assert/strict';
import test from 'node:test';
import {validate, display, dailyQuote, tips} from '../src/health.ts';
import {readFileSync} from 'node:fs';
const topics=JSON.parse(readFileSync(new URL('../src/topics.json',import.meta.url),'utf8'));

const today='2026-12-23';
test('only appointments allow future dates',()=>{
  assert.ok(validate('Weight','60','2026-12-24',today));
  assert.equal(validate('Appointment','Visit','2026-12-24',today),'');
  assert.ok(validate('Appointment','Visit','2027-02-29',today));
});
test('tracker input and units',()=>{
  assert.ok(validate('Blood pressure','120',today,today));
  assert.equal(validate('Blood pressure','120/80',today,today),'');
  for (const value of ['0','-10','xyz','']) assert.ok(validate('Water',value,today,today));
  assert.equal(display({kind:'Weight',value:'64.5'}),'64.5 kg');
});
test('public library has seven categories and unique MedlinePlus links',()=>{
  assert.equal(new Set(topics.map(t=>t.topic)).size,7);
  assert.equal(new Set(topics.map(t=>t.url)).size,topics.length);
  for(const item of topics) assert.equal(new URL(item.url).origin,'https://medlineplus.gov');
});

test('daily quotes rotate locally and cycle without repeats',()=>{
  const cycle=tips.map((_,i)=>dailyQuote(today,i));
  assert.equal(new Set(cycle).size,tips.length);
  assert.equal(dailyQuote(today,tips.length),cycle[0]);
  assert.equal(dailyQuote('2026-12-24'),cycle[1]);
  assert.notEqual(dailyQuote('2026-12-31'),dailyQuote('2027-01-01'));
});
