import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { themed, useAppearance } from '../theme';

export function useMotionEnabled() {
  const { reduceMotion } = useAppearance();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    const update = (reduced: boolean) => { if (active) setEnabled(!reduced); };
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => update(true));
    return () => { active = false; listener?.remove(); };
  }, []);
  return reduceMotion ? false : enabled;
}

// The adjacent text keeps the status visible with reduced motion.
export function Spinner({ color }: { color?: string }) {
  const { colors } = useStyles();



  const enabled = useMotionEnabled();
  return enabled ? <ActivityIndicator accessible={false} size="small" color={color ?? colors.violet} /> : null;
}

export function RecordsSkeleton({ title }: { title: string }) {
  const { s } = useStyles();

  const enabled = useMotionEnabled();
  const [progress] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!enabled || !width) return;
    const loop = Animated.loop(Animated.timing(progress, {
      toValue: 1, duration: 1450, easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    }));
    loop.start();
    return () => loop.stop();
  }, [enabled, progress, width]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-width, width] });
  return <View style={s.page} accessible accessibilityRole="progressbar"
    accessibilityLabel={'Loading ' + title} accessibilityState={{ busy: true }}>
    <Text style={s.title}>{title}</Text>
    <Text style={s.status}>Loading records…</Text>
    <View style={s.cards} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      {[0, 1, 2].map(i => <View key={i} style={s.card}>
        <View style={s.clip}>
          <View style={s.icon} />
          <View style={s.lines}>
            <View style={[s.line, { width: i === 1 ? '55%' : '75%' }]} />
            <View style={[s.line, { width: '40%', height: 10 }]} />
          </View>
          {enabled && width > 0 && <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
            <LinearGradient style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.25 }}
              colors={['#ffffff00', '#ffffff85', '#ffffff00']} />
          </Animated.View>}
        </View>
      </View>)}
    </View>
  </View>;
}

const useStyles = themed(({ neo, colors }) => {
  const s = StyleSheet.create({
    page: { padding: 20, gap: 20, flex: 1, overflow: 'hidden' },
    title: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: colors.ink },
    status: { color: colors.muted, fontSize: 15, lineHeight: 22 },
    cards: { gap: 20 },
    card: { ...neo.panel, borderRadius: 22 },
    clip: { borderRadius: 22, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', padding: 20, gap: 16 },
    icon: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.lavender },
    lines: { flex: 1, gap: 10 },
    line: { height: 15, borderRadius: 8, backgroundColor: colors.border },
  });
  return { colors, s };
});
