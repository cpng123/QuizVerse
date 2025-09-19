import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const screenWidth = Dimensions.get("window").width;
const CARD_MARGIN = 20;
const CARD_WIDTH = (screenWidth - CARD_MARGIN * 3) / 2;

export default function QuizCard({ item, onPress, theme }) {
  return (
    <View style={styles.quizCard}>
      {/* Top Image */}
      <ImageBackground
        source={item.image}
        style={styles.quizImage}
        imageStyle={{
          borderTopLeftRadius: 15,
          borderTopRightRadius: 15,
        }}
      />

      {/* Info Row */}
      <View style={styles.infoRow}>
        <View style={styles.quizText}>
          <Text style={styles.quizName}>{item.name}</Text>
          <Text style={styles.quizMeta}>
            {item.questions.length} Qs · {item.difficulty}
          </Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          style={[styles.playButton, { backgroundColor: theme.primaryColor }]}
          onPress={onPress}
        >
          <Ionicons name="play" size={16} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Progression */}
      <View style={styles.progressRow}>
        <Text style={styles.progressText}>Progression</Text>
        <Text style={styles.progressPercent}>
          {`${Math.round(item.progress * 100)}%`}
        </Text>
      </View>

      <View style={styles.progressBarBackground}>
        <View
          testID="progress-bar-fill"
          style={[
            styles.progressBarFill,
            {
              width: `${item.progress * 100}%`,
              backgroundColor: theme.primaryColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  quizCard: {
    width: CARD_WIDTH,
    backgroundColor: "#fff",
    borderRadius: 15,
    marginRight: CARD_MARGIN,
    marginBottom: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 3,
  },
  quizImage: {
    width: "100%",
    height: 90,
    resizeMode: "cover",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  quizText: {
    flex: 1,
    marginRight: 10,
  },
  quizName: {
    fontWeight: "bold",
    fontSize: 13,
    marginBottom: 2,
  },
  quizMeta: {
    fontSize: 11,
    color: "#555",
  },
  playButton: {
    backgroundColor: "#28C76F",
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 10,
  },
  progressText: {
    fontSize: 10,
    color: "#888",
  },
  progressPercent: {
    fontSize: 10,
    color: "#999",
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: "#eee",
    borderRadius: 4,
    overflow: "hidden",
    marginHorizontal: 10,
    marginBottom: 15,
  },
  progressBarFill: {
    height: 6,
    borderRadius: 4,
  },
});
