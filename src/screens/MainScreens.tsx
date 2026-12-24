import { useMotionEnabled } from '../components/Loading';
import { useDisplay } from '../display';
import { weekIndex } from '../report';
import { historyRows } from '../history';
import SchedulePicker, { dateSummary } from '../components/SchedulePicker';
import { splitDailyTime, toDailyTime, type Period } from '../dailyTime';
import React, { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { themed } from '../theme';
import { type Medicine, type DoseLog, type DoseStatus, localDay } from '../db/database';
import PrimaryButton from '../components/PrimaryButton';

export type Tab = 'Today' | 'Medicines' | 'History' | 'Health' | 'Settings';
export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Page({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { s } = useStyles();

  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
    <Text accessibilityRole="header" style={s.title}>{title}</Text><Text style={s.subtitle}>{subtitle}</Text>{children}
  </ScrollView>;
}
function Card({ children }: { children: ReactNode }) {
  const { s } = useStyles();
 return <View style={s.card}>{children}</View>; }
function Action({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  const { colors, neo, s } = useStyles();

  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.action,color===colors.green && {backgroundColor:colors.greenLight},color===colors.red && {backgroundColor:colors.redLight},pressed&&neo.inset]}><Text style={{ color: color ?? colors.violet, fontWeight: '700', fontSize: 14 }}>{label}</Text></Pressable>;
}


function DoseProgress({ taken, total }: { taken: number; total: number }) {
  const motion = useMotionEnabled();
  const [width, setWidth] = useState(0);
  const [ratio] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (motion === null) return;
    if (!motion) {
      ratio.setValue(taken / total);
      return;
    }
    const fill = Animated.timing(ratio, {
      toValue: taken / total, duration: 550, easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    fill.start();
    return () => fill.stop();
  }, [motion, ratio, taken, total]);
  return <View accessibilityRole="progressbar" accessibilityLabel="Doses taken"
    accessibilityValue={{min:0, max:total, now:taken}}
    onLayout={e => setWidth(e.nativeEvent.layout.width)}
    style={{height:8, borderRadius:4, overflow:'hidden', backgroundColor:'#C8C3EA'}}>
    <Animated.View style={{height:8, borderRadius:4, backgroundColor:'#269975',
      transform:[{translateX:ratio.interpolate({inputRange:[0,1], outputRange:[-width,0]})}]}}/>
  </View>;
}

export function Today({ medicines, logs, day, onAdd, onSnooze, minutes, onMark, onUndo }: {
  medicines: Medicine[]; logs: DoseLog[]; day: string; onAdd: (date: string) => void;
  onSnooze?: (med: Medicine) => void; minutes: number;
  onMark: (m: Medicine, status: DoseStatus) => void; onUndo: (id: number) => void;
}) {
  const { colors, gradients, neo, s } = useStyles();

  const { displayTime, monday } = useDisplay();
  const [selection, setSelection] = useState<string | null>(null);
  const selected = selection ?? day;
  const today = selected === day;
  const past = selected < day;
  const date = new Date(selected + 'T12:00:00');
  function offset(days: number) {
    const next = new Date(date);
    next.setDate(date.getDate() + days);
    return next;
  }
  const week = Array.from({ length: 7 }, (_, i) => offset(i - weekIndex(date.getDay(), monday)));
  const daily = logs.filter(l => l.day === selected);
  const records = new Map(daily.map(log => [log.id, log]));
  const list = past ? [...daily].sort((a, b) => a.time.localeCompare(b.time)) : medicines.filter(m => !m.scheduled_dates || m.scheduled_dates.includes(selected));
  const taken = list.filter(m => records.get(m.id)?.status === 'Taken').length;
  const summary = past ? taken + ' taken, ' + (daily.length - taken) + ' skipped'
    : today ? taken + ' of ' + list.length + ' medicines marked taken'
    : list.length + (list.length === 1 ? ' medicine' : ' medicines') + ' scheduled';
  function select(d: Date) {
    const key = localDay(d);
    setSelection(key === day ? null : key);
  }

  return <Page title={today ? 'Today' : past ? 'Dose history' : 'Upcoming'} subtitle={date.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' })}>
    <LinearGradient colors={gradients.highlight} style={s.hero}>
      <View style={{ flex: 1, gap: 9 }}>
        <Text style={s.heroTitle}>{today ? 'Your daily care' : past ? 'Recorded doses' : 'Planned medicines'}</Text>
        <Text style={s.subtitle}>{summary}</Text>
        {today && list.length > 0 && <DoseProgress taken={taken} total={list.length}/>}
        <Pressable accessibilityRole="button" onPress={today ? () => onAdd(selected) : () => setSelection(null)} style={({pressed})=>[s.heroButton,pressed&&neo.inset]}>
          <Text style={{ fontWeight:'700', color:colors.white }}>{today ? 'Add medicine' : 'Back to today'}</Text>
        </Pressable>
      </View>
      <Ionicons name="calendar-outline" size={58} color={colors.violet}/>
    </LinearGradient>
    <View style={{ ...neo.panel, borderRadius: 20, padding:4 }}>
      <View style={[s.line, { paddingHorizontal: 6, paddingTop: 4 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week" style={s.weekButton} onPress={() => select(offset(-7))}>
          <Ionicons name="chevron-back" size={22} color={colors.violet}/>
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={s.label}>{date.toLocaleDateString('en-US', {month:'long', year:'numeric'})}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week" style={s.weekButton} onPress={() => select(offset(7))}>
          <Ionicons name="chevron-forward" size={22} color={colors.violet}/>
        </Pressable>
      </View>
      <View style={s.calendar}>{week.map(d => {
        const key = localDay(d);
        const active = key === selected;
        return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active }}
          accessibilityLabel={d.toLocaleDateString('en-US', {dateStyle:'full'})}
          onPress={() => select(d)} style={({pressed}) => [s.dateCell, key === day && {backgroundColor: colors.lavender},
            active && neo.selected, pressed && {opacity: .7}]}>
          <Text style={{ color: active ? colors.white : colors.muted, fontSize: 12 }}>{d.toLocaleDateString('en-US',{weekday:'short'})}</Text>
          <Text style={{ color: active ? colors.white : colors.ink, fontSize: 17, fontWeight:'800' }}>{d.getDate()}</Text>
        </Pressable>;
      })}</View>
    </View>
    {!past && !today && !!list.length && <Action label="+ Add medicine for this date" onPress={() => onAdd(selected)}/>}
    <Text accessibilityRole="header" style={s.section}>{today ? "Today's medicines" : past ? 'Dose records' : 'Schedule'}</Text>
    {past && !daily.length && <Card><Text style={s.body}>No doses were recorded on this date.</Text></Card>}
    {!past && !list.length && <Card><Ionicons name="medical-outline" size={32} color={colors.violet}/><Text style={s.cardTitle}>No medicines scheduled</Text><Text style={s.body}>No medicine is scheduled for this date.</Text><PrimaryButton title="Add medicine for this date" onPress={() => onAdd(selected)}/></Card>}
    {list.map(m => {
      const log = records.get(m.id);
      return <Card key={m.id}>
        <View style={s.line}><View style={s.medIcon}><Ionicons name="medical" color={colors.violet} size={23}/></View><View style={{ flex:1 }}><Text style={s.cardTitle}>{m.name}</Text><Text style={s.body}>{m.dose}</Text></View><Text style={s.time}>{displayTime(m.time)}</Text></View>
        {!today && !past ? <Text style={s.body}>Scheduled</Text> : log ? <View style={s.line}><Text style={[s.status, { color: log.status==='Taken' ? colors.green : colors.red }]}>{log.status}</Text>{today && <Action label="Undo" onPress={() => onUndo(m.id)}/>}</View> : <View style={s.actions}><Action label="✓ Taken" color={colors.green} onPress={() => onMark(m,'Taken')}/><Action label="Skip" color={colors.red} onPress={() => onMark(m,'Skipped')}/>{onSnooze && <Action label={'Snooze ' + minutes + ' min'} onPress={() => onSnooze(m)}/>}</View>}
      </Card>;
    })}
  </Page>;
}

export function Medicines({ medicines, onSave, onDelete, initialDate }: {
  initialDate?: string;
  medicines: Medicine[]; onSave: (input: Omit<Medicine,'id'>, id?: number) => Promise<void>; onDelete: (id:number) => Promise<void>;
}) {
  const { colors, neo, s, form } = useStyles();

  const { displayTime } = useDisplay();
  const [editing, setEditing] = useState<number | 'new' | null>(initialDate ? 'new' : null);
  const [dates, setDates] = useState<string[]>(initialDate ? [initialDate] : []);
  const [daily, setDaily] = useState(false);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [hour, setHour] = useState('');
  const [minutes, setMinutes] = useState('');
  const [period, setPeriod] = useState<Period | ''>('');
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [failed, setFailed] = useState(false);
  const time = toDailyTime(hour, minutes, period);
  const invalidHour = !toDailyTime(hour, '00', 'AM');
  const invalidMinutes = !toDailyTime('1', minutes, 'AM');

  function start(m?: Medicine) {
    const parts = splitDailyTime(m?.time);
    setEditing(m?.id ?? 'new');
    setName(m?.name ?? '');
    setDose(m?.dose ?? '');
    setHour(parts.hour);
    setMinutes(parts.minutes);
    setPeriod(parts.period);
    setDaily(!!m && m.scheduled_dates == null);
    setDates(m?.scheduled_dates ?? (m ? [localDay()] : []));
    setAttempted(false);
    setFailed(false);
  }

  async function submit() {
    setAttempted(true);
    if ((!daily && !dates.length) || busy || !name.trim() || !dose.trim() || !time) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSave({ name: name.trim(), dose: dose.trim(), time, scheduled_dates: daily ? null : dates }, typeof editing === 'number' ? editing : undefined);
      setEditing(null);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <ScrollView key={editing ?? 'list'} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
    contentContainerStyle={s.page}>
    <Text accessibilityRole="header" style={s.title}>{editing === null ? 'Medicines' : editing === 'new' ? 'Add medicine' : 'Edit medicine'}</Text>
    {editing !== null ? <>
      <Card>
        <Text style={s.label}>Medicine name</Text>
        <TextInput selectionColor={colors.accent} accessibilityLabel="Medicine name" editable={!busy} style={[s.input, attempted && !name.trim() && form.invalid]}
          value={name} onChangeText={setName} maxLength={100} placeholder="Name on the label" placeholderTextColor={colors.muted}/>
        {attempted && !name.trim() && <Text accessibilityRole="alert" style={form.error}>Enter the medicine name.</Text>}
        <Text style={s.label}>Prescribed dose</Text>
        <TextInput selectionColor={colors.accent} accessibilityLabel="Prescribed dose" editable={!busy} style={[s.input, attempted && !dose.trim() && form.invalid]}
          value={dose} onChangeText={setDose} maxLength={100} placeholder="Amount and unit as prescribed" placeholderTextColor={colors.muted}/>
        {attempted && !dose.trim() && <Text accessibilityRole="alert" style={form.error}>Enter the dose from your prescription.</Text>}
      </Card>
      <Card>
        <SchedulePicker dates={dates} daily={daily} disabled={busy} setDates={setDates} setDaily={setDaily}/>
      </Card>
      <Card>
        <View style={form.heading}>
          <Ionicons name="time-outline" size={22} color={colors.violet}/>
          <Text style={s.cardTitle}>Dose time</Text>
        </View>
        <View style={form.row}>
          <View style={form.field}>
            <Text style={form.caption}>Hour</Text>
            <TextInput selectionColor={colors.accent} accessibilityLabel="Hour" inputMode="numeric" editable={!busy} maxLength={2} placeholder="1-12"
              placeholderTextColor={colors.muted} selectTextOnFocus value={hour} onChangeText={setHour}
              style={[s.input, form.number, attempted && invalidHour && form.invalid]}/>
          </View>
          <Text style={form.colon}>:</Text>
          <View style={form.field}>
            <Text style={form.caption}>Minute</Text>
            <TextInput selectionColor={colors.accent} accessibilityLabel="Minute" inputMode="numeric" editable={!busy} maxLength={2} placeholder="00"
              placeholderTextColor={colors.muted} selectTextOnFocus value={minutes} onChangeText={setMinutes}
              style={[s.input, form.number, attempted && invalidMinutes && form.invalid]}/>
          </View>
          <View style={[form.toggle, attempted && !period && form.invalid]}>
            {(['AM','PM'] as const).map(p => <Pressable key={p} accessibilityRole="button" accessibilityState={{selected: period === p}}
              disabled={busy} onPress={() => setPeriod(p)} style={[form.option, period === p && neo.selected]}>
              <Text style={{fontWeight:'700', color: period === p ? colors.white : colors.violet}}>{p}</Text>
            </Pressable>)}
          </View>
        </View>
        {attempted && !time && <Text accessibilityRole="alert" style={form.error}>
          {invalidHour ? 'Enter an hour from 1 to 12.' : invalidMinutes ? 'Enter minutes from 00 to 59.' : 'Choose AM or PM.'}
        </Text>}
        <Text accessibilityLiveRegion="polite" style={time ? form.preview : s.body}>
          {time ? (daily ? 'Every day' : dates.length ? dateSummary(dates) : 'Choose dates above') + ' at ' + displayTime(time) : 'For 2:00, enter 2 and choose AM or PM. Blank minutes count as 00.'}
        </Text>
      </Card>
      {failed && <Text accessibilityRole="alert" style={form.error}>Could not save. Check your connection and try again.</Text>}
      <PrimaryButton loading={busy} title={busy ? 'Saving...' : editing === 'new' ? 'Save medicine' : 'Save changes'} onPress={submit} disabled={busy || (!daily && !dates.length)}/>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => setEditing(null)} style={{ minHeight:44, alignItems:'center', justifyContent:'center' }}>
        <Text style={{color:colors.violet,fontWeight:'700'}}>Cancel</Text>
      </Pressable>
    </> : <>
    <PrimaryButton title="+ Add medicine" onPress={() => start()}/>
    {!medicines.length && editing === null && <Card><Text style={s.cardTitle}>Your list is empty</Text><Text style={s.body}>Add a medicine and select its dates above.</Text></Card>}
    {medicines.map(m => <Card key={m.id}><View style={s.line}><View style={s.medIcon}><Ionicons name="medical-outline" color={colors.violet} size={24}/></View><View style={{ flex:1 }}><Text style={s.cardTitle}>{m.name}</Text><Text style={s.body}>{m.dose} · {displayTime(m.time)}</Text><Text style={form.caption}>{dateSummary(m.scheduled_dates ?? null)}</Text></View></View>
      <View style={s.actions}><Action label="Edit" onPress={() => start(m)}/><Action label="Delete" color={colors.red} onPress={() => Platform.OS === 'web' ? (window.confirm('Delete medicine? Existing dose history will be kept.') && void onDelete(m.id).then(() => { if (editing === m.id) setEditing(null); }).catch(() => window.alert('Could not delete medicine.'))) : Alert.alert('Delete medicine?', 'Existing dose history will be kept.', [{ text:'Cancel',style:'cancel' }, { text:'Delete',style:'destructive',onPress:()=>{ void onDelete(m.id).then(() => { if (editing === m.id) setEditing(null); }).catch(()=>Alert.alert('Could not delete','Please try again.')); } }])}/></View>
    </Card>)}
    </>}
  </ScrollView>;
}
export function History({ medicines, logs, day }: { medicines: Medicine[]; logs: DoseLog[]; day: string }) {
  const { colors, neo, s } = useStyles();

  const { displayTime } = useDisplay();
  const [filter,setFilter] = useState<'All'|DoseStatus>('All');
  const visible = historyRows(medicines, logs, day, filter);
  return <Page title="History" subtitle="Review your reminders and recorded doses">
    <View style={s.actions}>{(['All','Taken','Skipped'] as const).map(f=><Pressable key={f} accessibilityRole="button" accessibilityState={{ selected:filter===f }} style={[s.action,filter===f&&neo.selected]} onPress={()=>setFilter(f)}><Text style={{fontWeight:'700',color:filter===f?colors.white:colors.violet}}>{f}</Text></Pressable>)}</View>
    {!visible.length&&<Card><Text style={s.cardTitle}>{filter === 'All' ? 'No reminders yet' : 'No recorded doses'}</Text><Text style={s.body}>{filter === 'All' ? 'Add a medicine to see your reminders here.' : 'Taken and skipped doses from Today appear here.'}</Text></Card>}
    {visible.map(l=><Card key={l.id+'-'+l.day}><View style={s.line}><View style={{flex:1}}><Text style={s.cardTitle}>{l.name}</Text><Text style={s.body}>{l.dose} · {l.day} · {displayTime(l.time)}</Text></View><Text style={[s.status,{backgroundColor:l.status==='Taken'?colors.greenLight:l.status==='Skipped'?colors.redLight:l.status==='Unmarked'?colors.canvas:colors.lavender,color:l.status==='Taken'?colors.green:l.status==='Skipped'?colors.red:l.status==='Unmarked'?colors.muted:colors.violet}]}>{l.status}</Text></View></Card>)}
  </Page>;
}

const useStyles = themed(({ colors, gradients, typography, field, neo }) => {
  const s=StyleSheet.create({
   page:{padding:20,paddingBottom:36,gap:20},title:typography.heading,subtitle:typography.body,
   hero:{...neo.panel,borderRadius:25,padding:18,flexDirection:'row',alignItems:'center',gap:6},heroTitle:{fontSize:23,fontWeight:'800',color:colors.ink},heroButton:{...neo.accent,padding:12,borderRadius:18,alignSelf:'flex-start'},
   weekButton:{width:44,height:44,alignItems:"center",justifyContent:"center"},
   calendar:{flexDirection:'row',backgroundColor:colors.canvas,borderRadius:18,padding:6},dateCell:{flex:1,alignItems:'center',gap:5,paddingVertical:10,borderRadius:14},
   section:{fontSize:21,fontWeight:'800',color:colors.ink},card:{...neo.panel,borderRadius:22,padding:18,gap:16},cardTitle:{fontSize:18,fontWeight:'700',color:colors.ink},body:{color:colors.muted,fontSize:15,lineHeight:22},
   line:{flexDirection:'row',alignItems:'center',gap:12},medIcon:{...neo.button,backgroundColor:colors.lavender,width:44,height:44,borderRadius:15,alignItems:'center',justifyContent:'center'},time:{fontSize:13,fontWeight:'700',color:colors.muted},status:{fontSize:14,fontWeight:'700',paddingHorizontal:10,paddingVertical:6,borderRadius:14},
   actions:{flexDirection:'row',gap:12,flexWrap:'wrap'},action:{...neo.button,minHeight:44,justifyContent:'center',paddingHorizontal:14,paddingVertical:10,borderRadius:14},label:{fontSize:15,fontWeight:'700',color:colors.ink},input:field,
  });
  const form = StyleSheet.create({
    heading: { flexDirection:'row', alignItems:'center', gap:8 },
    row: { flexDirection:'row', flexWrap:'wrap', gap:6, alignItems:'flex-end' },
    field: { flex:1, minWidth:54, gap:6 },
    caption: { textAlign:'center', color:colors.muted, fontWeight:'600', fontSize:13 },
    number: { textAlign:'center', fontSize:18, fontWeight:'600', padding:4, minHeight:54 },
    colon: { fontSize:22, fontWeight:'700', color:colors.muted, lineHeight:54 },
    toggle: { ...neo.inset, flexDirection:'row', borderRadius:14, padding:4, borderWidth:1, borderColor:colors.border },
    option: { minWidth:46, minHeight:44, justifyContent:'center', alignItems:'center', borderRadius:10 },
    invalid: { borderColor:colors.red },
    error: { color:colors.red, lineHeight:20 },
    preview: { backgroundColor:colors.lavender, padding:12, borderRadius:12, fontWeight:'700', color:colors.violet },
  });
  return { colors, neo, s, form, gradients };
});
