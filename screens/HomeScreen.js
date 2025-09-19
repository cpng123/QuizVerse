import React, {
  useEffect,
  useState,
  useMemo,
  useContext,
  useCallback,
} from "react";
import {
  FlatList,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

// components
import BaseScreen from "../components/BaseScreen";
import StatsBanner from "../components/StatsBanner";
import DailyChallenge from "../components/DailyChallenge";
import CategoryCard from "../components/CategoryCard";
import QuizCard from "../components/QuizCard";
import ThemePickerModal from "../components/ThemePickerModal";

// hooks
import { useCategories } from "../hooks/useCategories";
import { fetchQuizSetsByCategory } from "../hooks/useQuiz";
import useUserStats from "../hooks/useUserStats";
import supabase from "../hooks/useSupabase";

// utils
import { getQuizStats } from "../utils/quizStats";
import { getQuizProgress } from "../utils/progressTracker";
import { AppSettingsContext } from "../utils/AppSettingsContext";

export default function HomeScreen({ navigation }) {
  // Theme & Settings
  const { themeName, changeTheme, theme } = useContext(AppSettingsContext);
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Stats and user info
  const { stats, loading, refetch } = useUserStats();
  const [localDayStreak, setLocalDayStreak] = useState(0);

  // Quiz Categories and data
  const categoryCards = useCategories();
  const [quizSetsByCategory, setQuizSetsByCategory] = useState({});

  // Pull to refresh
  const [refreshing, setRefreshing] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState({});

  // Refetch user stats when screen focused
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  // Pull to refresh handler
  const onRefresh = async () => {
    setRefreshing(true);
    await refetch(); // refresh user stats
    await loadQuizzes(); // refresh quizzes
    setRefreshing(false);
  };

  // Load quizzes for selected categories
  const loadQuizzes = useCallback(async () => {
    const target = [
      "General Knowledge",
      "Books",
      "Music",
      "Film",
      "Video Games",
    ];

    for (const catName of target) {
      const category = categoryCards.find((c) => c.name === catName);
      if (category) {
        const response = await fetchQuizSetsByCategory(
          category.id,
          catName.replace(/\s/g, "")
        );
        // Add quiz progress to each quiz
        const quizzesWithProgress = await Promise.all(
          response.data.map(async (quiz) => {
            try {
              setLoadingProgress((prev) => ({ ...prev, [quiz.name]: true }));
              const progress = await getQuizProgress(quiz.name);
              return { ...quiz, progress };
            } finally {
              setLoadingProgress((prev) => ({ ...prev, [quiz.name]: false }));
            }
          })
        );
        // Update state
        setQuizSetsByCategory((prev) => ({
          ...prev,
          [category.name]: quizzesWithProgress,
        }));
      }
    }
  }, [categoryCards]);

  // Load local daily streak for display
  useEffect(() => {
    const loadLocalDayStreak = async () => {
      const localStats = await getQuizStats();
      setLocalDayStreak(localStats.dayStreak);
    };
    loadLocalDayStreak();
  }, []);

  // Initial load and reload on navigation focus
  useEffect(() => {
    loadQuizzes();
    const unsubscribe = navigation.addListener("focus", loadQuizzes);
    return unsubscribe;
  }, [navigation, categoryCards, loadQuizzes]);

  // Select a few random categories for featured section
  const featuredCategories = useMemo(() => {
    return categoryCards
      .slice()
      .sort(() => 0.5 - Math.random())
      .slice(0, 8);
  }, [categoryCards]);

  // For testing purposes only
  // Clear all local quiz session data & incomplete Supabase entries
  const clearAllQuizSessions = async () => {
    const keys = await AsyncStorage.getAllKeys();

    const keysToClear = keys.filter(
      (k) =>
        k.startsWith("session_") ||
        k.startsWith("quiz_id:") ||
        k === "quizHistory"
    );

    await AsyncStorage.multiRemove(keysToClear);
    console.log("✅ Cleared local quiz cache");

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      console.error("❌ Auth error:", error);
      alert("⚠️ Only local cache cleared (auth error)");
      return;
    }

    const { error: dbError } = await supabase
      .from("quiz_activity")
      .delete()
      .eq("user_id", user.id)
      .eq("status", "in_progress");

    if (dbError) {
      console.error("❌ Failed to delete Supabase data:", dbError);
      alert("⚠️ Local cache cleared, but Supabase not updated");
    } else {
      console.log("✅ Supabase in-progress entries cleared");
      alert("✅ All quiz sessions and Supabase in-progress records cleared");
    }
  };

  return (
    <BaseScreen style={{ paddingBottom: 60 }}>
      <FlatList
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primaryColor}
          />
        }
        ListHeaderComponent={
          <>
            {/* Stats Banner with theme switch */}
            <StatsBanner
              stats={{
                quizTaken: stats?.quiz_count || 0,
                recentAccuracy: stats?.recent_accuracy || 0,
                dayStreak: localDayStreak,
                totalXP: stats?.xp || 0,
              }}
              onThemePress={() => setShowThemePicker(true)}
            />

            {/* Theme Picker Modal */}
            <ThemePickerModal
              visible={showThemePicker}
              currentTheme={themeName}
              onSelectTheme={changeTheme}
              onClose={() => setShowThemePicker(false)}
            />

            {/* Daily Challenge Banner */}
            <DailyChallenge navigation={navigation} theme={theme} />

            {/* Featured Category Explore */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Let's Explore</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate("AllCategories")}
              >
                <Text style={styles.viewAll}>View All</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              testID="explore-list"
              data={featuredCategories}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.exploreList}
              renderItem={({ item }) => (
                <CategoryCard
                  testID="explore-item"
                  item={item}
                  cardStyle={{ marginRight: 10 }}
                  onPress={() =>
                    navigation.navigate("AllCategoriesQuiz", {
                      categoryName: item.name,
                      quizSets: quizSetsByCategory[item.name],
                      categoryId: item.originalId,
                      categoryImage: item.image,
                    })
                  }
                />
              )}
              showsHorizontalScrollIndicator={false}
            />

            {/* Quiz Sets by Category */}
            {Object.entries(quizSetsByCategory).map(([cat, quizzes]) => (
              <View key={cat}>
                {/* Header with Load More */}
                <View style={styles.quizSectionHeader}>
                  <Text style={styles.quizSectionTitle}>{cat}</Text>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate("AllCategoriesQuiz", {
                        categoryName: cat,
                        quizSets: quizzes,
                        categoryImage: quizzes[0]?.image,
                      })
                    }
                  >
                    <Text style={styles.loadMore}>Load More</Text>
                  </TouchableOpacity>
                </View>

                {/* Show up to 2 quiz cards */}
                <View style={styles.quizCardRow}>
                  {quizzes?.slice(0, 2).map((item) => (
                    <QuizCard
                      testID="quiz-card"
                      key={item.id}
                      item={item}
                      theme={theme}
                      onPress={() =>
                        navigation.navigate("Quiz", {
                          quizId: item.id,
                          quizTitle: item.name,
                          questions: item.questions,
                        })
                      }
                    />
                  ))}
                </View>
              </View>
            ))}

            {/* Explore All Categories Button */}
            <View style={styles.viewAllContainer}>
              <TouchableOpacity
                onPress={() => navigation.navigate("AllCategories")}
                activeOpacity={0.85}
                style={[
                  styles.viewAllCardFilled,
                  { backgroundColor: theme.primaryColor },
                ]}
              >
                <Ionicons
                  name="search"
                  size={20}
                  color="#fff"
                  style={styles.viewAllIcon}
                />
                <Text style={styles.viewAllCardTextFilled}>
                  Explore All Categories
                </Text>
              </TouchableOpacity>
            </View>
          </>
        }
      />
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginTop: 20,
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  viewAll: {
    color: "#0D0073",
    fontWeight: "bold",
  },
  exploreList: {
    paddingLeft: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },

  quizSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  quizSectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  loadMore: {
    color: "#0D0073",
    fontWeight: "bold",
  },
  quizCardRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  viewAllContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  viewAllCardFilled: {
    width: "90%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#28C76F",
    borderRadius: 16,
    paddingVertical: 14,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  viewAllCardTextFilled: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  viewAllIcon: {
    marginRight: 8,
  },
});
