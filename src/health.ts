export const fields = {
  'Blood pressure': 'Systolic / diastolic (mmHg)',
  'Blood sugar': 'Reading (mg/dL)',
  Weight: 'Weight (kg)',
  Water: 'Amount to add (ml)',
  Mood: 'How are you feeling?',
  Symptoms: 'What did you notice?',
  Appointment: 'Doctor, time and location',
  Notes: 'Write a personal note',
};
export type Kind = keyof typeof fields;
export type Entry = {id:string; day:string; kind:Kind|'Saved'; value:string};
export const tips = [
  "Your shoulders called. They'd like to come down.",
  "A walk around the block still counts as an adventure.",
  "Give your phone a bedtime, too.",
  "Let your water bottle tag along today.",
  "A quiet minute belongs on a busy calendar.",
  "The kitchen counts as a dance floor.",
  "Give your eyes a change of scenery. Look out the window.",
  "A good question is worth bringing to your checkup.",
  "Your walking pace is allowed to be a sightseeing pace.",
  "Try a lunch break with more crunch and less scroll.",
  "Check in with yourself as often as you check your messages.",
  "A stretch can be as short as a kettle's whistle.",
  "Make room for a rainbow on your plate.",
  "Rest doesn't need a permission slip.",
  "A glass of water makes a fine desk companion.",
  "Your mood deserves a name, even on the messy days.",
  "One song is enough for a little movement break.",
  "Let tomorrow's to-do list sleep on paper.",
  "A slow morning still moves you forward.",
  "Invite a friend on your next stroll.",
  "Take a breath between the ping and the reply.",
  "Give your favourite fruit a front-row seat in the fridge.",
  "Even a five-minute break deserves your full attention.",
  "A note about how you feel is a gift to future you.",
  "Unclench your jaw. The email can wait a moment.",
  "A rainy day can be an indoor dance day.",
  "Put a little daylight on your calendar.",
  "Some days, self-care sounds like asking for help.",
  "Savour the first bite before planning the next one.",
  "Try ending the day with one thing that went right.",
  "Your body is on your team. Talk to it kindly.",
];

export function dailyQuote(day: string, offset = 0) {
  const dayNumber = Math.floor(Date.parse(day) / 86400000);
  return tips[(dayNumber + offset) % tips.length];
}
export function validate(kind:Kind, value:string, day:string,today:string) {
  const date = new Date(day+'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(+date) || date.toISOString().slice(0,10)!==day) return 'Enter a valid date as YYYY-MM-DD.';
  if (kind!=='Appointment' && day>today) return 'Choose today or an earlier date.';
  if (!value.trim()) return 'Enter a value to save.';
  if (kind==='Blood pressure' && !/^[1-9]\d{0,2}\s*\/\s*[1-9]\d{0,2}$/.test(value)) return 'Enter two numbers separated by a slash, like 120/80.';
  if (['Blood sugar','Water','Weight'].includes(kind) && (!/^\d{1,7}(\.\d{1,3})?$/.test(value) || Number(value)<=0)) return 'Enter a positive number without units.';
  return '';
}
export function display(row:Entry) {
  const units:Record<string,string>={'Blood pressure':' mmHg','Blood sugar':' mg/dL',Water:' ml',Weight:' kg'};
  return row.value+(units[row.kind]||'');
}
