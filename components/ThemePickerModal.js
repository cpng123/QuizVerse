import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  Dimensions,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const screenWidth = Dimensions.get('window').width;

const themePreviewMap = {
  EvergreenPeak: {
    name: 'Evergreen Peak',
    image: require('../assets/General/mountain-green.jpg'),
  },
  FrostwindRidge: {
    name: 'Frostwind Ridge',
    image: require('../assets/General/mountain-blue.jpg'),
  },
  SunfireSummit: {
    name: 'Sunfire Summit',
    image: require('../assets/General/mountain-orange.jpg'),
  },
  TwilightCrest: {
    name: 'Twilight Crest',
    image: require('../assets/General/mountain-purple.jpg'),
  },
};

export default function ThemePickerModal({
  visible,
  currentTheme,
  onClose,
  onSelectTheme,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable
          style={styles.modalContainer}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Theme</Text>
          </View>
          {Object.entries(themePreviewMap).map(([key, { name, image }]) => (
            <TouchableOpacity
              key={key}
              style={styles.imageOptionWrapper}
              onPress={() => {
                onSelectTheme(key);
                onClose();
              }}>
              <ImageBackground
                source={image}
                style={styles.imageOption}
                imageStyle={{ borderRadius: 10 }}>
                <View style={styles.overlay}>
                  <Text style={styles.overlayText}>{name}</Text>
                  {currentTheme === key && (
                    <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  )}
                </View>
              </ImageBackground>
            </TouchableOpacity>
          ))}

          {/* Cancel Button */}
          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 20,
    paddingHorizontal: 10,
    maxHeight: '90%',
  },
  modalHeader: {
    marginBottom: 12,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  imageOptionWrapper: {
    marginBottom: 10,
  },
  imageOption: {
    width: '100%',
    height: 110,
    justifyContent: 'flex-end',
  },
  overlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  overlayText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelBtn: {
    marginTop: 5,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#4A90E2',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
