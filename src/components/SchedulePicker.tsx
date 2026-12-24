import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { themed } from '../theme';
import { localDay } from '../db/database';

export function dateSummary(dates: string[] | null) {
  if (!dates) return 'Every day';
  return dates.map(key => new Date(key + 'T12:00:00').toLocaleDateString('en-US',
    { month: 'short', day: 'numeric', year: 'numeric' })).join('  /  ');
}

type Props = {
  dates: string[];
  daily: boolean;
  disabled: boolean;
  setDates: (dates: string[]) => void;
  setDaily: (daily: boolean) => void;
};

export default function SchedulePicker({ dates, daily, disabled, setDates, setDaily }: Props) {
  const { c, s } = useStyles();

  const today = localDay();
  const [month, setMonth] = useState(() => new Date((dates[0] || today) + 'T12:00:00'));
  const at = (day: number, shift = 0) => new Date(month.getFullYear(), month.getMonth() + shift, day, 12);
  const offset = at(1).getDay();
  const count = at(0, 1).getDate();
  const back = at(0) < new Date(today + 'T00:00:00');
  function toggle(key: string) {
    setDates(dates.includes(key) ? dates.filter(d => d !== key) : [...dates, key].sort());
  }

  return <View style={{gap: 12}}>
    <View style={s.line}>
      <Ionicons name="calendar-outline" size={21} color={c.violet}/>
      <Text style={s.title}>When do you take it?</Text>
    </View>
    <View style={s.switch}>
      {[false, true].map(value => <Pressable key={String(value)} accessibilityRole="button"
        accessibilityState={{selected: daily === value}} disabled={disabled} onPress={() => setDaily(value)}
        style={[s.choice, daily === value && s.active]}>
        <Text style={{fontWeight:'700', color:daily === value ? c.white : c.violet}}>{value ? 'Every day' : 'Choose dates'}</Text>
      </Pressable>)}
    </View>
    {!daily && <>
      <Text style={s.body}>Tap one or more dates. Tap again to remove a date.</Text>
      <View style={[s.line, {justifyContent:'space-between'}]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" disabled={disabled || back} onPress={() => setMonth(at(1,-1))} style={s.arrow}>
          <Ionicons name="chevron-back" size={21} color={back ? c.border : c.violet}/>
        </Pressable>
        <Text accessibilityLiveRegion="polite" style={s.title}>{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" disabled={disabled} onPress={() => setMonth(at(1,1))} style={s.arrow}>
          <Ionicons name="chevron-forward" size={21} color={c.violet}/>
        </Pressable>
      </View>
      <View style={{flexDirection:'row', flexWrap:'wrap'}}>
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(label => <Text key={label} style={s.weekday}>{label}</Text>)}
        {Array.from({length:offset + count}, (_, i) => {
          if (i < offset) return <View key={i} style={s.cell}/>;
          const date = at(i - offset + 1);
          const key = localDay(date);
          const selected = dates.includes(key);
          const locked = disabled || (key < today && !selected);
          return <Pressable key={key} disabled={locked} accessibilityRole="button"
            accessibilityLabel={date.toLocaleDateString('en-US',{dateStyle:'full'})}
            accessibilityState={{selected, disabled:locked}} onPress={() => toggle(key)} style={s.cell}>
            <View style={[s.day, key === today && {borderWidth:1,borderColor:c.violet}, selected && s.active]}>
              <Text style={{fontWeight:'600',color:selected ? c.white : locked ? '#A39DAF' : c.ink}}>{date.getDate()}</Text>
            </View>
          </Pressable>;
        })}
      </View>
      <View style={[s.line,{justifyContent:'space-between'}]}>
        <Text accessibilityLiveRegion="polite" style={[s.body,{flex:1,color:dates.length ? c.violet : c.red}]}>
          {dates.length ? dateSummary(dates) : 'Select at least one date.'}
        </Text>
        {!!dates.length && <Pressable accessibilityRole="button" disabled={disabled} onPress={() => setDates([])} style={s.arrow}>
          <Text style={{color:c.violet,fontWeight:'600'}}>Clear</Text>
        </Pressable>}
      </View>
    </>}
    {daily && <Text style={s.body}>Repeats every day until you change the schedule.</Text>}
  </View>;
}

const useStyles = themed(({ neo, colors: c }) => {
  const s = StyleSheet.create({
    line:{flexDirection:'row', alignItems:'center', gap:8},
    title:{fontSize:16, fontWeight:'700', color:c.ink},
    body:{fontSize:14,lineHeight:21,color:c.muted},
    switch:{...neo.inset,flexDirection:'row',padding:4,borderRadius:14},
    choice:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:11},
    active:{...neo.selected},
    arrow:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},
    weekday:{width:'14.28%',textAlign:'center',color:c.muted,fontSize:13,paddingBottom:6},
    cell:{width:'14.28%',height:44,alignItems:'center',justifyContent:'center'},
    day:{width:'96%',maxWidth:40,height:38,alignItems:'center',justifyContent:'center',borderRadius:13},
  });
  return { c, s };
});
