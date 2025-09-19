import React, {useEffect} from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from './screens/SplashScreen';
import AuthWrapper from './AuthWrapper';
import BottomTabNavigator from './components/BottomTabNavigator';
import AllCategoriesScreen from './screens/AllCategoryScreen';
import QuizScreen from './screens/QuizScreen';
import ResultsScreen from './screens/ResultsScreen';
import AllCategoryQuizScreen from './screens/AllCategoryQuizScreen';
import ReviewAnswerScreen from './screens/ReviewAnswerScreen';
import { AppSettingsProvider } from './utils/AppSettingsContext';
import * as Notifications from 'expo-notifications';
import { scheduleInactivityReminder } from './utils/notificationManager';
import AsyncStorage from '@react-native-async-storage/async-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    const initNotification = async () => {
      const enabled = await AsyncStorage.getItem('notifications_enabled');
      if (enabled === 'true') {
        await scheduleInactivityReminder();
      }
    };
    initNotification();
  }, []);
  
  return (
    <AppSettingsProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Auth" component={AuthWrapper} />
          <Stack.Screen name="Main" component={BottomTabNavigator} />
          <Stack.Screen name="AllCategories" component={AllCategoriesScreen} />
          <Stack.Screen
            name="AllCategoriesQuiz"
            component={AllCategoryQuizScreen}
          />
          <Stack.Screen name="Quiz" component={QuizScreen} />
          <Stack.Screen name="Results" component={ResultsScreen} />
          <Stack.Screen
            name="ReviewAnswerScreen"
            component={ReviewAnswerScreen}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </AppSettingsProvider>
  );
}
