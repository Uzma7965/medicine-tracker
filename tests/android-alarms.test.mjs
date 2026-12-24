import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const code = ts.transpileModule(readFileSync(new URL('../src/reminders/driver.ts', import.meta.url), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

for (const mode of ['custom', 'default', 'system', 'expo-go']) {
  test('Android dose alarm with channel failure: ' + mode, async () => {
    const system = mode === 'system' || mode === 'expo-go';
    const scheduled = [];
    const channels = new Map();
    const notifications = {
      AndroidImportance: { HIGH: 6, DEFAULT: 5 }, AndroidAudioUsage: { ALARM: 4 },
      SchedulableTriggerInputTypes: { DATE: 'date' },
      setNotificationHandler() {},
      async setNotificationChannelAsync(id, options) {
        if (system) throw Error('java.lang.NullPointerException');
        if (id === 'dose-early' || (mode === 'default' && options.sound)) throw Error('Channel failed');
        channels.set(id, options);
      },
      async getNotificationChannelAsync(id) { return channels.get(id); },
      async getPermissionsAsync() { return { granted: true }; },
      async getExactAlarmPermissionsAsync() { return { granted: true }; },
      async getAllScheduledNotificationsAsync() { return []; },
      async scheduleNotificationAsync(request) { scheduled.push(request); },
    };
    let settings;
    const modules = {
      'expo-constants': { __esModule: true, default: { expoConfig: { android: { package: 'test.app' } } } },
      'expo-notifications': notifications,
      expo: { isRunningInExpoGo: () => mode === 'expo-go' },
      'react-native': { Platform: { OS: 'android', Version: 34 },
        Linking: { sendIntent: async (_, extras) => { settings = extras; } } },
      './plan': { message: () => 'Dose' },
    };
    const driver = {};
    runInNewContext(code, { exports: driver, require: name => modules[name] });
    await driver.enable();
    const at = Date.now() + 7200000;
    const warning = await driver.apply([{ id: 'dose-1', early: 2, at: at - 60000 }, { id: 'dose-2', early: 0, at }], true);
    assert.match(warning, system ? /default notifications/ : /Early reminders unavailable/);
    await driver.testAlarm();
    await driver.openAlarmSoundSettings();
    assert.equal(settings[0].value, mode === 'expo-go' ? 'host.exp.exponent' : 'test.app');
    assert.equal(settings[1].value, system ? 'expo_notifications_fallback_notification_channel' : scheduled[1].trigger.channelId);
    if (system) {
      assert.equal(scheduled.length, 3);
      for (const {trigger, content} of scheduled) {
        assert.equal('channelId' in trigger, false);
        assert.equal(content.sound, 'default');
      }
      return;
    }
    const fallback = mode === 'default';
    assert.equal(scheduled.length, 2);
    for (const {trigger} of scheduled) {
      assert.equal(trigger.delivery, 'alarmClock');
      assert.equal(trigger.channelId, fallback ? 'dose-default' : 'dose-time');
      assert.equal(channels.get(trigger.channelId).sound, fallback ? undefined : 'dose.wav');
    }
  });
}
