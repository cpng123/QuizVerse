import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  ScrollView,
  Alert,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";

const avatarOptions = [
  require("../assets/Profile/p-40.png"),
  require("../assets/Profile/p-41.png"),
  require("../assets/Profile/p-42.png"),
  require("../assets/Profile/p-43.png"),
  require("../assets/Profile/p-44.png"),
  require("../assets/Profile/p-45.png"),
  require("../assets/Profile/p-46.png"),
  require("../assets/Profile/p-47.png"),
  require("../assets/Profile/p-48.png"),
  require("../assets/Profile/p-49.png"),
  require("../assets/Profile/p-50.png"),
  require("../assets/Profile/p-51.png"),
  require("../assets/Profile/p-52.png"),
  require("../assets/Profile/p-53.png"),
  require("../assets/Profile/p-54.png"),
];

export default function ProfileAvatar({ profileImage, setProfileImage }) {
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Controls the visibility of the avatar picker modal.
  useEffect(() => {
    (async () => {
      const savedUri = await AsyncStorage.getItem("profile_image_uri");
      if (savedUri) setProfileImage(savedUri);
    })();
  }, [setProfileImage]);

  // Gain permission to access media library
  // launches picker and saves the selected image UIR
  const pickImageFromGallery = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) return alert("Permission needed!");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      await AsyncStorage.setItem("profile_image_uri", uri);
      setProfileImage(uri);
    }
  };

  const takePhoto = async () => {
    // Requests camera permission
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert(
        "Permission needed",
        "Please enable camera access in settings."
      );
      return;
    }
    // Allows user to take a photo and use it as a profile picture
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1], // ration 1:1
      quality: 1,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      await AsyncStorage.setItem("profile_image_uri", uri);
      setProfileImage(uri);
    }
  };

  return (
    <>
      <View style={styles.profileContainer}>
        <Image
          source={
            profileImage
              ? { uri: profileImage }
              : require("../assets/General/profile.jpg")
          }
          style={styles.avatar}
        />
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.cameraIcon}
          onPress={() => setShowAvatarPicker(true)}
        >
          <Ionicons name="camera" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <Modal visible={showAvatarPicker} transparent animationType="slide">
        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={1}
          onPressOut={() => setShowAvatarPicker(false)}
          style={styles.modalOverlay}
        >
          <TouchableWithoutFeedback>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>Change Profile Picture</Text>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={pickImageFromGallery}
                  style={styles.squareOption}
                >
                  <Ionicons name="image" size={32} color="#4A90E2" />
                  <Text style={styles.optionLabel}>Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={takePhoto}
                  style={styles.squareOption}
                >
                  <Ionicons name="camera" size={32} color="#4A90E2" />
                  <Text style={styles.optionLabel}>Camera</Text>
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.avatarGrid}>
                {avatarOptions.map((img, index) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    key={index}
                    onPress={async () => {
                      setShowAvatarPicker(false);
                      const assetUri = Image.resolveAssetSource(img).uri;
                      setProfileImage(assetUri);
                      await AsyncStorage.setItem("profile_image_uri", assetUri);
                    }}
                    style={styles.avatarOption}
                  >
                    <Image
                      source={img}
                      style={styles.avatarImage}
                      testID={`avatar-option-${index}`}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setShowAvatarPicker(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = {
  profileContainer: {
    position: "relative",
    alignItems: "center",
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginTop: -50,
    borderWidth: 3,
    borderColor: "#fff",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#21B0F5",
    borderRadius: 20,
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    width: "85%",
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 16,
  },
  squareOption: {
    width: 100,
    height: 100,
    borderRadius: 16,
    backgroundColor: "#f0f4f8",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8,
    elevation: 2,
  },
  optionLabel: {
    marginTop: 6,
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  avatarOption: {
    margin: 8,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  cancelButton: {
    padding: 10,
  },
  cancelText: {
    textAlign: "center",
    color: "#888",
  },
};
