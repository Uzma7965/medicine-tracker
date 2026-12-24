import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMotionEnabled } from './Loading';
import { themed } from '../theme';

type Props = { children: ReactNode; signup: boolean; busy: boolean; split: boolean; onBackToLogin?: () => void };
const native = Platform.OS !== 'web';

export default function AccountPanel({ children, signup, busy, split, onBackToLogin }: Props) {
  const { colors, s } = useStyles();

  const forgot = !!onBackToLogin;
  const { width } = useWindowDimensions();
  const wide = split && width >= 800;
  const motion = useMotionEnabled();
  const [phase] = useState(() => new Animated.Value(0));
  const [leaving, setLeaving] = useState(false);
  const [card, setCard] = useState({ width: 0, height: 0 });

  // Both routes meet at the same fully covered frame.
  useEffect(() => {
    if (!split) return;
    const destination = signup ? '/login' : '/signup';
    if (motion === false) {
      phase.setValue(1);
      if (leaving) router.replace(destination);
      return;
    }
    if (!motion || !card.width) return;
    const animation = Animated.timing(phase, {
      toValue: leaving ? 0 : 1, duration: leaving ? 640 : 800,
      easing: leaving ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: native,
    });
    animation.start(({ finished }) => {
      if (finished && leaving) router.replace(destination);
    });
    return () => animation.stop();
  }, [motion, phase, split, signup, leaving, card.width]);

  const side = signup ? 1 : -1;
  const diameter = Math.max(card.width, 1);
  const travel = phase.interpolate({ inputRange: [0, 1], outputRange: [-side * diameter / 2, 0] });
  const scale = phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: [2, 1.12, 1] });
  const fade = phase.interpolate({ inputRange: [0, 0.86, 1], outputRange: [0, 0, 1] });
  const pop = phase.interpolate({ inputRange: [0, 0.8, 0.985, 1], outputRange: [0, 0, 1.07, 1] });
  const lift = phase.interpolate({ inputRange: [0, 1], outputRange: [wide ? 75 : 36, 0] });
  const orb = (size: number, x: number, bottom: number) => (
    <Animated.View pointerEvents="none" style={[s.orb, { width: size, height: size, borderRadius: size / 2,
      bottom, transform: [{ scale: pop }] }, signup ? { right: x } : { left: x }]}>
      <LinearGradient colors={[colors.lavender, '#A795F6', colors.violet]} start={{x:0.2,y:0}} end={{x:0.8,y:1}}
        style={{ flex: 1, borderRadius: size / 2 }} />
    </Animated.View>
  );

  return <View style={[s.shell, wide && { maxWidth: 980 }, !split && { maxWidth: 440 }]}>
    <View onLayout={({nativeEvent:{layout}}) => setCard({width:layout.width, height:layout.height})}
      pointerEvents={leaving ? 'none' : 'auto'}
      style={[s.clip, split && !card.width && { backgroundColor: colors.violet },
        wide && { flexDirection: signup ? 'row' : 'row-reverse', minHeight: 610 }]}>
      <Animated.View style={[s.form, wide && { width: '50%', padding: 40 },
        split && { opacity: fade, transform: [{ translateY: lift }] }]}>
        {children}
      </Animated.View>
      {split && <>
        <Animated.View pointerEvents="none" style={[s.wave, wide ? {
          width: diameter, height: diameter, borderRadius: diameter / 2,
          top: card.height * 0.25 - diameter / 2, left: signup ? diameter / 2 : -diameter / 2,
          transform: [{ translateX: travel }, { scale }],
        } : { left: 0, right: 0, top: 0, height: 195, borderBottomLeftRadius: 62, borderBottomRightRadius: 62,
          transform: [{ translateY: phase.interpolate({inputRange:[0,1],outputRange:[card.height/2-98,0]}) },
            { scale: phase.interpolate({inputRange:[0,1],outputRange:[card.height/195+1,1]}) }] }]}>
          <LinearGradient colors={['#AA96FA', '#7656DC', '#583CC0']} start={{x:0.15,y:0}} end={{x:0.8,y:1}}
            style={StyleSheet.absoluteFill} />
        </Animated.View>
        {wide ? <>
          {orb(diameter * 0.24, -diameter * 0.035, -diameter * 0.065)}
          {orb(diameter * 0.19, diameter * 0.235, card.height * 0.14)}
          {orb(diameter * 0.14, diameter * 0.92, -diameter * 0.065)}
        </> : <>
          {orb(76, -26, card.height - 195)}
          {orb(36, 34, card.height - 166)}
          {orb(64, diameter - 38, card.height - 47)}
        </>}
        <Animated.View style={[s.prompt, wide && { width: '50%', height: 'auto', paddingTop: 0, paddingBottom: 140 },
          { opacity: fade }]}>
          <Text style={[s.greeting, wide && { fontSize: 32 }]}>{forgot ? 'Account recovery' : signup ? 'Hello, friend!' : 'Welcome back!'}</Text>
          <Text style={s.caption}>{forgot ? 'Remember your password?' : signup ? 'Already have an account?' : 'New to Medicine Time?'}</Text>
          <Pressable accessibilityRole="button" disabled={busy || leaving} onPress={onBackToLogin ?? (() => setLeaving(true))}
            style={({ pressed }) => [s.button, pressed && { opacity: 0.8 }]}>
            <Text style={s.label}>{forgot ? 'Back to sign in' : signup ? 'Sign in' : 'Create account'}</Text>
          </Pressable>
        </Animated.View>
      </>}
    </View>
  </View>;
}

const useStyles = themed(({ neo, colors }) => {
  const s = StyleSheet.create({
    shell: { ...neo.panel, width: '100%', maxWidth: 520, borderRadius: 26 },
    clip: { borderRadius: 26, overflow: 'hidden', flexDirection: 'column-reverse' },
    form: { padding: 22, gap: 12, justifyContent: 'center' },
    wave: { position: 'absolute', overflow: 'hidden' },
    orb: { position: 'absolute', boxShadow: '0 10px 24px rgba(65,39,149,0.24)' },
    prompt: { alignItems: 'center', justifyContent: 'center', gap: 8, height: 195, paddingHorizontal: 12 },
    greeting: { fontSize: 22, color: colors.white, fontWeight: '800', textAlign: 'center' },
    caption: { color: colors.white, textAlign: 'center', fontSize: 15 },
    button: { minHeight: 44, justifyContent: 'center', borderRadius: 24, paddingHorizontal: 26, marginTop: 6, backgroundColor: colors.lavender },
    label: { fontWeight: '700', color: colors.violet, fontSize: 15 },
  });
  return { colors, s };
});
