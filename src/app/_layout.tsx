import Account from '../screens/Account';
import AppearanceProvider from '../components/AppearanceProvider';
import { StatusBar } from 'expo-status-bar';
import { useAppearance } from '../theme';
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { supabase } from '../db/client';
import { Splash } from '../screens/Welcome';

export default function Layout() {
  return <AppearanceProvider><Routes /></AppearanceProvider>;
}

function Routes() {
  const { dark } = useAppearance();
  const [recovery, setRecovery] = useState(false);
  const [user, setUser] = useState<string | null | undefined>(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    const timer = setTimeout(() => setUser(null), 6000);
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      clearTimeout(timer);
      setUser(session?.user.id ?? null);
    });
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);
  if (user === undefined) return <Splash />;
  if (recovery && user) return <Account recovery finish={() => setRecovery(false)} />;
  return <><StatusBar style={dark ? 'light' : 'dark'}/><Stack key={user ?? 'guest'} screenOptions={{ headerShown: false }}>
    <Stack.Protected guard={!user}>
      <Stack.Screen name="index" />
      <Stack.Screen name="signup" options={{ animation: 'none' }} />
      <Stack.Screen name="login" options={{ animation: 'none' }} />
    </Stack.Protected>
    <Stack.Protected guard={!!user}>
      <Stack.Screen name="tracker" />
    </Stack.Protected>
  </Stack></>;
}
