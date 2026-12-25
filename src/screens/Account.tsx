import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, StyleSheet, Pressable } from 'react-native';
import AccountPanel from '../components/AccountPanel';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import PrimaryButton from '../components/PrimaryButton';
import PasswordField from '../components/PasswordField';
import { supabase } from '../db/client';
import { themed } from '../theme';

type Mode = 'login' | 'signup' | 'verify' | 'forgot' | 'recover' | 'reset' | 'done';
const titles = { login:'Sign in', signup:'Create your account', verify:'Verify your email',
  forgot:'Forgot password?', recover:'Check your email', reset:'Choose a new password', done:'Password updated' };

export default function Account({ signup, recovery, finish }: { signup?: boolean; recovery?: boolean; finish?: () => void }) {
  const { colors, gradients, typography, s } = useStyles();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let frame: number | undefined;
    const listener = Keyboard.addListener('keyboardDidShow', () => {
      // Wait for the resized scroll viewport before revealing the active field.
      frame = requestAnimationFrame(() => {
        const input = TextInput.State.currentlyFocusedInput();
        if (input && Keyboard.isVisible()) {
          scroll.current?.scrollResponderScrollNativeHandleToKeyboard(input, 32, true);
        }
      });
    });
    return () => {
      listener.remove();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  const [mode, setMode] = useState<Mode>(recovery ? 'reset' : signup ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState('');
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function change(next: Mode) {
    setPassword(''); setConfirm(''); setToken(''); setMessage(''); setInfo('');
    setMode(next);
  }

  async function submit(action: Mode = mode) {
    if (busy) return;
    if (!supabase) return setMessage('Account service unavailable. Please try again later.');
    const address = email.trim();
    const auth = supabase.auth;
    setMessage(''); setInfo('');
    if (!recovery && !/^\S+@\S+\.\S+$/.test(address)) return setMessage('Enter a valid email address.');
    if (action === 'login' && !password) return setMessage('Enter your password.');
    if (action === 'signup' || action === 'reset') {
      if (password.length < 8) return setMessage('Use at least 8 characters.');
      if (password !== confirm) return setMessage('Passwords do not match.');
    }
    setBusy(true);
    try {
      if (action === 'reset') {
        const { error } = await auth.updateUser({ password });
        if (error) return setMessage(error.message);
        change('done');
      } else if (action === 'forgot' || action === 'verify') {
        if (wait) return;
        const { error } = action === 'forgot' ? await auth.resetPasswordForEmail(address)
          : await auth.resend({ type:'signup', email:address });
        if (error) return setMessage(error.message);
        change(action === 'forgot' ? 'recover' : 'verify');
        setInfo(action === 'forgot' ? 'If this account exists, check your inbox and spam folder.' : 'Check your inbox for a new verification email.');
        setWait(60);
      } else if (action === 'recover') {
        const value = token.trim();
        let result;
        if (/^\d{6,10}$/.test(value)) {
          result = await auth.verifyOtp({type:'recovery', email:address, token:value});
        } else {
          let link: URL;
          try { link = new URL(value); } catch { return setMessage('Enter the code or paste the reset link from your email.'); }
          const hash = link.searchParams.get('token');
          if (link.origin !== process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/,'') ||
            link.pathname !== '/auth/v1/verify' || link.searchParams.get('type') !== 'recovery' || !hash)
            return setMessage('Paste the original password reset link from your email.');
          result = await auth.verifyOtp({type:'recovery', token_hash:hash});
        }
        if (result.error || !result.data.session) setMessage('Invalid or expired code. Request a new reset email.');
      } else {
        const credentials = {email:address,password};
        const {data,error} = action === 'signup' ? await auth.signUp(credentials) : await auth.signInWithPassword(credentials);
        if (error) return setMessage(error.message);
        if (action === 'signup' && !data.session) { change('verify'); setWait(60); }
      }
    } catch {
      setMessage('Could not connect. Check your connection and try again.');
    } finally { setBusy(false); }
  }

  const link = (title:string, press:()=>void, disabled = false) => (
    <Pressable accessibilityRole="button" onPress={press} disabled={busy || disabled}>
      <Text style={[s.link, (disabled || busy) && { color:colors.muted }]}>{title}</Text>
    </Pressable>
  );
  const checking = mode === 'recover' || mode === 'verify';
  const label = mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset email'
    : mode === 'recover' ? 'Verify and continue' : mode === 'reset' ? 'Update password' : 'Sign in';

  return <LinearGradient colors={gradients.page} style={{ flex:1 }}>
    <KeyboardAvoidingView style={{flex:1}} enabled={Platform.OS !== 'web'}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView ref={scroll} style={{flex:1}} keyboardShouldPersistTaps="handled"
      keyboardDismissMode="none" contentContainerStyle={s.page}>
      <AccountPanel key={mode} signup={!!signup} busy={busy}
        split={mode === 'login' || mode === 'signup' || mode === 'forgot'}
        onBackToLogin={mode === 'forgot' ? () => change('login') : undefined}>
        <Text style={s.brand}>Medicine Time</Text>
        <Text style={s.title}>{titles[mode]}</Text>
        {mode === 'forgot' && <Text style={typography.body}>Enter your account email to reset your password.</Text>}
        {!checking && !recovery && <>
          <Text style={typography.label}>Email</Text>
          <TextInput selectionColor={colors.accent} placeholderTextColor={colors.muted} style={s.field} accessibilityLabel="Email" keyboardType="email-address" autoComplete="email"
            autoCapitalize="none" autoCorrect={false} editable={!busy} value={email} onChangeText={setEmail}/>
        </>}
        {(mode === 'login' || mode === 'signup' || mode === 'reset') &&
          <PasswordField label={mode === 'reset' ? 'New password' : 'Password'} existing={mode === 'login'} value={password} onChange={setPassword}/>}
        {(mode === 'signup' || mode === 'reset') && <PasswordField label="Confirm password" value={confirm} onChange={setConfirm}/>}
        {mode === 'login' && link('Forgot password?', () => change('forgot'))}
        {mode === 'verify' && <Text style={typography.body}>Open the verification link sent to {email.trim()}, then sign in.</Text>}
        {mode === 'recover' && <>
          <Text style={typography.body}>Enter the reset code sent to {email.trim()}. If the email contains a link instead, copy it without opening it and paste it below.</Text>
          <TextInput selectionColor={colors.accent} placeholderTextColor={colors.muted} style={s.field} accessibilityLabel="Reset code or link" placeholder="Reset code or link" autoCapitalize="none"
            autoCorrect={false} autoComplete="one-time-code" value={token} onChangeText={setToken}/>
        </>}
        {!!info && <Text accessibilityLiveRegion="polite" style={{color:colors.green}}>{info}</Text>}
        {!!message && <Text accessibilityRole="alert" style={{color:colors.red}}>{message}</Text>}
        {mode === 'done' && <PrimaryButton title="Continue to Medicine Time" onPress={() => finish?.()}/>}
        {mode !== 'verify' && mode !== 'done' && <PrimaryButton loading={busy} title={busy ? 'Please wait...' : label}
          disabled={busy || (mode === 'forgot' && !!wait)} onPress={() => submit()}/>}
        {mode === 'forgot' && link('Resend verification email', () => submit('verify'), !!wait)}
        {mode === 'recover' && link(wait ? 'Resend in ' + wait + 's' : 'Resend reset email',
          () => submit('forgot'), !!wait)}
        {mode === 'forgot' && !!wait && <Text style={typography.body}>Try again in {wait}s.</Text>}
        {!recovery && mode !== 'login' && mode !== 'signup' && mode !== 'forgot' &&
          link('Back to sign in', () => signup ? router.replace('/login') : change('login'))}
        {mode === 'reset' && link('Cancel and sign out',async () => { await supabase?.auth.signOut({scope:'local'}); })}
        {!recovery && <Link replace href="/" style={s.link}>Back to welcome</Link>}
      </AccountPanel>
    </ScrollView>
    </KeyboardAvoidingView>
  </LinearGradient>;
}

const useStyles = themed(({ colors, gradients, typography, field }) => {
  const s = StyleSheet.create({
    page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, paddingVertical: 56 },
    brand: { color: colors.violet, fontWeight: '700' },
    title: { fontSize: 27, fontWeight: '800', color: colors.ink, marginBottom: 8 },
    field,
    link: { color: colors.violet, textAlign: 'center', paddingVertical: 8, fontWeight: '600' },
  });
  return { colors, gradients, typography, s };
});
