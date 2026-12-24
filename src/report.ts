import type { DoseLog } from './db/database';

export function clockTime(time: string, military: boolean) {
  const [hour, min] = time.split(':').map(Number);
  const minutes = String(min).padStart(2, '0');
  if (military) return String(hour).padStart(2, '0') + ':' + minutes;
  return (hour % 12 || 12) + ':' + minutes + (hour < 12 ? ' AM' : ' PM');
}

export function weekIndex(day: number, monday: boolean) {
  return monday ? (day + 6) % 7 : day;
}

export function doseReport(logs: DoseLog[], today: string, days: number, military: boolean) {
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const from = start.toISOString().slice(0, 10);
  const rows = logs.filter(row => row.day >= from && row.day <= today);
  const taken = rows.filter(row => row.status === 'Taken').length;
  const skipped = rows.length - taken;
  const period = from + ' to ' + today;
  const text = [
    'Medicine Time | Recorded doses', period,
    taken + ' taken, ' + skipped + ' skipped', '',
    ...rows.map(row => [row.day, clockTime(row.time, military), row.name, row.dose, row.status].join(' | ')),
  ].join('\n');
  return { period, taken, skipped, text };
}
