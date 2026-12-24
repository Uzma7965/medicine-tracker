export const sections = [
  ['profile', 'Profile & account', 'person-outline', 'Name, password and sign out'],
  ['alarms', 'Alarms & reminders', 'alarm-outline', 'Sound, early reminders and snooze'],
  ['appearance', 'Appearance', 'color-palette-outline', 'Theme and accessibility'],
  ['clock', 'Clock & calendar', 'calendar-outline', 'Time format and first day of week'],
  ['reports', 'Dose reports', 'document-text-outline', 'Download PDF, text or share'],
  ['privacy', 'Privacy & security', 'shield-checkmark-outline', 'Privacy policy, terms and deletion'],
  ['help', 'Help & support', 'help-circle-outline', 'Common questions and troubleshooting'],
  ['about', 'About Medicine Time', 'information-circle-outline', 'App version and data sync'],
] as const;

export const information = {
  privacy: [
    ['Privacy policy · Draft', 'Medicine Time uses Supabase to store your email, profile, schedules, dose history, journal and saved articles. Your device stores your session, display preferences and reminder settings.'],
    ['Reminders and reports', 'Scheduled reminders use your device. Notifications can appear on your lock screen. Reports may include medicine names and doses. You control where you save or share them.'],
    ['Health articles', 'Choosing an Explore category may send that category to the National Library of Medicine. Links open external websites with their own privacy policies.'],
    ['Account deletion', 'Deletion removes your account and linked records from the active database. It cannot recall shared copies or downloaded files. Turn off reminders on other devices before deletion.'],
    ['Terms of use · Draft', 'Medicine Time helps you track a schedule you enter. It does not prescribe treatment or verify doses. Check your entries. Notifications can be delayed or blocked by device settings. Keep a backup reminder for important doses.'],
  ],
  help: [
    ['How do I test an alarm?', 'Open Alarms & reminders, enable Medicine alarm and press Test alarm. If it arrives silently, check notification sound and volume. Keep the browser tab open for web reminders.'],
    ['How do I snooze?', 'Once a dose is due, open Today and tap Snooze next to the medicine. Choose 5, 10 or 15 minutes in Alarms & reminders. Marking a dose Taken or Skipped cancels the pending reminder after sync.'],
    ['How do I save a PDF?', 'Select a period in Dose reports. Choose a folder on mobile or Save as PDF in your browser print dialog.'],
    ['Forgot your password?', 'Sign out and choose Forgot password on the sign-in screen. Check your email for instructions.'],
  ],
  about: [
    ['Medicine Time', 'Schedule reminders, record your doses and review your history. Your account data syncs through Supabase. Each device manages its own alarms.'],
  ],
} as const;
