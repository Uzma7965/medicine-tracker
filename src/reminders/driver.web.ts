import { message, type Reminder } from './plan';

let context: AudioContext | undefined;
let audio: HTMLAudioElement | undefined;
let source: AudioBufferSourceNode | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
let testTimer: ReturnType<typeof setTimeout> | undefined;

// Chrome requires audio activation in a user gesture, including after reload.
async function activate() {
  if (!context || context.state === 'closed') context = new AudioContext();
  if (context.state !== 'running') await context.resume();
  return context;
}

function unlock() {
  void activate().catch(() => {});
}

function listen(enabled: boolean) {
  if (typeof window === 'undefined') return;
  for (const event of ['pointerup', 'keydown', 'click']) {
    window.removeEventListener(event, unlock);
    if (enabled) window.addEventListener(event, unlock);
  }
}

export function stopSound() {
  clearTimeout(testTimer);
  generation++;
  source?.stop();
  source = undefined;
  audio?.pause();
}

// Start sound from the same callback that displays the due notification.

async function ring() {
  stopSound();
  const current = generation;
  const player = audio ??= new Audio('/dose.wav');
  player.loop = false;
  player.currentTime = 0;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      player.play(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Playback stalled')), 1500);
      }),
    ]);
    if (current !== generation) return;
    if (player.paused) throw new Error('Playback paused');
  } catch {
    if (current !== generation) return;
    player.pause();
    clearTimeout(timeout);
    const ctx = await Promise.race([
      activate(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error('Sound blocked')), 1500);
      }),
    ]);
    const buffer = await ctx.decodeAudioData(await (await fetch('/dose.wav')).arrayBuffer());
    if (current !== generation) return;
    const playerNode = ctx.createBufferSource();
    playerNode.buffer = buffer;
    playerNode.connect(ctx.destination);
    playerNode.onended = () => {
      playerNode.disconnect();
      if (source === playerNode) source = undefined;
    };
    source = playerNode;
    playerNode.start();
  } finally {
    clearTimeout(timeout);
  }
}

export async function enable() {
  unlock();
  if (typeof Notification !== 'undefined') await Notification.requestPermission();
}

function deliver(item: Reminder, show: (body: string) => void) {
  const test = item.id === 'test-alarm';
  const body = test ? 'Test alarm' : message(item.early);
  show(body);
  if (!item.early) {
    void ring().catch(() => show(body + ' Sound blocked. Check Chrome site sound permissions.'));
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(test ? 'Alarm test' : 'Medicine Time', { body, tag: item.id, silent: false });
    } catch { /* The in-app alarm is independent of desktop notification support. */ }
  }
}

function schedule(item: Reminder, show: (body: string) => void, advance: () => void) {
  return setTimeout(() => {
    const late = Date.now() - item.at;
    if (late >= 0 && late <= 60000) deliver(item, show);
    advance();
  }, Math.min(86400000, Math.max(0, item.at - Date.now())));
}

export async function testAlarm(show: (body: string) => void) {
  unlock();
  stopSound();
  const item: Reminder = {id:'test-alarm', at:Date.now()+4000, early:0};
  testTimer = schedule(item, show, () => {});
}

export async function apply(items: Reminder[], enabled: boolean, show: (body:string) => void) {
  clearTimeout(timer);
  listen(enabled);
  if (!enabled) { stopSound(); return ''; }
  audio ??= new Audio('/dose.wav');
  const allowed = typeof Notification !== 'undefined' && Notification.permission === 'granted';
  let index = 0;
  function next() {
    const item = items[index];
    if (!item) return;
    timer = schedule(item, show, () => {
      if (Date.now() >= item.at) index++;
      next();
    });
  }
  next();
  return allowed ? '' : 'Only in-app alerts are available. Allow notifications in browser settings.';
}

export const deviceHint = 'Keep this tab open and awake. After a reload, use Test alarm to check sound.';
export async function openAlarmSoundSettings() {}
