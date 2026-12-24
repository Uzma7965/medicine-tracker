import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function connect() {
  if (!url || !key || !/^https?:\/\//.test(url) || key.startsWith('sb_secret_')) return null;
  try {
    return createClient(url, key, {
      auth: {
        ...(Platform.OS === 'web' ? {} : { storage: AsyncStorage }),
        detectSessionInUrl: Platform.OS === 'web',
      },
      global: {
        async fetch(input, init) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 15000);
          try {
            return await fetch(input, { ...init, signal: controller.signal });
          } finally {
            clearTimeout(timeout);
          }
        },
      },
    });
  } catch {
    return null;
  }
}
export const supabase = connect();
