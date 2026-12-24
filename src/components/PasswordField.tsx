import { useState } from 'react';
import { Text, TextInput, Pressable, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { themed } from '../theme';

type Props = { label: string; value: string; onChange: (v: string) => void; existing?: boolean };

export default function PasswordField({ label, value, onChange, existing }: Props) {
  const { colors, typography, styles } = useStyles();

  const [visible, setVisible] = useState(false);
  return <View style={{ gap: 8 }}>
    <Text style={typography.label}>{label}</Text>
    <View style={styles.row}>
      <TextInput selectionColor={colors.accent} placeholderTextColor={colors.muted} accessibilityLabel={label} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false}
        autoComplete={existing ? 'current-password' : 'new-password'} placeholder={existing ? '' : 'At least 8 characters'}
        value={value} onChangeText={onChange} style={styles.input} />
      <Pressable accessibilityRole="button" accessibilityLabel={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
        onPress={() => setVisible(v => !v)} style={styles.eye}>
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.violet}/>
      </Pressable>
    </View>
  </View>;
}

const useStyles = themed(({ neo, colors, typography }) => {
  const styles = StyleSheet.create({
    row: { ...neo.inset, flexDirection:'row', alignItems:'center', borderWidth:1, borderColor:colors.border, borderRadius:12 },
    input: { flex:1, minWidth:0, padding:14, fontSize:16, color:colors.ink },
    eye: { width:48, height:48, alignItems:'center', justifyContent:'center' },
  });
  return { colors, typography, styles };
});
