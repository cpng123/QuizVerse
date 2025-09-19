import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// components
import QuizCard from '../components/QuizCard';
import BaseScreen from '../components/BaseScreen';
import ScreenHeader from '../components/ScreenHeader';

// hooks & utils
import { fetchQuizSetsByCategory } from '../hooks/useQuiz';
import { categoryImageMap, idToNameMap } from '../utils/categoryUtils';
import { getQuizProgress } from '../utils/progressTracker';
import { AppSettingsContext } from '../utils/AppSettingsContext';

export default function AllCategoriesQuizScreen({ route, navigation }) {
  const { theme } = useContext(AppSettingsContext);
  const [loadingProgress, setLoadingProgress] = useState({});

  // Params passed from previous screen
  const {
    categoryName,
    categoryImage: routeImage,
    categoryId: routeId,
    quizSets = [],
  } = route.params;

  // Resolve categoryId and fallback image
  const categoryId =
    routeId ||
    Object.keys(idToNameMap).find((key) => idToNameMap[key] === categoryName);

  const categoryImage =
    routeImage ||
    categoryImageMap[categoryId] ||
    require('../assets/Categories/default.jpg');

  // Local state
  const [quizData, setQuizData] = useState(quizSets);
  const [isReversed, setIsReversed] = useState(false);

  // Load quizzes with progress if needed
  useEffect(() => {
    const loadQuizzesWithProgress = async () => {
      let sets = quizSets;

      // If no quizzes were passed in, fetch them
      if (!quizSets || quizSets.length === 0) {
        const response = await fetchQuizSetsByCategory(
          categoryId,
          categoryName
        );
        sets = response.data;
      }

      // Attach progress to each quiz
      const quizzesWithProgress = await Promise.all(
        sets.map(async (quiz) => {
          try {
            setLoadingProgress((prev) => ({ ...prev, [quiz.name]: true }));
            const progress = await getQuizProgress(quiz.name);
            return {
              ...quiz,
              progress: progress,
              quiz_title: quiz.name,
            };
          } finally {
            setLoadingProgress((prev) => ({ ...prev, [quiz.name]: false }));
          }
        })
      );

      setQuizData(quizzesWithProgress);
    };
    loadQuizzesWithProgress();
  }, [categoryId, categoryName, quizSets]);

  // Toggle sorting direction
  const handleSortToggle = () => {
    setIsReversed((prev) => !prev);
  };

  return (
    <BaseScreen>
      <View style={styles.container}>
        {/* Header with back button */}
        <ScreenHeader title={categoryName} onBack={() => navigation.goBack()} />

        {/* Category Banner */}
        <Image
          source={categoryImage}
          style={styles.banner}
          resizeMode="cover"
        />

        {/* Quiz Count & Filter */}
        <View style={styles.subHeader}>
          <Text style={styles.quizCount}>{quizData.length} Quizzes</Text>
          <TouchableOpacity onPress={handleSortToggle} testID="sort-toggle">
            <Ionicons name="filter-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Quiz Grid */}
        <FlatList
          data={isReversed ? [...quizData].reverse() : quizData}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <QuizCard
              item={item}
              theme={theme}
              onPress={() => {
                navigation.navigate('Quiz', {
                  quizTitle: item.name,
                  questions: item.questions,
                });
              }}
              style={styles.quizCard}
            />
          )}
        />
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F2',
    paddingTop: 10,
  },
  banner: {
    width: '90%',
    height: 150,
    alignSelf: 'center',
    borderRadius: 16,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  quizCount: {
    fontSize: 18,
    fontWeight: '600',
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  gridContent: {
    paddingBottom: 30,
  },
  quizCard: {
    width: '48%',
  },
});
