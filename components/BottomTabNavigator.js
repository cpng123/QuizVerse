import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

// Import all tab screen components
import HomeScreen from '../screens/HomeScreen';
import ActivityScreen from '../screens/ActivityScreen';
import BookmarkScreen from '../screens/BookmarkScreen';
import BadgeScreen from '../screens/BadgeScreen';
import SettingScreen from '../screens/SettingScreen';

// Create the Bottom Tab Navigator instance
const Tab = createBottomTabNavigator();

export default function BottomTabNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: {
          height: 60,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          paddingBottom: 6,
          paddingTop: 4,
          backgroundColor: '#fff',
          position: 'absolute',
        },
        // Color settings for icons
        tabBarActiveTintColor: '#110033', // Active icon color
        tabBarInactiveTintColor: '#aaa',  // Inactive icon color

        // Icon selection logic for each tab
        tabBarIcon: ({ color, size }) => {
          let iconName;
          let IconComponent = Ionicons;

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              IconComponent = FontAwesome5;
              break;
            case 'Activity':
              iconName = 'history';
              IconComponent = MaterialIcons;
              break;
            case 'Bookmark':
              iconName = 'bookmark-outline';
              IconComponent = Ionicons;
              break;
            case 'Badge':
              iconName = 'medal-outline';
              IconComponent = Ionicons;
              iconName = 'ribbon-outline';
              break;
            case 'Setting':
              iconName = 'person-outline';
              IconComponent = Ionicons;
              break;
          }

          return <IconComponent name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Bookmark" component={BookmarkScreen} />
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Badge" component={BadgeScreen} />
      <Tab.Screen name="Setting" component={SettingScreen} />
    </Tab.Navigator>
  );
}
