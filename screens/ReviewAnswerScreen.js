import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import he from 'he';

// components & utils
import BaseScreen from '../components/BaseScreen';
import { getBookmarks, toggleBookmark as toggleSupabaseBookmark } from '../utils/bookmarkUtils';
import { AppSettingsContext } from '../utils/AppSettingsContext';

// Import icons
import HashtagIcon from '../assets/General/hashtag.png';
import QuestionIcon from '../assets/General/question.png';
import CorrectIcon from '../assets/General/correct.png';
import WrongIcon from '../assets/General/wrong.png';
import Correct2Icon from '../assets/General/correct2.png';

// Utility to decode HTML-encoded strings (like `&quot;`)
const decodeHtml = (text) => he.decode(text || '');

export default function ReviewAnswerScreen() {
  const { theme } = useContext(AppSettingsContext);
  const navigation = useNavigation();
  const route = useRoute();

  // Destructure props passed from ResultScreen
  const { userAnswers = [], quizTitle = '' } = route.params || {};

  const [bookmarkedQuestions, setBookmarkedQuestions] = useState([]);

  // Animated scale values for each question's bookmark button
  const scaleMap = useRef({}).current;

  // On mount: fetch existing bookmarks and initialize animation scale refs
  useEffect(() => {
    const loadBookmarks = async () => {
      try {
        const bookmarks = await getBookmarks();
        setBookmarkedQuestions(bookmarks);
      } catch (err) {
        console.error('Failed to fetch bookmarks:', err);
      }
    };

    loadBookmarks();

    // Initialize animation scale value per question
    userAnswers.forEach((_, idx) => {
      if (!scaleMap[idx]) scaleMap[idx] = new Animated.Value(1);
    });
  }, [scaleMap, userAnswers]);

  // Toggle bookmark state for a question
  const toggleBookmark = async (question, index) => {
    const scale = scaleMap[index];

    // Animate bounce effect on icon tap
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.3,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Prepare data to be stored in Supabase
    const enriched = {
      quiz_id: `${quizTitle}`,
      quiz_title: quizTitle,
      question: question.question,
      correct_answer: question.correctAnswer,
      selected_answer: question.selectedAnswer,
      is_correct: question.isCorrect,
    };

    try {
      // Toggle bookmark in Supabase
      await toggleSupabaseBookmark(enriched);

      // Refresh bookmark list from server
      const latest = await getBookmarks();
      setBookmarkedQuestions(latest);
    } catch (err) {
      console.error('Bookmark toggle failed:', err);
    }
  };

  return (
    <BaseScreen>
      <View style={{ flex: 1, backgroundColor: theme.secondaryColor }}>
        <ScrollView contentContainerStyle={styles.container}>
          {/* Header */}
          <View style={[styles.card, { paddingBottom: 15 }]}>
            <View style={styles.headerRow}>
              <TouchableOpacity testID="back-button" onPress={() => navigation.goBack()}>
                <Ionicons name="chevron-back" size={24} color="#000" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Review Questions</Text>
              <View style={{ width: 20 }} />
            </View>
          </View>

          {/* Render each reviewed question */}
          {userAnswers.map((item, index) => (
            <View key={index} style={styles.card}>
              {/* Question Number */}
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Image source={HashtagIcon} style={styles.icon} />
                  <Text style={styles.qIndex}>Question {index + 1}</Text>
                </View>
                <TouchableOpacity testID="bookmark-icon-1" onPress={() => toggleBookmark(item, index)}>
                  <Animated.View
                    style={{
                      transform: [
                        { scale: scaleMap[index] || new Animated.Value(1) },
                      ],
                    }}>
                    <Ionicons
                      name={
                        bookmarkedQuestions.some(
                          (q) => q.question === item.question
                        )
                          ? 'bookmark'
                          : 'bookmark-outline'
                      }
                      size={20}
                      color="#e74c3c"
                    />
                  </Animated.View>
                </TouchableOpacity>
              </View>

              {/* Question Text */}
              <View style={styles.row}>
                <Image source={QuestionIcon} style={styles.icon} />
                <Text style={styles.question}>{decodeHtml(item.question)}</Text>
              </View>

              {/* User’s Answer and Correct Answer */}
              {item.isCorrect ? (
                <View style={styles.row}>
                  <Image source={CorrectIcon} style={styles.icon} />
                  <Text style={styles.correctAnswer}>
                    {decodeHtml(item.selectedAnswer)}
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.row}>
                    <Image source={WrongIcon} style={styles.icon} />
                    <Text style={styles.wrongAnswer}>
                      {decodeHtml(item.selectedAnswer)}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Image source={Correct2Icon} style={styles.icon} />
                    <Text style={styles.correctReveal}>
                      {decodeHtml(item.correctAnswer)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 5,
    marginLeft: 15,
    marginRight: 15,
    marginTop: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  container: {
    paddingBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
    resizeMode: 'contain',
  },
  qIndex: {
    fontWeight: '600',
    fontSize: 15,
    color: '#444',
  },
  question: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
    flex: 1,
    flexWrap: 'wrap',
  },
  correctAnswer: {
    color: '#28C76F',
    fontWeight: 'bold',
    fontSize: 15,
  },
  wrongAnswer: {
    color: '#e74c3c',
    fontWeight: 'bold',
    fontSize: 15,
  },
  correctReveal: {
    color: '#3498db',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
