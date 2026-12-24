export type Period = 'AM' | 'PM';

export function toDailyTime(hour: string, minutes: string, period: Period | '') {
  if (!/^(0?[1-9]|1[0-2])$/.test(hour) || !/^[0-5]?[0-9]$/.test(minutes || '0') || !period) return null;
  const h = Number(hour) % 12 + (period === 'PM' ? 12 : 0);
  return String(h).padStart(2, '0') + ':' + minutes.padStart(2, '0');
}

export function splitDailyTime(time?: string) {
  const [h, minutes] = time?.split(':') ?? ['', ''];
  const period: Period | '' = !h ? '' : Number(h) >= 12 ? 'PM' : 'AM';
  return { hour: h ? String(Number(h) % 12 || 12) : '', minutes, period };
}
