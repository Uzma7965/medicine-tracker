import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
import { clockTime } from './report';

const key = 'medicine-time:display';
const defaults = { military: false, monday: false };

export function useDisplayPreferences() {
  const [prefs, setPrefs] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    AsyncStorage.getItem(key).then(raw => {
      const saved = JSON.parse(raw ?? '{}');
      setPrefs({ military: saved.military === true, monday: saved.monday === true });
    }).catch(() => setError('Could not load display preferences.')).finally(() => setReady(true));
  }, []);

  async function toggle(field: keyof typeof defaults) {
    const next = { ...prefs, [field]: !prefs[field] };
    setReady(false);
    setPrefs(next);
    setError('');
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
    } catch {
      setError('Changes apply to this session only.');
    } finally {
      setReady(true);
    }
  }
  return { ...prefs, ready, error, toggle };
}

export const Display = createContext<ReturnType<typeof useDisplayPreferences> | null>(null);
export function useDisplay() {
  const prefs = useContext(Display)!;
  return { ...prefs, displayTime: (time: string) => clockTime(time, prefs.military) };
}
