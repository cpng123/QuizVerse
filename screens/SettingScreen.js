import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  Alert,
  Image,
  Modal,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Switch } from 'react-native-switch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';

// components & hooks & utils
import BaseScreen from '../components/BaseScreen';
import ThemePickerModal from '../components/ThemePickerModal';
import ProfileAvatar from '../components/ProfileAvatar';
import useLocation from '../hooks/useLocation';
import supabase from '../hooks/useSupabase';
import { AppSettingsContext } from '../utils/AppSettingsContext';
import {
  requestNotificationPermission,
  scheduleInactivityReminder,
  cancelReminder,
} from '../utils/notificationManager';

const screenWidth = Dimensions.get('window').width;

// Modal for editing username or name
const EditModal = ({ visible, field, value, onClose, onSave }) => {
  const [input, setInput] = useState(value);

  useEffect(() => {
    setInput(value);
  }, [value]);

  const handleSave = () => {
    if (!input.trim()) {
      Alert.alert('Invalid', 'Value cannot be empty');
      return;
    }
    onSave(input);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <Text style={styles.modalTitle}>
            Edit {field === 'username' ? 'Username' : 'Name'}
          </Text>
          <TextInput
            style={styles.modalInput}
            value={input}
            onChangeText={setInput}
          />
          <View style={styles.modalButton}>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: '#888' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave}>
              <Text style={{ color: '#4A90E2', fontWeight: 'bold' }}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Modal for updating password
const ChangePasswordModal = ({ visible, onClose, onSubmit }) => {
  const [password, setPassword] = useState('');

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <Text style={styles.modalTitle}>Set New Password</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="New Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <View style={styles.modalButton}>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: '#888' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (!password.trim()) {
                  Alert.alert('Error', 'Password cannot be empty.');
                } else {
                  onSubmit(password);
                }
              }}>
              <Text style={{ color: '#4A90E2', fontWeight: 'bold' }}>
                Change
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function SettingsScreen() {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const {
    theme,
    themeName,
    changeTheme,
    hapticsEnabled,
    setHapticsEnabled,
    soundEnabled,
    setSoundEnabled,
  } = useContext(AppSettingsContext);

  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editField, setEditField] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const { locationName, loading, refreshLocation } = useLocation();
  const navigation = useNavigation();
  const [profileImage, setProfileImage] = useState(null);

  // Load settings, session, and profile from Supabase
  useEffect(() => {
    const loadSetting = async () => {
      const saved = await AsyncStorage.getItem('notifications_enabled');
      setNotificationsEnabled(saved === 'true');

      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error || !session) return;

      setEmail(session.user.email);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('username, full_name')
        .eq('user_id', session.user.id)
        .single();

      if (!profileError && profile) {
        setUsername(profile.username);
        setFullName(profile.full_name);
      }
    };

    loadSetting();
  }, []);

  // Save edited username/full name
  const handleSaveEdit = async (newValue) => {
    const key = editField === 'fullName' ? 'full_name' : 'username';
    setShowEditModal(false);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const userId = session?.user?.id;

      const { error } = await supabase
        .from('profiles')
        .update({ [key]: newValue })
        .eq('user_id', userId);

      if (error) throw error;

      if (key === 'username') setUsername(newValue);
      else if (key === 'full_name') setFullName(newValue);
    } catch (err) {
      console.warn('Edit failed:', err.message);
      alert('Failed to update. Please try again.');
    }
  };

  // Save new password
  const handlePasswordChange = async (password) => {
    setShowPasswordModal(false);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      Alert.alert('Success', 'Password updated successfully.');
    } catch (err) {
      console.warn('Password update failed:', err.message);
      Alert.alert('Error', err.message || 'Failed to update password.');
    }
  };

  return (
    <BaseScreen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 80 }}
        style={styles.container}>
        {/* Profile Banner & Avatar */}
        <View style={styles.header}>
          <Image
            key={theme.bannerImage}
            source={theme.bannerImage}
            style={styles.banner}
          />
          <ProfileAvatar
            profileImage={profileImage}
            setProfileImage={setProfileImage}
          />
          <Text style={styles.name}>{fullName || 'Unnamed User'}</Text>
          <Text style={styles.username}>{username || 'unknown_user'}</Text>
        </View>

        {/* Account Info Section */}
        <View style={styles.card}>
          <SettingItem
            icon={require('../assets/Setting/username.png')}
            label="Username"
            value={username}
            onPress={() => {
              setEditField('username');
              setEditValue(username);
              setShowEditModal(true);
            }}
          />
          <SettingItem
            icon={require('../assets/Setting/name.png')}
            label="Name"
            value={fullName}
            onPress={() => {
              setEditField('fullName');
              setEditValue(fullName);
              setShowEditModal(true);
            }}
          />
          <SettingItem
            icon={require('../assets/Setting/email.png')}
            label="Email"
            value={email}
          />
          <SettingItem
            icon={require('../assets/Setting/location.png')}
            label="Location"
            value={`${locationName} (Auto-detected)`}
            loading={loading}
            isLast
            onPress={refreshLocation}
          />
        </View>

        {/* Preferences Section */}
        <View style={styles.card}>
          <ToggleItem
            icon={require('../assets/Setting/notifications.png')}
            label="Notifications"
            value={notificationsEnabled}
            onToggle={async (val) => {
              setNotificationsEnabled(val);
              await AsyncStorage.setItem(
                'notifications_enabled',
                val.toString()
              );

              if (val) {
                const granted = await requestNotificationPermission();
                if (granted) {
                  await scheduleInactivityReminder();
                } else {
                  Alert.alert(
                    'Permission Denied',
                    'Please enable notifications in system settings to receive reminders.'
                  );
                  setNotificationsEnabled(false); // rollback toggle
                  await AsyncStorage.setItem('notifications_enabled', 'false');
                }
              } else {
                await cancelReminder();
              }
            }}
          />

          <ToggleItem
            icon={require('../assets/Setting/sound.png')}
            label="Sound"
            value={soundEnabled}
            onToggle={setSoundEnabled}
          />
          <ToggleItem
            icon={require('../assets/Setting/haptic.png')}
            label="Haptics"
            value={hapticsEnabled}
            onToggle={setHapticsEnabled}
          />
          <SettingItem
            icon={require('../assets/Setting/themes.png')}
            label="Themes"
            value={themeName}
            isLast
            onPress={() => setShowThemePicker(true)}
          />
        </View>

        {/* Account Actions */}
        <View style={styles.card}>
          <ActionItem
            icon={require('../assets/Setting/password.png')}
            label="Update Password"
            onPress={() => setShowPasswordModal(true)}
          />
          <ActionItem
            icon={require('../assets/Setting/logout.png')}
            label="Log Out"
            isLast
            onPress={() => {
              Alert.alert(
                'Confirm Logout',
                'Are you sure you want to log out?',
                [
                  {
                    text: 'Cancel',
                    style: 'cancel',
                  },
                  {
                    text: 'Log Out',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        console.log('Logging out...');
                        await AsyncStorage.clear();
                        const { error } = await supabase.auth.signOut();
                        if (error) throw error;
                        navigation.reset({
                          index: 0,
                          routes: [{ name: 'Auth' }],
                        });
                      } catch (error) {
                        console.error('Logout failed:', error.message);
                        alert('Logout failed. Please try again.');
                      }
                    },
                  },
                ],
                { cancelable: true }
              );
            }}
          />
        </View>

        {/* Theme Picker Modal */}
        <ThemePickerModal
          visible={showThemePicker}
          currentTheme={themeName}
          onSelectTheme={changeTheme}
          onClose={() => setShowThemePicker(false)}
        />
        <EditModal
          visible={showEditModal}
          field={editField}
          value={editValue}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
        />
        <ChangePasswordModal
          visible={showPasswordModal}
          onClose={() => setShowPasswordModal(false)}
          onSubmit={handlePasswordChange}
        />
      </ScrollView>
    </BaseScreen>
  );
}

// Displays a tappable setting row with label, value, optional loader, and chevron
const SettingItem = ({ icon, label, value, isLast, onPress, loading }) => (
  <TouchableOpacity
    style={[styles.row, isLast && { borderBottomWidth: 0 }]}
    onPress={onPress}>
    <Image source={icon} style={styles.icon} />
    <View style={styles.rowText}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={styles.value}>{value}</Text>
        {loading && (
          <ActivityIndicator
            size="small"
            color="#999"
            style={{ marginLeft: 6 }}
          />
        )}
      </View>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#ccc" />
  </TouchableOpacity>
);

// Displays a toggleable setting row with label and switch component
const ToggleItem = ({ icon, label, value, onToggle, isLast }) => (
  <View style={[styles.row, isLast && { borderBottomWidth: 0 }]}>
    <Image source={icon} style={styles.icon} />
    <View style={styles.toggleRow}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        activeText={''}
        inActiveText={''}
        circleSize={16}
        barHeight={20}
        circleBorderWidth={0}
        backgroundActive={'#4A90E2'}
        backgroundInactive={'#ccc'}
        circleActiveColor={'#fff'}
        circleInActiveColor={'#fff'}
        switchWidthMultiplier={2.2}
        switchBorderRadius={10}
        switchLeftPx={10}
        switchRightPx={10}
      />
    </View>
  </View>
);

// Displays a tappable action row with label and chevron (no value)
const ActionItem = ({ icon, label, isLast, onPress }) => (
  <TouchableOpacity
    style={[styles.row, isLast && { borderBottomWidth: 0 }]}
    onPress={onPress}>
    <Image source={icon} style={styles.icon} />
    <View style={styles.rowText}>
      <Text style={styles.label}>{label}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#ccc" />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f4f4f4',
    flex: 1,
  },
  header: {
    alignItems: 'center',
  },
  banner: {
    width: screenWidth,
    height: screenWidth / 2,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 5,
  },
  username: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 8,
    borderRadius: 12,
    paddingVertical: 2,
    paddingHorizontal: 16,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  icon: {
    width: 34,
    height: 34,
    resizeMode: 'contain',
    marginRight: 15,
  },
  toggleRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  value: {
    fontSize: 14,
    color: '#666',
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
  },
  modalButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
