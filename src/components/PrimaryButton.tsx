import { Spinner } from './Loading';
import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { themed } from '../theme';

export default function PrimaryButton({ title, onPress, loading = false, disabled = false }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const { colors, neo, styles } = useStyles();

  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading, busy: loading }} onPress={onPress} disabled={disabled || loading}
    style={({ pressed }) => [styles.button, pressed && neo.selected, (pressed || (disabled && !loading)) && { opacity: .65 }]}>
    {loading && <Spinner color={colors.white} />}
    <Text style={styles.label}>{title}</Text>
  </Pressable>;
}

const useStyles = themed(({ colors, neo }) => {
  const styles = StyleSheet.create({
    button: { ...neo.accent, flexDirection: 'row', gap: 8, borderRadius: 22, minHeight: 54, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
    label: { flexShrink: 1, color: colors.white, fontWeight: '700', fontSize: 16, textAlign: 'center' },
  });
  return { colors, neo, styles };
});
