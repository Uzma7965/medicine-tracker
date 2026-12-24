import { router, useLocalSearchParams } from 'expo-router';
import { RecordsSkeleton, useMotionEnabled } from './src/components/Loading';
import { Display, useDisplayPreferences } from './src/display';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReminders } from './src/reminders/useReminders';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from './src/db/client';
import Settings from './src/screens/Settings';
import Health from './src/screens/Health';
import { History, Medicines, Today, type Tab } from './src/screens/MainScreens';
import {
  deleteMedicine,
  listLogs,
  listMedicines,
  localDay,
  logDose,
  saveMedicine as saveMedicineRecord,
  undoDose,
  type DoseLog,
  type Medicine,
  type DoseStatus,
} from './src/db/database';
import { themed } from './src/theme';

const tabs: { name: Tab; icon: React.ComponentProps<typeof Ionicons>['name']; active: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { name: 'Today', icon: 'calendar-outline', active: 'calendar' },
  { name: 'Medicines', icon: 'medkit-outline', active: 'medkit' },
  { name: 'History', icon: 'time-outline', active: 'time' },
  { name: 'Health', icon: 'heart-outline', active: 'heart' },
  { name: 'Settings', icon: 'settings-outline', active: 'settings' },
];

export default function App() {
  const { colors, gradients, neo, styles } = useStyles();

  const { section } = useLocalSearchParams<{section?:string}>();
  const display = useDisplayPreferences();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const [error, setError] = useState('');
  const [day, setDay] = useState(() => localDay());
  useEffect(() => {
    const timer = setInterval(() => setDay(localDay()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [addDate, setAddDate] = useState<string>();
  const [tab, setTab] = useState<Tab>('Today');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [logs, setLogs] = useState<DoseLog[]>([]);

  const [initialLoad, setInitialLoad] = useState(true);
  const [dbReady, setDbReady] = useState(false);

  const motion = useMotionEnabled();
  const [entry] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!motion) {
      entry.setValue(1);
      return;
    }
    entry.setValue(0);
    const transition = Animated.timing(entry, {
      toValue: 1, duration: 380, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    transition.start();
    return () => transition.stop();
  }, [tab, section, initialLoad, motion, entry]);

  const reminders = useReminders(medicines, logs, dbReady, day);

  const refreshId = useRef(0);
  async function refresh() {
    const id = ++refreshId.current;
    await Promise.all([listMedicines(), listLogs()]).then(([nextMedicines, nextLogs]) => {
      if (id !== refreshId.current) return;
      setMedicines(nextMedicines);
      setLogs(nextLogs);
      setDbReady(true);
      setError("");
    }).catch(() => {
      if (id !== refreshId.current) return;
      setDbReady(false);
      setError("Could not load your records. Check the connection and Supabase tables.");
    }).finally(() => { if (id === refreshId.current) setInitialLoad(false); });
  }

  useEffect(() => {
    void refresh();
    if (Platform.OS === 'web') return;
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    return () => listener.remove();
  }, []);

  async function logout() {
    try {
      const result = await supabase?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
    } catch {
      setError('Could not sign out. Please try again.');
    }
  }

  async function saveMedicine(input: Omit<Medicine, 'id'>, id?: number) {
    try {
      await saveMedicineRecord(input, id);
    } catch (cause) {
      setError('Could not save medicine. Please try again.');
      throw cause;
    }
    await refresh();
  }

  async function removeMedicine(id: number) {
    await deleteMedicine(id);
    await refresh();
  }

  async function markDose(medicine: Medicine, status: DoseStatus) {
    if (day !== localDay()) { setDay(localDay()); return; }
    try { await logDose(medicine, day, status); } catch { setError('Could not update dose. Please try again.'); return; }
    await refresh();
  }

  async function undo(medicineId: number) {
    if (day !== localDay()) { setDay(localDay()); return; }
    try { await undoDose(medicineId, day); } catch { setError('Could not update dose. Please try again.'); return; }
    await refresh();
  }


  return (
    <LinearGradient colors={gradients.page} style={[styles.app, {paddingTop:top, paddingLeft:left, paddingRight:right}]}>
      
      {!!reminders.notice && <Pressable accessibilityRole="button" onPress={reminders.dismiss}
        style={{backgroundColor: colors.lavender, padding: 18}}>
        <Text accessibilityRole="alert" style={{fontWeight:'700', color:colors.ink}}>{reminders.notice}</Text>
        <Text style={{color:colors.violet}}>Dismiss</Text>
      </Pressable>}
      {Platform.OS !== 'web' && tab === 'Today' && !reminders.busy && (reminders.lead === null || !!reminders.warning) &&
        <Pressable accessibilityRole="button" onPress={() => { router.setParams({section:'alarms'}); setTab('Settings'); }} style={{padding:16,backgroundColor:colors.lavender}}>
          <Text style={{color:colors.violet,fontWeight:'600'}}>{reminders.warning || 'Medicine alarms are off on this phone.'} Open Settings</Text>
        </Pressable>}
      {!!error && <Pressable onPress={refresh} style={{ padding: 16 }}>
        <Text style={{ color: colors.red }}>{error} Tap to reload.</Text>
      </Pressable>}
      <Display.Provider value={display}><Animated.View style={[styles.content, {
        opacity: entry.interpolate({inputRange:[0,1], outputRange:[0.55,1]}),
        transform: [{translateY: entry.interpolate({inputRange:[0,1], outputRange:[16,0]})}],
      }]}>
        {initialLoad && tab !== 'Health' && tab !== 'Settings' ? <RecordsSkeleton title={tab} /> : <>
        {tab === 'Today' && <Today medicines={medicines} logs={logs} day={day} onAdd={date => { setAddDate(date); setTab('Medicines'); }} onSnooze={reminders.lead === null ? undefined : reminders.snooze} minutes={reminders.minutes} onMark={markDose} onUndo={undo} />}
        {tab === 'Medicines' && <Medicines initialDate={addDate} medicines={medicines} onSave={saveMedicine} onDelete={removeMedicine} />}
        {tab === 'History' && <History medicines={medicines} logs={logs} day={day} />}
        {tab === 'Health' && <Health today={day} />}
        {tab === 'Settings' && <Settings key={section} reminders={reminders} logs={logs} day={day} onLogout={logout} dbReady={dbReady} />}
      </>}
      </Animated.View></Display.Provider>
      <View style={[styles.nav, { marginBottom: Math.max(12, bottom) }]}>
        {tabs.map(item => {
          const active = tab === item.name;
          return (
            <Pressable key={item.name} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { if (section) router.setParams({section:''}); setAddDate(undefined); setTab(item.name); }} style={({pressed}) => [styles.navItem, (active || pressed) && neo.inset, active && {backgroundColor:colors.lavender}]}>
              <Ionicons name={active ? item.active : item.icon} size={22} color={active ? colors.violet : colors.muted} />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </LinearGradient>
  );
}

const useStyles = themed(({ colors, gradients, neo }) => {
  const styles = StyleSheet.create({
    app: { flex: 1, backgroundColor: colors.canvas },
    content: { flex: 1 },
    nav: { flexDirection: 'row', ...neo.panel, borderRadius: 24, padding: 6, alignSelf: 'stretch', marginHorizontal: 12 },
    navItem: { flex: 1, borderRadius: 18, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 },
    navLabel: { fontSize: 10, color: colors.muted, fontWeight: '600' },
    navLabelActive: { color: colors.violet },
  });
  return { colors, gradients, neo, styles };
});
