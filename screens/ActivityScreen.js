import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  PanResponder,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

// components
import BaseScreen from '../components/BaseScreen';
import FilterTabs from '../components/FilterTabs';
import HorizontalQuizCard from '../components/HorizontalQuizCard';
import SwipeHintOverlay from '../components/SwipeHintOverlay';

// hooks & utils
import { allLocalData } from '../hooks/useQuiz';
import supabase from '../hooks/useSupabase';
import quizImageMap from '../utils/quizImageMap';
import { getAbbreviationByName } from '../utils/categoryUtils';
import { AppSettingsContext } from '../utils/AppSettingsContext';

export default function ActivityScreen({ navigation }) {
  const { theme } = useContext(AppSettingsContext);

  // State for quiz data and UI controls
  const [tab, setTab] = useState('inProgress');
  const [quizzesInProgress, setQuizzesInProgress] = useState([]);
  const [quizzesCompleted, setQuizzesCompleted] = useState([]);
  const [sortMode, setSortMode] = useState('default');

  const tabTypes = ['inProgress', 'completed'];
  const [activeIndex, setActiveIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // Refresh handler
  const onRefresh = async () => {
    setRefreshing(true);
    await loadQuizData();
    setRefreshing(false);
  };

  // Enable swipe gestures for tab switch
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 20,
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -50) {
          setActiveIndex((prev) => {
            const next = Math.min(prev + 1, tabTypes.length - 1);
            setTab(tabTypes[next]);
            return next;
          });
        } else if (gestureState.dx > 50) {
          setActiveIndex((prev) => {
            const next = Math.max(prev - 1, 0);
            setTab(tabTypes[next]);
            return next;
          });
        }
      },
    })
  ).current;

  // Fetch quiz activity on screen focus
  useFocusEffect(
    React.useCallback(() => {
      loadQuizData();
    }, [])
  );

  const sortedInProgress = [...quizzesInProgress].sort((a, b) => {
    if (sortMode === 'default') {
      return new Date(b.updated_at) - new Date(a.updated_at); // recent first
    }

    const aProgress =
      a.progress ?? ((a.answered_count || 0) / (a.total_questions || 1)) * 100;
    const bProgress =
      b.progress ?? ((b.answered_count || 0) / (b.total_questions || 1)) * 100;

    if (sortMode === 'desc') {
      return bProgress - aProgress;
    } else if (sortMode === 'asc') {
      return aProgress - bProgress;
    }
    return 0;
  });

  const sortedCompleted = [...quizzesCompleted].sort((a, b) => {
    if (sortMode === 'default') {
      return new Date(b.updated_at) - new Date(a.updated_at); // Default sort by most recent
    }

    if (sortMode === 'desc') {
      return (b.score || 0) - (a.score || 0); // Sort by highest score first
    } else if (sortMode === 'asc') {
      return (a.score || 0) - (b.score || 0); // Sort by lowest score first
    }
    return 0;
  });

  // Load quiz progress from Supabase
  const loadQuizData = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error('Failed to load user:', userError);
        return;
      }

      const { data, error } = await supabase
        .from('quiz_activity')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      setQuizzesInProgress(data.filter((q) => q.status === 'in_progress'));
      setQuizzesCompleted(data.filter((q) => q.status === 'completed'));
    } catch (err) {
      console.error('Error loading activity:', err);
    }
  };

  // Resume or restart quiz on press
  const handleQuizPress = (item, isCompleted) => {
    let questions = item.questions;

    // Fallback logic if questions are missing
    if (!Array.isArray(questions) || questions.length === 0) {
      console.log('No questions found, attempting to load from fallback data');

      try {
        const parts = item.quiz_id?.split('-');
        const categoryName = parts[0]?.trim();
        const difficulty = parts[1]?.trim().toLowerCase();
        const setNumber = parseInt(parts[2]?.trim()) || 1;

        // Normalize categoryName to match allLocalData keys
        const normalizedCategoryName = categoryName.replace(/\s+/g, ' ').trim();
        console.log('Normalized Category Name:', normalizedCategoryName);

        // Ensure category and difficulty exist in allLocalData
        if (!allLocalData[normalizedCategoryName]) {
          console.warn(
            `⚠️ No data found for category: ${normalizedCategoryName}`
          );
          throw new Error(
            `No data found for category: ${normalizedCategoryName}`
          );
        }

        const dataSet = allLocalData[normalizedCategoryName]?.[difficulty];
        if (!dataSet || !dataSet.results || dataSet.results.length === 0) {
          console.warn(
            `⚠️ No questions found for category: ${normalizedCategoryName}, difficulty: ${difficulty}`
          );
          throw new Error('No data found for this category/difficulty.');
        }

        const fullQuestions = dataSet.results || [];
        const sliceStart = (setNumber - 1) * 10;
        questions = fullQuestions.slice(sliceStart, sliceStart + 10);
        console.log('Loaded fallback questions:', questions);
      } catch (err) {
        console.warn(
          '⚠️ Failed to backfill quiz questions for',
          item.quiz_id,
          err
        );
        alert('Quiz data is missing or corrupted.');
        return;
      }
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      alert('Quiz data is missing or corrupted.');
      return;
    }

    // Navigate based on whether quiz is completed or in progress
    if (isCompleted) {
      navigation.navigate('Quiz', {
        quizTitle: item.quiz_title || item.quiz_id,
        questions, // Same questions as before
        restart: true, // Restart flag to reset quiz progress
      });
    } else {
      navigation.navigate('Quiz', {
        quizTitle: item.quiz_title || item.quiz_id,
        questions,
        resume: true, // Resume flag to continue from saved progress
      });
    }
  };

  // Render single quiz card (in progress or completed)
  const renderQuizItem = (item, isCompleted = false) => {
    let image = require('../assets/Quiz/placeholder.jpg');

    try {
      const parts = item.quiz_id?.split('-');
      const categoryName = parts[0]?.trim() || '';
      const difficulty = parts[1]?.trim().toLowerCase();
      const difficultyToIndex = { easy: 1, medium: 2, hard: 3 };
      const diffIndex = difficultyToIndex[difficulty] || 1;
      const abbrev = getAbbreviationByName(categoryName);
      const imageKey = `${abbrev}-${diffIndex}`;
      if (quizImageMap[imageKey]) {
        image = quizImageMap[imageKey];
      }
    } catch (err) {
      console.warn('Failed to resolve image for item:', item.id, err);
    }

    return (
      <HorizontalQuizCard
        item={{ ...item, image }}
        isCompleted={isCompleted}
        color={theme.primaryColor}
        onPress={() => handleQuizPress(item, isCompleted)}
      />
    );
  };

  return (
    <BaseScreen>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Image
            source={require('../assets/General/logo2.png')}
            style={styles.logo}
          />
          <Text style={styles.headerTitle}>Recent Activity</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Filter Tabs (In Progress / Completed) */}
        <FilterTabs
          filterTypes={tabTypes}
          activeFilter={tab}
          setActiveFilter={(val) => {
            setTab(val);
            setActiveIndex(tabTypes.findIndex((t) => t === val));
            setSortMode('default');
          }}
          underlineColor={theme.primaryColor}
        />

        {/* Subheader with sort toggle */}
        <View style={styles.subheaderRow}>
          <Text style={styles.subheaderText}>
            {tab === 'inProgress'
              ? `${quizzesInProgress.length} Quizzes In Progress`
              : `${quizzesCompleted.length} Quizzes Completed`}
          </Text>
          <TouchableOpacity
            onPress={() => {
              if (sortMode === 'default') setSortMode('desc');
              else if (sortMode === 'desc') setSortMode('asc');
              else setSortMode('default');
            }}>
            <View style={styles.sortWrapper}>
              <Text style={[styles.sortLabel, { color: theme.primaryColor }]}>
                {sortMode === 'default'
                  ? 'Recent'
                  : tab === 'completed'
                  ? sortMode === 'desc'
                    ? 'Score ↓'
                    : 'Score ↑'
                  : sortMode === 'desc'
                  ? 'Progress ↓'
                  : 'Progress ↑'}
              </Text>

              <Ionicons
                name="swap-vertical"
                size={16}
                color={theme.primaryColor}
                style={{ marginLeft: 4 }}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* Quiz List (swipe enabled) */}
        <View style={{ flex: 1 }} {...panResponder.panHandlers}>
          {tab === 'inProgress' ? (
            quizzesInProgress.length === 0 ? (
              <Text style={styles.empty}>No quizzes in progress</Text>
            ) : (
              <FlatList
                data={sortedInProgress}
                keyExtractor={(item) => item.quiz_id}
                renderItem={({ item }) => renderQuizItem(item, false)}
                contentContainerStyle={{
                  paddingBottom: 80,
                  paddingTop: 4,
                  paddingHorizontal: 20,
                }}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    tintColor={theme.primaryColor}
                  />
                }
              />
            )
          ) : quizzesCompleted.length === 0 ? (
            <Text style={styles.empty}>No quizzes completed yet</Text>
          ) : (
            <FlatList
              data={sortedCompleted}
              keyExtractor={(item) => item.quiz_id}
              renderItem={({ item }) => renderQuizItem(item, true)}
              contentContainerStyle={{
                paddingBottom: 80,
                paddingTop: 4,
                paddingHorizontal: 20,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={theme.primaryColor}
                />
              }
            />
          )}
        </View>

        {/* Swipe gesture hint */}
        <SwipeHintOverlay />
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef9f0',
    paddingTop: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  logo: {
    width: 34,
    height: 34,
    resizeMode: 'contain',
  },
  subheaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
    paddingHorizontal: 20,
  },
  subheaderText: {
    fontSize: 18,
    color: '#555',
    fontWeight: '600',
  },
  sortWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#28C76F',
  },
  empty: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#888',
  },
});
