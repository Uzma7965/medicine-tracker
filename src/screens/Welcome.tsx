import { BrandMark } from './Landing';
import { useMotionEnabled } from '../components/Loading';
import React, { useEffect, useState } from 'react';
import { View, Animated, StyleSheet, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { themed } from '../theme';

export function Splash() {
  const { neo, gradients, styles } = useStyles();
  const motion = useMotionEnabled();

  const [scale] = useState(() => new Animated.Value(.78));
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (motion === null) return;
    if (!motion) {
      scale.setValue(1);
      opacity.setValue(1);
      return;
    }
    const animation = Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [scale, opacity, motion]);
  return <LinearGradient colors={gradients.page} style={styles.splash}>
    <Animated.View style={{ opacity, transform: [{ scale }], alignItems: 'center' }}>
      <View style={{...neo.panel,padding:16,borderRadius:28}}><BrandMark/></View>
      <Text style={styles.wordmark}>Medicine Time</Text>
      <Text style={styles.tagline}>Your medicine, right on time.</Text>
    </Animated.View>
  </LinearGradient>;
}

const useStyles = themed(({ neo, colors, gradients }) => {
  const styles = StyleSheet.create({
    splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    wordmark: { fontSize: 30, fontWeight: '800', color: colors.ink, marginTop: 22 },
    tagline: { fontSize: 15, color: colors.muted, marginTop: 8 },
  });
  return { neo, colors, gradients, styles };
});
