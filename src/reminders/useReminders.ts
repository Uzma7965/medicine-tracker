import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../db/client';
import type { Medicine, DoseLog } from '../db/database';
import { plan, type Lead, type Snoozes } from './plan';
import { apply, deviceHint, enable, stopSound, testAlarm } from './driver';

export function useReminders(meds: Medicine[], logs: DoseLog[], ready: boolean, day: string) {
  const [storage, setStorage] = useState('');
  const [lead, setLead] = useState<Lead | null>(null);
  const [warning, setWarning] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [minutes, setMinutes] = useState(10);
  const [snoozes, setSnoozes] = useState<Snoozes>({});

  useEffect(() => {
    let alive = true;
    async function load() {
      const user = (await supabase?.auth.getSession())?.data.session?.user;
      if (!user) return;
      const key = 'medicine-alerts:' + user.id;
      const value = await AsyncStorage.getItem(key);
      const duration = Number(await AsyncStorage.getItem(key + ':minutes'));
      const pending = await AsyncStorage.getItem(key + ':snoozes');
      if (!alive) return;
      if ([5,10,15].includes(duration)) setMinutes(duration);
      if (pending) setSnoozes(JSON.parse(pending));
      setStorage(key);
      if (value === '0' || value === '2' || value === '3') setLead(Number(value) as Lead);
    }
    void load().catch(() => setWarning('Cannot read reminder settings on this device.'));
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active' && Platform.OS !== 'web') setRevision(r => r+1);
    });
    const auth = supabase?.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') void apply([], false, setNotice).catch(() => {});
    });
    return () => {
      alive = false;
      auth?.data.subscription.unsubscribe();
      listener.remove();
      if (Platform.OS === 'web') void apply([], false, setNotice);
    };
  }, []);

  useEffect(() => {
    if (!storage || (lead !== null && !ready)) return;
    let alive = true;
    const items = lead === null ? [] : plan(meds, logs, lead, Date.now(), snoozes);
    void apply(items, lead !== null, setNotice).then(result => {
      if (!alive) return;
      setWarning(result);
      const last = items[items.length-1];
      setStatus(result.startsWith('Allow notifications') ? 'Notifications disabled.' : !last ? 'No upcoming doses.' : 'Next alert: ' + new Date(items[0].at).toLocaleString()
        + (items.length === 60 ? '. Reopen before ' + new Date(last.at).toLocaleDateString() + ' to renew alerts.' : ''));
    }).catch(() => {
      if (alive) {
        setStatus('Schedule not confirmed.');
        setWarning('Could not schedule alerts. Check permissions and try again.');
      }
    });
    const rollover = items.length ? setTimeout(() => setRevision(r => r + 1),
      Math.max(1000, Math.min(86400000, items[0].at - Date.now() + 1500))) : undefined;
    return () => { alive = false; clearTimeout(rollover); };
  }, [storage, lead, meds, logs, ready, day, revision, snoozes]);

  async function chooseMinutes(value: number) {
    if (!storage || busy || ![5,10,15].includes(value)) return;
    setBusy(true);
    try {
      await AsyncStorage.setItem(storage + ':minutes', String(value));
      setMinutes(value);
    } catch { setWarning('Could not save snooze duration.'); }
    finally { setBusy(false); }
  }

  async function snooze(med: Medicine) {
    if (!storage || lead === null || busy) return;
    if (!ready) return setNotice('Wait for your schedule to sync before snoozing.');
    const now = Date.now();
    if (new Date(day + 'T' + med.time).getTime() > now) {
      setNotice('Snooze is available when this dose is due.');
      return;
    }
    setBusy(true);
    try {
      const next = Object.fromEntries(Object.entries(snoozes).filter(([, at]) => at > now));
      const at = now + minutes * 60000;
      next[med.id + '/' + day + '/' + med.time] = at;
      if (!plan(meds, logs, lead, now, next).some(item => item.id === 'dose-snooze-' + med.id + '-' + at)) {
        setNotice('Snooze unavailable for this dose. Check your schedule.');
        return;
      }
      await AsyncStorage.setItem(storage + ':snoozes', JSON.stringify(next));
      stopSound();
      setSnoozes(next);
      setNotice('Snooze requested for ' + new Date(at).toLocaleTimeString() + '.');
    } catch { setWarning('Could not snooze reminder.'); }
    finally { setBusy(false); }
  }

  async function change(value: Lead | null) {
    if (!storage || busy) return;
    setBusy(true);
    let saving = false;
    try {
      if (value !== null && (lead === null || (Platform.OS !== 'web' && value === lead))) await enable();
      saving = true;
      if (value === null) {
        await AsyncStorage.removeItem(storage);
        setSnoozes({});
        await AsyncStorage.removeItem(storage + ':snoozes');
        setNotice('');
      } else await AsyncStorage.setItem(storage, String(value));
      setLead(value);
      setRevision(r => r+1);
    } catch (error) {
      setWarning(saving ? 'Could not save alarm settings on this device.' :
        Platform.OS !== 'web' && error instanceof Error ? error.message : 'Check notification permissions and try again.');
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (notice !== 'Test alarm scheduled in 4 seconds.') return;
    const timer = setTimeout(() => setNotice(current => current === notice ? '' : current), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function test() {
    try {
      await testAlarm(setNotice);
      setNotice('Test alarm scheduled in 4 seconds.');
    } catch {
      setWarning('Sound unavailable. Check your device or browser settings.');
    }
  }

  return { lead, deviceHint, busy:busy || !storage, warning, notice, status:ready ? status : 'Waiting for schedule sync.',
    minutes, chooseMinutes, snooze, change, test, dismiss: () => { stopSound(); setNotice(''); } };
}
