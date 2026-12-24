import type { Medicine, DoseLog } from '../db/database';

export type Lead = 0 | 2 | 3;
export type Reminder = { id: string; at: number; early: Lead };

function key(date: Date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}

export type Snoozes = Record<string, number>;
export function plan(medicines: Medicine[], logs: DoseLog[], lead: Lead, now = Date.now(), snoozes: Snoozes = {}) {
  const done = new Set(logs.map(log => log.id + '/' + log.day));
  const days = Array.from({length: 64}, (_, i) => {
    const d = new Date(now);
    d.setHours(12,0,0,0);
    d.setDate(d.getDate()+i);
    return key(d);
  });
  const items: Reminder[] = [];
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  for (const med of medicines) {
    for (const day of med.scheduled_dates ?? [key(yesterday), ...days]) {
      if (done.has(med.id + '/' + day)) continue;
      const dose = new Date(day + 'T' + med.time).getTime();
      const snooze = snoozes[med.id + '/' + day + '/' + med.time];
      if (snooze > now && dose <= now) {
        items.push({ id: 'dose-snooze-' + med.id + '-' + snooze, at: snooze, early: 0 });
        continue;
      }
      const add = (early: Lead) => {
        const at = dose - early * 3600000;
        if (at > now) items.push({id: 'dose-' + med.id + '-' + at + '-' + early, at, early});
      };
      add(0);
      if (lead) add(lead);
    }
  }
  return items.sort((a,b) => a.at - b.at).slice(0,60);
}

export function message(early: Lead) {
  return early ? 'Your medicine is scheduled in ' + early + ' hours.' : 'Medicine time. Check your schedule.';
}
