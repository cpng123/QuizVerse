import * as Notifications from 'expo-notifications';
import * as Permissions from 'expo-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATION_KEY = 'notifications_enabled';
const reminderMessages = [
  {
    title: '⏰ Time to train your brain!',
    body: 'You haven’t completed a quiz in a while. Come back and challenge yourself!',
  },
  {
    title: '🧠 Sharpen Your Mind!',
    body: 'Don’t let your knowledge get rusty. Take a quiz today!',
  },
  {
    title: '🎯 Ready for a challenge?',
    body: 'New quizzes await you. Test your skills now!',
  },
  {
    title: '📚 Stay Curious!',
    body: 'Keep learning and leveling up your knowledge!',
  },
  {
    title: '🔥 Daily brain boost!',
    body: 'Your daily quiz challenge is calling!',
  },
];

export const requestNotificationPermission = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') {
    console.warn('Notification permission not granted');
    return false;
  }
  return true;
};

/**
 * Schedules a local notification for quiz reminders at 6:00 PM.
 * This only happens if notifications are enabled in AsyncStorage.
 */
export const scheduleInactivityReminder = async () => {
  const enabled = await AsyncStorage.getItem(NOTIFICATION_KEY);
  if (enabled !== 'true') return;

  // Clear any existing scheduled notifications before setting a new one
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Pick a random reminder message
  const randomIndex = Math.floor(Math.random() * reminderMessages.length);
  const message = reminderMessages[randomIndex];

  // Schedule notification for 6:00 PM today (local time)
  await Notifications.scheduleNotificationAsync({
    content: {
      title: message.title,
      body: message.body,
    },
    trigger: {
      hour: 18,
      minute: 0,
      repeats: false,
    },
  });

  console.log(`📅 Daily notification scheduled at 18:00 with message: "${message.title}"`);
};

export const cancelReminder = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};
