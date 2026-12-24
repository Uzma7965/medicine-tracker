import { supabase } from './client';

export type Medicine = { id: number; name: string; dose: string; time: string; scheduled_dates?: string[] | null };
export type DoseStatus = 'Taken' | 'Skipped';
export type DoseLog = Medicine & { day: string; status: DoseStatus };

function table(name: 'medicines' | 'dose_logs') {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase.from(name);
}

export async function listMedicines(): Promise<Medicine[]> {
  const rows: Medicine[] = [];
  for (;;) {
    const { data } = await table('medicines').select('id,name,dose,time,scheduled_dates')
      .order('time').order('id').range(rows.length, rows.length + 499).throwOnError();
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function saveMedicine(input: Omit<Medicine, 'id'>, id?: number) {
  const medicines = table('medicines');
  const request = id === undefined ? medicines.insert(input) : medicines.update(input).eq('id', id);
  await request.select('id').single().throwOnError();
}

export async function deleteMedicine(id: number) {
  await table('medicines').delete().eq('id', id).throwOnError();
}

export async function logDose({ id, name, dose, time }: Medicine, day: string, status: DoseStatus) {
  await table('dose_logs').upsert({ medicine_id: id, name, dose, time, day, status },
    { onConflict: 'user_id,medicine_id,day' }).throwOnError();
}

export async function undoDose(id: number, day: string) {
  await table('dose_logs').delete().eq('medicine_id', id).eq('day', day).throwOnError();
}

export async function listLogs(): Promise<DoseLog[]> {
  const rows: DoseLog[] = [];
  for (;;) {
    const { data } = await table('dose_logs').select('id:medicine_id,day,name,dose,time,status')
      .order('day', { ascending: false }).order('time', { ascending: false })
      .order('medicine_id').range(rows.length, rows.length + 499).throwOnError();
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export function localDay(date = new Date()): string {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
