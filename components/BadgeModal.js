import React, { useEffect, useRef, useContext, useState } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Share,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";

// hooks & utils
import supabase from "../hooks/useSupabase";
import { AppSettingsContext } from "../utils/AppSettingsContext";
import { badgeSync } from "../utils/badgeSync";
import { sanitizeUserStats } from "../utils/badgeUtils";
import { getUserStats } from "../utils/userStats";
import badgeDefinitions from "../utils/badgeDefinitions";

export default function BadgeModal({ visible, onClose, badge }) {
  const { theme, soundEnabled } = useContext(AppSettingsContext);
  const progress = badge ? parseInt(badge.status) : 0;
  const isUnlocked = progress === 100;
  const soundRef = useRef(null);
  const [userId, setUserId] = useState(null);

  // Retrieve the current session from Supabase to get the user ID
  useEffect(() => {
    const getSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();
        if (error) throw error;
        if (session?.user?.id) {
          setUserId(session.user.id);
        }
      } catch (err) {
        console.warn("Session error:", err);
      }
    };
    getSession();
  }, []);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Load the success sound on mount
  useEffect(() => {
    const loadSound = async () => {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require("../assets/sounds/success.mp3")
        );
        soundRef.current = sound;
      } catch (err) {
        console.warn("Sound loading error:", err);
      }
    };

    loadSound();

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  // Animate the badge image and play sound if it's unlocked and visible
  useEffect(() => {
    if (visible && isUnlocked) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.08,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      if (soundEnabled) playSuccessSound();
    } else {
      scaleAnim.setValue(1);
      opacityAnim.setValue(0);
    }
  }, [visible, isUnlocked, opacityAnim, scaleAnim, soundEnabled]);

  // Sound Playback & Cleanup
  const playSuccessSound = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.replayAsync();
      }
    } catch (err) {
      console.warn("Sound playback error:", err);
    }
  };

  const stopSoundAndClose = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.stopAsync();
      }
    } catch (err) {
      console.warn("Error stopping sound:", err);
    }
    onClose();
  };

  // Sharing Badge Achievement
  const handleShare = async () => {
    try {
      console.log("User tapped share");
      const result = await Share.share({
        message: `I just earned the "${badge.name}" badge in QuizVerse! 🏆\n${badge.description}`,
      });

      console.log("Share result:", result);
      if (result.action === Share.sharedAction) {
        console.log("Share confirmed by user");
        await recordShare();
      } else {
        console.log("Share dismissed or cancelled");
      }
    } catch (error) {
      console.warn("Sharing failed:", error);
    }
  };

  // Save Share Event & Sync Badge Unlocks
  const recordShare = async () => {
    if (!badge || !userId || !badge.id) {
      console.warn("❌ Cannot record share: missing data", { userId, badge });
      return;
    }

    const badgeId = badge.id.toString(); // Ensure correct type
    const timestamp = new Date().toISOString();

    console.log("🔍 Attempting update for user_badges:", {
      user_id: userId,
      badge_id: badgeId,
      shared_at: timestamp,
    });

    try {
      // Insert to shares table
      const { data: shareData, error: shareError } = await supabase
        .from("shares")
        .insert({
          user_id: userId,
          type: "badge",
          target_id: badge.name,
        })
        .select();

      if (shareError) {
        console.warn("❌ Supabase share insert failed:", shareError.message);
        return;
      }

      console.log("✅ Inserted share:", shareData);

      // Update shared_at in user_badges
      const { data: updateData, error: updateErr } = await supabase
        .from("user_badges")
        .update({
          shared_at: timestamp,
        })
        .eq("user_id", userId)
        .eq("badge_id", badgeId);

      if (updateErr) {
        console.warn("Failed to update user_badges:", updateErr.message);
      } else if (!updateData || updateData.length === 0) {
        console.warn(
          "No matching row found in user_badges. Nothing was updated."
        );
      } else {
        console.log("Updated user_badges to mark shared:", updateData);
      }
    } catch (err) {
      console.warn("Error in recordShare:", err.message || err);
    }
    // Refresh userStats and try to sync new badge unlocks
    const stats = await getUserStats(userId);
    const safeStats = sanitizeUserStats(stats);

    console.log("Running badge sync after share with stats:", safeStats);

    await badgeSync(userId, badgeDefinitions, safeStats);
  };

  if (!badge) return null; // Don't render if badge data is missing

  return (
    <Modal testID="badge-modal" visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={stopSoundAndClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <TouchableOpacity
            testID="close-button"
            style={styles.closeButton}
            onPress={stopSoundAndClose}
          >
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>

          <Text style={styles.statusHeader}>
            {isUnlocked ? "Congratulations!" : "Locked Badge"}
          </Text>

          <Animated.Image
            source={badge.img}
            style={[
              styles.image,
              {
                opacity: isUnlocked ? opacityAnim : 0.3,
                transform: [{ scale: isUnlocked ? scaleAnim : 1 }],
              },
            ]}
          />

          <Text style={styles.title}>{badge.name}</Text>
          <Text style={styles.desc}>
            {isUnlocked ? "Impressive progress!" : "Keep going!"}
          </Text>
          <Text style={styles.desc}>
            {isUnlocked
              ? `You've tackled ${badge.description} like a champ!`
              : `Complete ${badge.description} to earn this badge.`}
          </Text>

          {isUnlocked && (
            <TouchableOpacity
              style={[
                styles.shareButton,
                { backgroundColor: theme.primaryColor },
              ]}
              onPress={handleShare}
            >
              <Ionicons name="share-social" size={16} color="#fff" />
              <Text style={styles.shareText}>Share</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "80%",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    elevation: 5,
  },
  closeButton: {
    alignSelf: "flex-end",
  },
  statusHeader: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  image: {
    width: 180,
    height: 180,
    resizeMode: "contain",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  desc: {
    fontSize: 18,
    textAlign: "center",
    color: "#444",
    marginBottom: 4,
  },
  shareButton: {
    marginTop: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#28C76F",
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  shareText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
    marginLeft: 8,
  },
});
