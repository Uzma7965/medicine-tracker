import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useEffect, type ReactNode } from 'react';
import { useColorScheme, Alert } from 'react-native';
import { AppearanceContext, type Appearance } from '../theme';

const key = 'medicine-time:appearance';
export default function AppearanceProvider({ children }: {children: ReactNode}) {
  const [mode, update] = useState<Appearance>('light');
  const [reduceMotion, updateMotion] = useState(false);
  const system = useColorScheme();
  useEffect(() => {
    AsyncStorage.getItem(key + ':motion').then(value => updateMotion(value === 'reduced')).catch(() => {});
    AsyncStorage.getItem(key).then(value => {
      if (value === 'dark' || value === 'system') update(value);
    }).catch(() => {});
  }, []);
  function setMode(next: Appearance) {
    update(next);
    AsyncStorage.setItem(key, next).catch(() => Alert.alert('Appearance applies to this session only.'));
  }
  const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
  function setReduceMotion(value: boolean) {
    updateMotion(value);
    AsyncStorage.setItem(key + ':motion', value ? 'reduced' : 'standard').catch(() => Alert.alert('Motion preference applies to this session only.'));
  }
  return <AppearanceContext.Provider value={{ mode, dark, setMode, reduceMotion, setReduceMotion }}>{children}</AppearanceContext.Provider>;
}
