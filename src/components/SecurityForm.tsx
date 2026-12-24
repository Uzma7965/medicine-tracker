import { useState } from 'react';
import { Text, TextInput, View, Pressable } from 'react-native';
import { themed } from '../theme';
import { supabase } from '../db/client';
import PasswordField from './PasswordField';
import PrimaryButton from './PrimaryButton';

const useStyles = themed(theme => theme);
export default function SecurityForm({ deleting, onCancel }: { deleting: boolean; onCancel: () => void }) {
  const { colors, field, typography } = useStyles();
  const [password, current] = useState('');
  const [next, change] = useState('');
  const [confirmation, confirm] = useState('');
  const [error, fail] = useState('');
  const [done, finish] = useState(false);
  const [busy, wait] = useState(false);
  async function submit() {
    if (busy || !supabase || !password) return;
    if (deleting && confirmation !== 'DELETE') return fail('Type DELETE to confirm.');
    if (!deleting && (next.length < 8 || next === password || next !== confirmation))
      return fail('Use a different password of at least 8 characters and match both fields.');
    wait(true);
    fail('');
    try {
      if (deleting) {
        const result = await supabase.functions.invoke('delete-account', { body: { password, confirmation } });
        if (result.error || !result.data?.deleted) return fail('Deletion not confirmed. Check your password and account service.');
        finish(true);
        await supabase.auth.signOut({ scope: 'local' });
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user?.email) return fail('Please sign in again before changing your password.');
        // Supabase projects can make current_password verification optional.
        const verified = await supabase.auth.signInWithPassword({ email: user.email, password });
        if (verified.error || verified.data.user?.id !== user.id) return fail('Could not verify the current password.');
        const { error } = await supabase.auth.updateUser({ current_password: password, password: next });
        if (error) return fail(error.message);
        finish(true);
      }
      current(''); change(''); confirm('');
    } catch { fail('Request failed. Check your connection.'); }
    finally { wait(false); }
  }
  return <View style={{gap:14}}>
    {done ? <Text accessibilityRole="alert" style={typography.label}>{deleting ? 'Account deleted.' : 'Password changed.'}</Text> : <>
      {deleting && <Text style={{color:colors.red}}>This permanently deletes your account, medicines, dose history and journal. Downloaded reports remain on your devices. This cannot be undone.</Text>}
      <PasswordField label="Current password" existing value={password} onChange={current}/>
      {deleting ? <TextInput accessibilityLabel="Type DELETE to confirm" placeholder="Type DELETE to confirm"
        placeholderTextColor={colors.muted} autoCapitalize="characters" style={field} value={confirmation} onChangeText={confirm}/> : <>
        <PasswordField label="New password" value={next} onChange={change}/>
        <PasswordField label="Confirm new password" value={confirmation} onChange={confirm}/>
      </>}
      {!!error && <Text accessibilityRole="alert" style={{color:colors.red}}>{error}</Text>}
      <PrimaryButton disabled={!password || (deleting && confirmation !== 'DELETE')} loading={busy}
        title={deleting ? 'Permanently delete account' : 'Change password'} onPress={submit}/>
    </>}
    <Pressable disabled={busy} accessibilityRole="button" onPress={onCancel}>
      <Text style={{padding:12,textAlign:'center',color:colors.violet}}>{done ? 'Done' : 'Cancel'}</Text>
    </Pressable>
  </View>;
}
