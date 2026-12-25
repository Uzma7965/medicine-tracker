import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';

import { sections, information } from '../settingsContent';
import SecurityForm from '../components/SecurityForm';
import { exportPdf } from '../exportPdf';

import { Spinner, useMotionEnabled } from '../components/Loading';
import type { useReminders } from '../reminders/useReminders';
import { useEffect, useState, type ComponentProps } from 'react';
import { BackHandler, AccessibilityInfo, Share, Linking, Platform, Switch, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../db/client';
import { themed, useAppearance } from '../theme';
import { useDisplay } from '../display';
import { doseReport } from '../report';
import { openAlarmSoundSettings } from '../reminders/driver';
import type { DoseLog } from '../db/database';

type Icon = ComponentProps<typeof Ionicons>['name'];
type Props = { reminders: ReturnType<typeof useReminders>; dbReady: boolean; logs: DoseLog[]; day: string; onLogout: () => Promise<void> };

function Action({ title, icon, press, danger, disabled, loading = false }: {
  title: string; icon?: Icon; press: () => void; loading?: boolean; danger?: boolean; disabled?: boolean;
}) {
  const { c, neo, s } = useStyles();

  const color = danger ? c.red : c.violet;
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={press}
    style={({ pressed }) => [s.action, pressed && neo.inset, danger && { backgroundColor: c.redLight }, (pressed || disabled) && { opacity: .65 }]}>
    {loading && <Spinner color={color} />}
    {icon && <Ionicons name={icon} size={18} color={color} />}
    <Text style={{ color, fontWeight: '700' }}>{title}</Text>
  </Pressable>;
}

function AndroidDisplay() {
  const { s } = useStyles();

  const motion = useMotionEnabled();
  const [contrast, setContrast] = useState<boolean | null>(null);
  useEffect(() => {
    const listener = AccessibilityInfo.addEventListener('highTextContrastChanged', setContrast);
    AccessibilityInfo.isHighTextContrastEnabled().then(setContrast).catch(() => setContrast(null));
    return () => listener.remove();
  }, []);
  return <>
    <Text style={s.section}>ANDROID DISPLAY</Text>
    <View style={[s.card,{paddingVertical:16,gap:10}]}>
      <Text style={s.title}>High contrast text: {contrast === null ? 'Unknown' : contrast ? 'On' : 'Off'}</Text>
      <Text style={s.title}>App animations: {motion === null ? 'Unknown' : motion ? 'On' : 'Reduced'}</Text>
      {contrast && <Text style={s.body}>Android may display colored text in black or white with outlines.</Text>}
      <Action title="Accessibility settings" press={() => Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS').catch(() => Linking.openSettings())}/>
    </View>
  </>;
}

export default function Settings({ reminders, dbReady, logs, day, onLogout }: Props) {
  const { c, gradients, neo, s } = useStyles();

  const { section } = useLocalSearchParams<{ section?: string }>();
  const active = sections.find(([key]) => key === section);
  const appearance = useAppearance();
  const [security, setSecurity] = useState<'password' | 'delete' | null>(null);
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 800 * Math.max(1, fontScale ?? 1);
  const gutter = Math.max(16, Math.round(width * 0.03));
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [draft, setDraft] = useState('');
  const [mode, setMode] = useState<'view' | 'edit' | 'logout'>('view');
  const [busy, setBusy] = useState(false);
  const display = useDisplay();
  const [days, setDays] = useState(7);
  const [exportError, setExportError] = useState('');
  const [savedReport, setSavedReport] = useState('');
  const [exporting, setExporting] = useState(false);
  const report = doseReport(logs, day, days, display.military);
  async function exportReport(share = false) {
    if (exporting) return;
    setExporting(true);
    setSavedReport('');
    setExportError('');
    const filename = 'dose-report-' + day + '-' + days + 'days.txt';
    try {
      if (share) {
        if (Platform.OS === 'web') await navigator.share({ text: report.text });
        else await Share.share({ message: report.text });
      } else if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([report.text], { type: 'text/plain;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } else {
        const { Directory } = await import('expo-file-system');
        const folder = await Directory.pickDirectoryAsync();
        const file = folder.createFile(filename, 'text/plain');
        await file.write(report.text);
        setSavedReport('Saved ' + file.name + ' in the selected folder.');
      }
    } catch (error) {
      if (error instanceof Error && (error.name === 'AbortError' || /cancel/i.test(error.message))) return;
      setExportError('Could not export your report. Please try again.');
    } finally { setExporting(false); }
  }
  const [error, setError] = useState('');

  useEffect(() => {
    const subscription = supabase?.auth.onAuthStateChange((_, session) => {
      const user = session?.user;
      setEmail(user?.email ?? '');
      const value = user?.user_metadata?.display_name;
      setName(typeof value === 'string' ? value : '');
    }).data.subscription;
    return () => subscription?.unsubscribe();
  }, []);

  async function save() {
    if (!supabase || !draft.trim()) return;
    setBusy(true);
    try {
      const result = await supabase.auth.updateUser({ data: { display_name: draft.trim() } });
      if (result.error) throw result.error;
      setName(draft.trim());
      setMode('view');
    } catch {
      setError('Could not save your name. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!active) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      router.setParams({section:''});
      return true;
    });
    return () => listener.remove();
  }, [active]);


  async function savePdf() {
    setExporting(true); setSavedReport(''); setExportError('');
    try {
      setSavedReport(await exportPdf(report.text, 'dose-report-' + day + '-' + days + 'days.pdf'));
    } catch (error) {
      if (!/cancel/i.test(String(error))) setExportError('Could not save PDF. Check the selected folder or print settings.');
    } finally { setExporting(false); }
  }
  const label = name || email.split('@')[0] || 'My account';
  const initials = label.split(/[ ._-]+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <ScrollView key={section} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
    contentContainerStyle={{ flexGrow:1, paddingHorizontal:gutter, paddingTop:active ? 8 : wide ? 32 : 22, paddingBottom:32 }}>
    <View style={s.wrap}>
      {active && <Pressable accessibilityRole="button" onPress={() => router.setParams({section:''})} style={[s.row,{alignSelf:'flex-start'}]}>
        <Ionicons name="chevron-back" size={20} color={c.violet}/><Text style={{color:c.violet,fontWeight:'700'}}>Settings</Text>
      </Pressable>}
      <Text accessibilityRole="header" style={[s.heading,width < 420 && {fontSize:28}]}>{active?.[1] ?? 'Settings'}</Text>
      {!active && <Text style={s.body}>Manage your account and preferences.</Text>}
      <View style={{marginTop:22,gap:16}}>
        {!active && <>
          <View style={wide ? s.grid : s.stack}>
          {sections.map(([key,title,icon,detail]) => <Pressable key={key} accessibilityRole="button"
            onPress={() => router.setParams({section:key})} style={({pressed}) => [s.card,s.row,wide && s.column,pressed && neo.inset]}>
            <View style={[s.icon,{backgroundColor:c.lavender}]}><Ionicons name={icon} size={21} color={c.violet}/></View>
            <View style={{flex:1,gap:4}}><Text style={s.title}>{title}</Text><Text style={s.body}>{detail}</Text></View>
            <Ionicons name="chevron-forward" size={18} color={c.violet}/>
          </Pressable>)}
          </View>
          <Text style={[s.body,{textAlign:'center'}]}>Medicine Time · {Constants.expoConfig?.version}</Text>
        </>}
        {section === 'profile' && <>
          <View style={[s.card, { paddingHorizontal: 0 }]}>
            <LinearGradient start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} colors={gradients.brand} style={s.banner}>
              <View style={s.ring} /><View style={[s.ring, { left: -132, top: 24 }]} />
            </LinearGradient>
            <View style={s.avatar}><Text style={s.initials}>{initials}</Text></View>
            <View style={{ padding: 20, paddingTop: 10, gap: 12 }}>
              <View style={{ alignItems: 'center', gap: 4, marginBottom: 6 }}>
                <Text style={s.name}>{label}</Text>
                <Text selectable style={[s.body, { textAlign: 'center' }]}>{email}</Text>
              </View>
              {security === 'password' ? <SecurityForm deleting={false} onCancel={() => setSecurity(null)}/> : mode === 'view' ? <>
                <Action title="Change password" icon="key-outline" press={() => setSecurity('password')}/>
                <Action title="Edit profile" icon="create-outline" press={() => { setDraft(name); setError(''); setMode('edit'); }} />
                <Pressable accessibilityRole="button" onPress={() => setMode('logout')} style={s.action}>
                  <Ionicons name="log-out-outline" size={19} color={c.red} /><Text style={{ color: c.red, fontWeight: '600' }}>Sign out</Text>
                </Pressable>
              </> : <>
                {mode === 'edit' ? <>
                  <Text style={s.title}>Display name</Text>
                  <TextInput selectionColor={c.accent} placeholderTextColor={c.muted} accessibilityLabel="Display name" maxLength={40} style={s.input} placeholder="Your name" editable={!busy} value={draft} onChangeText={setDraft} />
                  {!!error && <Text accessibilityRole="alert" style={{ color: c.red }}>{error}</Text>}
                  <Action loading={busy} title={busy ? 'Saving...' : 'Save changes'} press={save} disabled={busy || !draft.trim()} />
                </> : <>
                  <Text style={s.title}>Sign out on this device?</Text>
                  <Action loading={busy} title={busy ? "Signing out..." : "Sign out"} danger disabled={busy} press={async () => { setBusy(true); await onLogout(); setBusy(false); }} />
                </>}
                <Action title="Cancel" disabled={busy} press={() => setMode('view')} />
              </>}
            </View>
          </View>
        </>}
        {section === 'alarms' && <>
          <View style={[s.card, {paddingBottom:16, marginBottom:24, gap:10}]}>
            <View style={s.row}>
              <View style={s.icon}><Ionicons name="alarm-outline" size={22} color={c.violet}/></View>
              <View style={{flex:1}}>
                <Text style={s.title}>Medicine alarm</Text>
                <Text style={s.body}>At dose time on this device</Text>
              </View>
              <Switch accessibilityLabel="Medicine alarm" trackColor={{true:c.violet}} disabled={reminders.busy}
                value={reminders.lead !== null} onValueChange={on => reminders.change(on ? 2 : null)}/>
            </View>
            <Text style={s.body}>{reminders.deviceHint}</Text>
            {Platform.OS !== 'web' && reminders.lead === null && <Text style={s.body}>Enable alarms on this device separately from browser reminders.</Text>}
            {reminders.lead !== null && <>
              <Text style={s.title}>Early reminder</Text>
              <View style={{flexDirection:'row',gap:6,flexWrap:'wrap'}}>
                {([0,2,3] as const).map(hours => <Pressable key={hours} accessibilityRole="button"
                  accessibilityState={{selected:reminders.lead === hours}} disabled={reminders.busy}
                  onPress={() => reminders.change(hours)}
                  style={[s.action,{flexGrow:1}, reminders.lead === hours && neo.selected]}>
                  <Text style={{fontWeight:'600',color:reminders.lead === hours ? c.white : c.violet}}>
                    {hours ? hours + ' hours before' : 'Off'}
                  </Text>
                </Pressable>)}
              </View>
              <Text style={s.title}>Snooze duration</Text>
              <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
                {[5,10,15].map(n => <Pressable key={n} accessibilityRole="button" disabled={reminders.busy}
                  accessibilityState={{selected:n===reminders.minutes}} onPress={() => reminders.chooseMinutes(n)}
                  style={[s.action,{flexGrow:1},n===reminders.minutes && neo.selected]}>
                  <Text style={{color:n===reminders.minutes?c.white:c.violet,fontWeight:'700'}}>{n} min</Text>
                </Pressable>)}
              </View>
              <Text style={s.body}>{reminders.status}</Text>
              <Action title="Test alarm" icon="volume-high-outline" press={reminders.test}/>
              {Platform.OS === 'android' && <>
                <Action title="Alarm sound settings" icon="notifications-outline"
                  press={() => openAlarmSoundSettings().catch(() => setError('Long-press the test notification to open sound settings.'))}/>
                <Text style={s.body}>If the test arrives silently, select Alerting and choose a sound. Check notification volume and Do Not Disturb.</Text>
              </>}
            </>}
            {!!reminders.warning && Platform.OS !== 'web' && <>
              <Action title="Check permissions" press={() => reminders.change(reminders.lead ?? 2)} />
              <Action title="Open phone settings" press={() => { void Linking.openSettings(); }} />
            </>}
            {!!reminders.warning && <Text accessibilityRole="alert" style={{color:c.red}}>{reminders.warning}</Text>}
          </View>
        </>}
        {section === 'appearance' && <>
          {(['light','dark','system'] as const).map(option => <Pressable key={option}
            accessibilityRole="radio" accessibilityState={{checked:appearance.mode===option}}
            style={[s.card,s.row]} onPress={() => appearance.setMode(option)}>
            <Ionicons name={option==='system'?'phone-portrait-outline':option==='dark'?'moon-outline':'sunny-outline'} size={22} color={c.violet}/>
            <Text style={[s.title,{flex:1}]}>{option==='light'?'Light':option==='dark'?'Dark':'System default'}</Text>
            <Ionicons name={appearance.mode===option?'checkmark-circle':'ellipse-outline'} size={24} color={c.violet}/>
          </Pressable>)}
          <View style={[s.card,s.row]}>
            <View style={{flex:1,gap:4}}>
              <Text style={s.title}>Reduce animations</Text>
              <Text style={s.body}>Your device’s reduced motion setting also applies.</Text>
            </View>
            <Switch accessibilityLabel="Reduce animations" trackColor={{true:c.violet}}
              value={appearance.reduceMotion} onValueChange={appearance.setReduceMotion}/>
          </View>
          {Platform.OS === 'android' && <AndroidDisplay/>}
        </>}
        {section === 'clock' && <>
          <View style={s.card}>
            {(['military', 'monday'] as const).map(field => {
              const clock = field === 'military';
              const title = clock ? '24-hour clock' : 'Start week on Monday';
              return <View key={field} style={[s.row, clock && s.divider]}>
                <View style={s.icon}><Ionicons name={clock ? 'time-outline' : 'calendar-outline'} size={22} color={c.violet}/></View>
                <View style={{flex:1}}>
                  <Text style={s.title}>{title}</Text>
                  <Text style={s.body}>{clock ? 'Example: ' + display.displayTime('14:30') : display.monday ? 'Monday to Sunday' : 'Sunday to Saturday'}</Text>
                </View>
                <Switch accessibilityLabel={title} disabled={!display.ready} value={display[field]}
                  trackColor={{true:c.violet}} onValueChange={() => display.toggle(field)}/>
              </View>;
            })}
            {!!display.error && <Text accessibilityRole="alert" style={{color:c.red}}>{display.error}</Text>}
          </View>
        </>}
        {section === 'reports' && <>
          <View style={[s.card, {paddingBottom:18, gap:10}]}>
            <View style={s.row}>
              <View style={[s.icon,{backgroundColor:c.greenLight}]}><Ionicons name="stats-chart-outline" size={22} color={c.green}/></View>
              <View style={{flex:1}}>
                <Text style={s.title}>Recorded doses</Text>
                <Text style={s.body}>{report.period}</Text>
              </View>
            </View>
            <View style={{flexDirection:'row',gap:8}}>
              {[7,30].map(n => <Pressable key={n} accessibilityRole="button" accessibilityState={{selected:days===n}}
                disabled={exporting} onPress={() => {setDays(n);setExportError('');setSavedReport('');}} style={[s.action,{flex:1},days===n&&neo.selected]}>
                <Text style={{fontWeight:'700',color:days===n?c.white:c.violet}}>{n} days</Text>
              </Pressable>)}
            </View>
            {!dbReady ? <Text style={s.body}>Loading dose history...</Text> :
              report.taken + report.skipped === 0 ? <Text style={s.body}>No doses were marked as taken or skipped during this period.</Text> : <>
                <View style={{flexDirection:'row',gap:10}}>
                  {(['Taken','Skipped'] as const).map(status => <View key={status} style={{flex:1,borderRadius:14,padding:14,backgroundColor:status==='Taken'?c.greenLight:c.redLight}}>
                    <Text style={{fontSize:24,fontWeight:'800',color:status==='Taken'?c.green:c.red}}>{status==='Taken'?report.taken:report.skipped}</Text>
                    <Text style={s.title}>{status}</Text>
                  </View>)}
                </View>
                <Text style={s.body}>Includes medicine names, scheduled times and recorded status. Share only with someone you trust.</Text>
                <Action icon="document-outline" title={Platform.OS==='web'?'Print / Save as PDF':'Save PDF'} disabled={exporting} press={savePdf}/>
                <Action icon="download-outline" title="Download text report" disabled={exporting} press={() => exportReport()}/>
                {(Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function')) &&
                  <Action icon="share-outline" title="Share report" disabled={exporting} press={() => exportReport(true)}/>}
                {!!savedReport && <Text accessibilityLiveRegion="polite" style={{color:c.green}}>{savedReport}</Text>}
                {!!exportError&&<Text accessibilityRole="alert" style={{color:c.red}}>{exportError}</Text>}
              </>}
          </View>
        </>}
        {(section==='privacy'||section==='help'||section==='about') &&
          <View style={wide ? s.grid : s.stack}>
          {information[section].map(([title,body]) => <View key={title} style={[s.card,wide && s.column,{paddingVertical:18,gap:8}]}>
            <Text style={s.title}>{title}</Text><Text style={s.body}>{body}</Text>
          </View>)}
          </View>}
        {section==='about' && <Text style={s.body}>Version {Constants.expoConfig?.version}</Text>}
        {section==='privacy' && (security==='delete' ? <SecurityForm deleting onCancel={() => setSecurity(null)}/> :
          <Action title="Delete account" icon="trash-outline" danger press={() => setSecurity('delete')}/>)}
      </View>
    </View>
  </ScrollView>;
}

const useStyles = themed(({ colors: c, gradients, typography, field, neo }) => {
  const s = StyleSheet.create({
    wrap: { alignSelf: 'stretch', flexGrow:1 },
    stack: { gap:16 },
    grid: { flexDirection:'row', flexWrap:'wrap', gap:22 },
    column: { flexBasis:'46%', flexGrow:1, minWidth:0 },
    heading: { ...typography.heading, marginBottom: 6 },
    body: typography.body,
    section: { color: c.violet, fontWeight: '700', letterSpacing: 1.4, fontSize: 12, marginBottom: 10 },
    card: { ...neo.panel, borderRadius: 22, paddingHorizontal: 18, overflow: 'hidden' },
    banner: { height: 94, overflow: 'hidden' },
    ring: { position: 'absolute', width: 210, height: 210, borderRadius: 105, borderWidth: 28, borderColor: '#FFFFFF20', right: -54, top: -85 },
    avatar: { ...neo.button, marginTop: -46, height: 88, width: 88, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderRadius: 44, borderWidth: 5, borderColor: c.canvas },
    initials: { color: c.violet, fontSize: 28, fontWeight: '800' },
    name: { fontSize: 22, fontWeight: '700', color: c.ink, textAlign: 'center' },
    title: { fontSize: 16, color: c.ink, fontWeight: '600' },
    input: field,
    action: { minHeight: 44, paddingHorizontal: 12, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, ...neo.button },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15 },
    icon: { ...neo.inset, borderRadius: 12, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
    divider: { borderBottomWidth: 1, borderBottomColor: c.border },
  });
  return { c, gradients, neo, s };
});
