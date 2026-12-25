export const sections = [
  ['profile', 'Profile & account', 'person-outline', 'Manage your name, password and sign-in session'],
  ['alarms', 'Alarms & reminders', 'alarm-outline', 'Sound, early reminders and snooze'],
  ['appearance', 'Appearance', 'color-palette-outline', 'Theme and accessibility'],
  ['clock', 'Clock & calendar', 'calendar-outline', 'Choose a time format and the first day of the week'],
  ['reports', 'Dose reports', 'document-text-outline', 'Save or share a summary of your doses'],
  ['privacy', 'Privacy & security', 'shield-checkmark-outline', 'Review our policies or delete your account'],
  ['help', 'Help & support', 'help-circle-outline', 'Common questions and troubleshooting'],
  ['about', 'About Medicine Time', 'information-circle-outline', 'App version and data sync'],
] as const;

export const information = {
  privacy: [
    ['Privacy policy', 'Medicine Time uses Supabase to store your email, profile, schedules, dose history, journal and saved articles. Your device stores your session, display preferences and reminder settings.'],
    ['Reminders and reports', 'Each device schedules its own reminders. Notifications can appear on your lock screen. Reports may include medicine names and doses. You control where you save or share them.'],
    ['Health articles', 'Choosing an Explore category may send that category to the National Library of Medicine. Links open external websites with their own privacy policies.'],
    ['Account deletion', 'Deleting your account permanently removes your profile, medicines, dose history, journal entries and saved articles from the active database. Reports you downloaded or shared remain available to their recipients. Turn off reminders on all devices before deleting your account.'],
    ['Terms of use', 'Use Medicine Time to track your own medication schedule. You are responsible for checking the medicines, doses and times you enter. The app does not verify prescriptions or provide medical advice. Follow your healthcare professional’s instructions. Device settings can delay or block notifications, so keep a backup reminder for important doses.'],
  ],
  help: [
    ['How do I test an alarm?', 'Open Alarms & reminders, enable Medicine alarm and press Test alarm. If the notification is silent, check your device’s sound settings and volume. Keep the browser tab open for web reminders.'],
    ['How do I snooze?', 'Once a dose is due, open Today and tap Snooze next to the medicine. Choose 5, 10 or 15 minutes in Alarms & reminders. Marking a dose Taken or Skipped cancels the pending reminder after sync.'],
    ['How do I save a PDF?', 'Select a period in Dose reports. Choose a folder on mobile or Save as PDF in your browser print dialog.'],
    ['How do I reset my password?', 'On the sign-in screen, select “Forgot password?” and enter your account email. Follow the link in the email to set a new password.'],
  ],
  about: [
    ['Medicine Time', 'Schedule reminders, record your doses and review your history. Your account data syncs through Supabase. Each device manages its own alarms.'],
  ],
} as const;
