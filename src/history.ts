import type { DoseLog, DoseStatus, Medicine } from './db/database';

type HistoryRow = Medicine & { day: string; status: DoseStatus | 'Pending' | 'Scheduled' | 'Unmarked' };

export function historyRows(medicines: Medicine[], logs: DoseLog[], today: string, filter: 'All' | DoseStatus): HistoryRow[] {
  if (filter !== 'All') return logs.filter(log => log.status === filter);

  const recorded = new Set(logs.map(log => log.id + '/' + log.day));
  const reminders: HistoryRow[] = [];
  for (const medicine of medicines) {
    // Daily schedules have no end date. Show today's occurrence and preserve all recorded days.
    for (const day of medicine.scheduled_dates ?? [today]) {
      const key = medicine.id + '/' + day;
      if (recorded.has(key)) continue;
      recorded.add(key);
      reminders.push({
        ...medicine, day,
        status: day === today ? 'Pending' : day > today ? 'Scheduled' : 'Unmarked',
      });
    }
  }
  reminders.sort((a,b) => {
    const pastA = a.day < today;
    const pastB = b.day < today;
    if (pastA !== pastB) return pastA ? 1 : -1;
    return (pastA ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day)) || a.time.localeCompare(b.time);
  });
  return [...reminders, ...logs];
}
