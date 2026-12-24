import { isRunningInExpoGo } from 'expo';
import { AndroidImportance, AndroidAudioUsage } from 'expo-notifications';
import * as N from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import { message, type Reminder } from './plan';

const expoGo = isRunningInExpoGo();
let systemChannel = false;
const alarmSound = expoGo ? 'default' : 'dose.wav';
let alarmChannel = expoGo ? 'dose-system-v2' : 'dose-time';
export const deviceHint = expoGo
  ? 'Expo Go uses notification volume. Choose an audible tone in Alarm sound settings.'
  : 'Check your alarm volume. Reopen regularly to renew scheduled alerts.';

export async function openAlarmSoundSettings() {
  const packageName = expoGo ? 'host.exp.exponent' : Constants.expoConfig?.android?.package;
  if (Platform.OS === 'android' && Number(Platform.Version) >= 26 && packageName) {
    // SDK 58 BaseNotificationBuilder uses this ID when no channelId is supplied.
    const channel = systemChannel ? 'expo_notifications_fallback_notification_channel' : alarmChannel;
    try {
      await Linking.sendIntent('android.settings.CHANNEL_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: packageName },
        { key: 'android.provider.extra.CHANNEL_ID', value: channel },
      ]);
      return;
    } catch { /* Some Android versions only expose app-level settings. */ }
  }
  await Linking.openSettings();
}

async function exactAccess() {
  if (Platform.OS !== 'android') return true;
  try { return (await N.getExactAlarmPermissionsAsync()).granted; }
  catch { return false; }
}

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

async function channels() {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 26 || systemChannel) return;
  // SDK 58 checks explicit sound names against Android raw resources.
  // Omit sound entirely for the system default.
  if (!expoGo && alarmChannel !== 'dose-default') {
    try {
      await N.setNotificationChannelAsync(alarmChannel, {
        name: 'Medicine alarms', importance: AndroidImportance.HIGH, sound: alarmSound,
        audioAttributes: { usage: AndroidAudioUsage.ALARM }, enableVibrate: true,
      });
      return;
    } catch {
      // A native error can occur after Android has already created the channel.
      if (await N.getNotificationChannelAsync(alarmChannel).catch(() => null)) return;
    }
  }
  const id = expoGo ? alarmChannel : 'dose-default';
  try {
    await N.setNotificationChannelAsync(id, {
      name: 'Medicine alarms', importance: AndroidImportance.HIGH,
    });
  } catch {
    if (!(await N.getNotificationChannelAsync(id).catch(() => null))) {
      // Omitting channelId lets Expo's native notification builder create its
      // fallback channel without calling the failing JS channel manager.
      systemChannel = true;
      return;
    }
  }
  alarmChannel = id;
}

export async function enable() {
  await channels();
  const current = await N.getPermissionsAsync();
  const permission = current.granted || !current.canAskAgain ? current : await N.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Allow notifications for this app in phone settings, then tap Check permissions.');
  if (Platform.OS === 'android') {
    try {
      const exact = await N.getExactAlarmPermissionsAsync();
      if (!exact.granted && exact.canAskAgain) await N.requestExactAlarmPermissionsAsync();
    } catch {
      // Some Expo Go hosts lack special alarm access. Still schedule local notifications.
    }
  }
}

function schedule(item: Reminder, precise: boolean, test = false) {
  return N.scheduleNotificationAsync({
    identifier: item.id,
    content: { title: test ? 'Test alarm' : 'Medicine Time', body: test ? 'No sound? Long-press this notification and check Sound.' : message(item.early),
      sound: systemChannel || item.early || alarmChannel === 'dose-default' ? 'default' : alarmSound },
    trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(item.at),
      ...(systemChannel ? {} : { channelId: item.early ? 'dose-early' : alarmChannel }),
      delivery: item.early || !precise ? 'bestEffort' : 'alarmClock' },
  });
}

export async function testAlarm(_show: (body: string) => void) {
  await channels();
  if (!(await N.getPermissionsAsync()).granted) throw new Error('Notifications disabled');
  const precise = await exactAccess();
  await schedule({id:'test-alarm', at:Date.now()+4000, early:0}, precise, true);
}

// Serialize native changes so a slow refresh cannot restore cancelled alarms.
let pending = Promise.resolve('');
export function apply(items: Reminder[], enabled: boolean, _show: (body:string) => void) {
  pending = pending.catch(() => '').then(async () => {
    const existing = await N.getAllScheduledNotificationsAsync();
    if (enabled) {
      await channels();
      if (!(await N.getPermissionsAsync()).granted) return 'Allow notifications for this app in phone settings.';
    }
    let earlyUnavailable = false;
    if (enabled && !systemChannel && Platform.OS === 'android' && Number(Platform.Version) >= 26 && items.some(i => i.early)) {
      try {
        await N.setNotificationChannelAsync('dose-early', {
          name: 'Early reminders', importance: AndroidImportance.HIGH,
        });
      } catch {
        earlyUnavailable = !(await N.getNotificationChannelAsync('dose-early').catch(() => null));
      }
    }
    const precise = enabled && await exactAccess();
    // Replace alarms saved with a different sound or delivery mode.
    const requests = items.filter(item => !earlyUnavailable || !item.early).map(item => ({
      ...item, id: item.id + '-' + (systemChannel ? 'system' : alarmChannel) + (precise ? '-exact' : '-approx'),
    }));
    const wanted = new Set(requests.map(i => i.id));
    const saved = new Set(existing.map(i => i.identifier));
    for (const {identifier} of existing) {
      if (identifier.startsWith('dose-') && !wanted.has(identifier)) await N.cancelScheduledNotificationAsync(identifier);
    }
    if (!enabled) return '';
    for (const item of requests) {
      if (!saved.has(item.id) && item.at > Date.now()) await schedule(item, precise);
    }
    if (Platform.OS === 'android') {
      if (systemChannel) return 'Using default notifications. Check notification volume and try Test alarm.' +
        (precise ? '' : ' Alerts may arrive late.');
      if (earlyUnavailable) return 'Early reminders unavailable. Dose-time alarms remain enabled.';
      for (const id of items.some(item => item.early) ? [alarmChannel, 'dose-early'] : [alarmChannel]) {
        const channel = await N.getNotificationChannelAsync(id);
        if (channel && (channel.sound === null || channel.importance < AndroidImportance.DEFAULT))
          return channel.name + ' is silent or blocked. Enable sound in Android notification settings.';
      }
      if (!precise) return 'Alerts may arrive late. Allow Alarms & reminders if available on this phone.';
    }
    return '';
  });
  return pending;
}
export function stopSound() { /* Native alerts use system sound controls. */ }
