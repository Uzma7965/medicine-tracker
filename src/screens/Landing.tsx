import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useMotionEnabled } from '../components/Loading';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { themed } from '../theme';

type Icon = ComponentProps<typeof Ionicons>['name'];


export function BrandMark() {
  const { gradients, ink, s } = useStyles();

  return <LinearGradient colors={gradients.brand} style={s.mark}>
    <Ionicons name="time-outline" size={29} color="white"/>
    <View style={s.plus}><Ionicons name="add" size={14} color={ink}/></View>
  </LinearGradient>;
}





function Preview({ compact, short }: { compact: boolean; short: boolean }) {
  const { c, gradients, neo, muted, doses, s, violet } = useStyles();

  const [taken, setTaken] = useState([true, false, false]);
  const count = taken.filter(Boolean).length;
  const next = taken.indexOf(false);
  return <LinearGradient colors={gradients.highlight} start={{x:0,y:0}} end={{x:1,y:1}}
    style={[s.scene, short && { paddingVertical: 26 }, compact && { paddingHorizontal: 12, paddingVertical: 34, borderRadius: 26 }]}>
    <View pointerEvents="none" style={s.orbit}/>
    <View pointerEvents="none" style={[s.orbit, { width: 570, height: 570, borderRadius: 285 }]}/>
    <Ionicons name="sparkles" color="#FFF9DA" size={compact ? 23 : 32} style={{ position:'absolute', left:'6%', top:compact ? 5 : '8%' }}/>
    <View style={[s.demo, short && { padding: 18 }, compact && {padding:15, width:'100%'}]}>
      <View style={s.between}>
        <Text style={s.demoTitle}>Today</Text>
        <Text style={s.sample}>Sample schedule</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={s.progressText}>{count} of 3 doses taken</Text>
      <View style={s.track}>{taken.map((done,i) => <View key={i} style={[s.bar, done && {backgroundColor:'#36AB87'}]}/>)}</View>
      {doses.map(([icon, title, time, bg, color],i) => {
        const done = taken[i];
        const active = next === i;
        return <Pressable key={title} accessibilityRole="checkbox" accessibilityState={{ checked: done }}
          accessibilityLabel={title + ' sample dose at ' + time} onPress={() => setTaken(old => old.map((v,j) => j === i ? !v : v))}
          style={({pressed}) => [s.dose, short && { minHeight: 56, paddingVertical: 6 }, compact && {paddingHorizontal:5,gap:5}, active && neo.inset,pressed && {opacity:0.65}]}>
          <View style={[s.symbol,{backgroundColor:bg}]}><Ionicons name={icon} size={21} color={color}/></View>
          <View style={{flex:1,gap:3}}>
            <Text style={s.doseTitle}>{title}</Text>
            <Text style={s.time}>{time}</Text>
          </View>
          <Text style={{color:done ? c.green : active ? violet : muted,fontSize:12,fontWeight:'600'}}>
            {done ? 'Taken' : active ? 'Up next' : 'Later'}
          </Text>
          <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={done ? '#239873' : active ? violet : '#BDB7CE'}/>
        </Pressable>;
      })}
      <Text style={s.hint}>{count === 3 ? 'All done! Tap a dose to undo.' : 'Tap a sample dose to mark it taken.'}</Text>
    </View>
      <LinearGradient pointerEvents="none" colors={['#FFCE86','#FF985F']} style={[s.bell,compact && {width:38,height:38,borderRadius:13,top:4,right:9}]}>
        <Ionicons name="notifications" size={compact ? 24 : 37} color="white"/>
      </LinearGradient>
      <View pointerEvents="none" style={[s.pill,compact && {width:46,height:21,bottom:12,left:10}]}>
        <LinearGradient colors={['#AF9AFF','#613AD3']} style={{flex:1}}/>
        <LinearGradient colors={['#FFFFFF','#E9DFFD']} style={{flex:1}}/>
      </View>
  </LinearGradient>;
}

export default function Landing({ onStart }: { onStart: () => void }) {
  const { gradients, ink, violet, features, s } = useStyles();

  const motion = useMotionEnabled();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (motion === null) return;
    if (!motion) {
      progress.setValue(1);
      return;
    }
    const entrance = Animated.timing(progress, {
      toValue: 1, duration: 780, easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    entrance.start();
    return () => entrance.stop();
  }, [motion, progress]);

  function reveal(start: number, distance: number) {
    const phase = progress.interpolate({
      inputRange: [start, start + 0.175, start + 0.35, start + 0.525, start + 0.7],
      outputRange: [0, 0.58, 0.875, 0.984, 1], extrapolate: 'clamp',
    });
    return {
      opacity: phase,
      transform: [{ translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
    };
  }
  const { width, height } = useWindowDimensions();
  const { top, bottom, left, right } = useSafeAreaInsets();
  const available = width - left - right;
  const gutter = Math.max(14, Math.round(available * 0.045));
  const contentWidth = available - gutter * 2;
  const wide = contentWidth >= 800;
  const gap = wide ? Math.round(contentWidth * 0.04) : 30;
  const short = wide && height - top - bottom < 800;
  const columnWidth = wide ? (contentWidth - gap) / 2 : contentWidth;
  const size = Math.min(columnWidth / 8, wide ? (short ? 56 : 64) : 48);
  const heroMargin = wide ? Math.max(20, Math.min(46, (height - 630) / 4)) : 32;
  return <LinearGradient colors={gradients.page} style={{flex:1}}>
    <ScrollView contentContainerStyle={{ flexGrow:1, paddingTop:top+18, paddingBottom:bottom+24, paddingLeft:left+gutter, paddingRight:right+gutter }}>
      <View style={s.wrap}>
        <View style={s.between}>
          <View style={[s.brand,{flexShrink:1}]}><BrandMark/><Text style={[s.brandText,{flexShrink:1},width<400 && {fontSize:16}]}>Medicine Time</Text></View>
          <Link href="/login" asChild><Pressable style={({pressed}) => [s.signin, !wide && Platform.OS === 'android' && __DEV__ && {marginRight:40}, pressed && s.pressed]}>
            <Text style={{fontSize:15,fontWeight:'700',color:violet}}>Sign in</Text>
          </Pressable></Link>
        </View>
        <View style={{flexDirection:wide?'row':'column',flexGrow:wide?1:0,alignItems:'center',gap,marginVertical:heroMargin}}>
          <Animated.View style={[s.copy, reveal(0, wide ? 20 : 12), short && { gap: 15 }, wide ? {flex:1} : {width:'100%',alignItems:'center'}]}>
            <View style={s.badge}><Ionicons name="heart" color={violet} size={15}/><Text style={s.badgeText}>Your daily medicine tracker</Text></View>
            <Text accessibilityRole="header" style={{fontSize:size,letterSpacing:-size*.028,lineHeight:Math.ceil(size*1.14),fontWeight:'700',color:ink,textAlign:wide?'left':'center'}}>
              Your medicines,{'\n'}<Text style={{color:violet}}>on your time.</Text>
            </Text>
            <Text style={[s.intro, short && { fontSize: 17, lineHeight: 26 }, !wide && {textAlign:'center',fontSize:16,lineHeight:24}]}>
              Plan your doses, get reminders and check what you’ve already taken. All in one place.
            </Text>
            <Pressable accessibilityRole="button" onPress={onStart} style={({pressed}) => [s.cta,!wide && {width:'100%'},pressed && s.pressed]}>
              <Text style={s.ctaText}>Create account</Text><Ionicons name="arrow-forward" size={21} color="white"/>
            </Pressable>
          </Animated.View>
          <Animated.View style={[wide ? {flex:1} : {width:'100%'}, reveal(0.15, wide ? 32 : 16)]}>
            <Preview short={short} compact={columnWidth < 510}/>
          </Animated.View>
        </View>
        <Animated.View style={[s.features,reveal(0.3, 12),short && {paddingTop:20},{flexDirection:wide?'row':'column',gap:wide?24:23}]}>
          {features.map(([icon,title,body,bg,color]) => <View key={title} style={[s.feature,wide && {flex:1}]}>
            <View style={[s.symbol,{backgroundColor:bg}]}><Ionicons name={icon} color={color} size={23}/></View>
            <View style={{flex:1,gap:5}}><Text style={s.featureTitle}>{title}</Text><Text style={s.detail}>{body}</Text></View>
          </View>)}
        </Animated.View>
        <Text style={s.footer}>Medicine Time is a tracking tool. Always follow your healthcare professional’s instructions.</Text>
      </View>
    </ScrollView>
  </LinearGradient>;
}

const useStyles = themed(({ colors: c, gradients, neo }) => {
  const { ink, accent: violet, muted } = c;
  const features: [Icon, string, string, string, string][] = [
    ['calendar-outline', 'Flexible schedules', 'Choose specific dates or repeat a medicine every day.', '#EEE9FF', violet],
    ['notifications-outline', 'Early reminders', 'Get a heads-up two or three hours before your dose.', '#FFEADB', '#AD5225'],
    ['checkmark-done-outline', 'Dose history', 'See what you took, what you skipped and what’s next.', '#DCF5EC', '#14765C'],
  ];
  const doses: [Icon, string, string, string, string][] = [
    ['sunny-outline', 'Morning', '8:00 AM', '#FFF0DA', '#B56416'],
    ['partly-sunny-outline', 'Afternoon', '2:00 PM', '#FFE6E9', '#BC4967'],
    ['moon-outline', 'Evening', '8:00 PM', '#ECE7FF', violet],
  ];
  const s=StyleSheet.create({
    wrap:{width:'100%',flexGrow:1},
    between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
    brand:{flexDirection:'row',alignItems:'center',gap:8},
    mark:{...neo.accent,width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},
    plus:{position:'absolute',right:-3,bottom:-2,backgroundColor:'#ADEFD8',borderRadius:9,padding:1},
    brandText:{fontSize:20,fontWeight:'800',letterSpacing:-.6,color:ink},
    signin:{paddingHorizontal:12,minHeight:44,borderRadius:24,...neo.button,justifyContent:'center'},
    copy:{alignItems:'flex-start',gap:20},
    badge:{flexDirection:'row',alignItems:'center',gap:7,...neo.inset,borderRadius:30,paddingVertical:8,paddingHorizontal:14},
    badgeText:{color:c.violet,fontWeight:'600',fontSize:13},
    intro:{fontSize:19,lineHeight:29,maxWidth:450,color:muted},
    cta:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:18,borderRadius:17,minHeight:58,paddingHorizontal:27,marginTop:7,...neo.accent},
    ctaText:{color:'white',fontSize:17,fontWeight:'700'},
    pressed:{opacity:.75},
    scene:{overflow:'hidden',alignItems:'center',justifyContent:'center',borderRadius:40,paddingVertical:54,paddingHorizontal:35},
    orbit:{position:'absolute',width:450,height:450,borderRadius:225,borderColor:'#FFFFFF80',borderWidth:1.5},
    demo:{width:'78%',...neo.panel,borderRadius:26,padding:23},
    demoTitle:{color:ink,fontSize:24,fontWeight:'800',letterSpacing:-.8},
    sample:{color:violet,fontSize:12,fontWeight:'600',backgroundColor:c.lavender,borderRadius:16,paddingHorizontal:10,paddingVertical:6},
    progressText:{color:muted,fontSize:13,marginTop:7},
    track:{flexDirection:'row',gap:5,marginTop:10,marginBottom:10},
    bar:{flex:1,height:6,borderRadius:8,backgroundColor:'#EEEAF7'},
    dose:{flexDirection:'row',alignItems:'center',gap:10,padding:10,minHeight:66,borderRadius:16,borderWidth:1,borderColor:'transparent',marginTop:4},
    symbol:{...neo.button,width:42,height:42,borderRadius:14,justifyContent:'center',alignItems:'center'},
    doseTitle:{fontSize:15,fontWeight:'700',color:ink},
    time:{fontSize:13,color:muted},
    hint:{fontSize:12,textAlign:'center',color:muted,marginTop:14},
    bell:{position:'absolute',top:12,right:'6%',width:58,height:58,borderRadius:23,alignItems:'center',justifyContent:'center',transform:[{rotate:'13deg'}],boxShadow:'0 10px 17px #A9513926'},
    pill:{position:'absolute',left:'3%',bottom:28,width:76,height:34,borderRadius:24,overflow:'hidden',flexDirection:'row',transform:[{rotate:'-38deg'}],boxShadow:'0 7px 15px #482B9526'},
    features:{borderTopWidth:1,borderTopColor:'#E3DDF0',paddingTop:30},
    feature:{...neo.panel,padding:16,borderRadius:20,flexDirection:'row',gap:14},
    featureTitle:{color:ink,fontSize:17,fontWeight:'700'},
    detail:{fontSize:14,lineHeight:21,color:muted},
    footer:{fontSize:12,lineHeight:18,textAlign:'center',marginTop:20,color:muted},
  });
  return { gradients, ink, violet, features, doses, s, c, neo, muted };
});
