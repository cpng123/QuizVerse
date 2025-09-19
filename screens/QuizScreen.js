import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useContext,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  Alert,
  AppState,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import he from 'he';

// components & hooks
import BaseScreen from '../components/BaseScreen';
import RedGlowImage from '../assets/General/warning.png';
import supabase from '../hooks/useSupabase';
import useSoundManager from '../hooks/useSoundManager';

// utils
import { saveQuizActivity } from '../utils/quizActivityTracker';
import { setQuizProgress } from '../utils/progressTracker';
import {
  saveQuizSession,
  getQuizSession,
  clearQuizSession,
} from '../utils/quizSessionTracker';
import { getStoredQuizId, setStoredQuizId } from '../utils/quizIdManager';
import {
  toggleBookmark as toggleSupabaseBookmark,
  getBookmarks,
} from '../utils/bookmarkUtils';
import { AppSettingsContext } from '../utils/AppSettingsContext';

// Renders a red animated overlay that flickers to indicate urgency (last 10 seconds)
const RedGlowOverlay = ({ flickerAnim }) => {
  const animatedStyle = {
    opacity: flickerAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.15, 0.55],
    }),
  };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.Image
        source={RedGlowImage}
        resizeMode="stretch"
        style={[
          StyleSheet.absoluteFillObject,
          animatedStyle,
          { zIndex: 99, width: '100%', height: '100%' },
        ]}
      />
    </View>
  );
};

export default function QuizScreen({ route, navigation }) {
  // Access theme and app settings from context
  const { theme, hapticsEnabled, soundEnabled } = useContext(AppSettingsContext);
  // Retrieve quiz title, quiz ID, and questions from navigation parameters
  const { quizTitle, quizId, questions = [] } = route.params;
  // Local state to store generated quiz ID for saving/restoring progress
  const [generatedQuizId, setGeneratedQuizId] = useState(quizId || null);

  // Custom sound manager with control over music and SFX
  const {
    playCorrect,
    playWrong,
    playCountdown,
    stopCountdown,
    stopMusic,
    resumeMusic,
  } = useSoundManager({ playMusic: soundEnabled, playSFX: soundEnabled });

  // ─── State Variables ─────────────────────────────────────────
  const [currentIndex, setCurrentIndex] = useState(0);                // Current question index
  const [selectedOption, setSelectedOption] = useState(null);         // User-selected answer
  const [xp, setXp] = useState(0);                                    // Total XP earned in quiz
  const [remainingTime, setRemainingTime] = useState(30);             // Timer per question
  const [timedOut, setTimedOut] = useState(false);                    // Whether time has run out
  const [shuffledOptions, setShuffledOptions] = useState([]);         // Randomized answer options
  const [hintUsed, setHintUsed] = useState(false);                    // Whether user used hint
  const [hintOptions, setHintOptions] = useState([]);                 // Options shown when hint is used
  const [showFeedback, setShowFeedback] = useState(false);            // Whether feedback pop-up is shown
  const [feedbackCorrect, setFeedbackCorrect] = useState(false);      // Whether last answer was correct
  const [feedbackMessage, setFeedbackMessage] = useState('');         // Message shown in feedback
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState([]); // All bookmarked questions
  const [isBookmarked, setIsBookmarked] = useState(false);            // Whether current question is bookmarked
  const [correctAnswers, setCorrectAnswers] = useState(0);            // Count of correct answers so far
  const [startTime, setStartTime] = useState(Date.now());             // Timestamp when quiz started
  const [pauseStartTime, setPauseStartTime] = useState(null);         // Timestamp when app was paused
  const [totalPausedDuration, setTotalPausedDuration] = useState(0);  // Total time app was paused
  const [userAnswer, setUserAnswer] = useState([]);                   // Array of user's answers and correctness
  const [isRestoring, setIsRestoring] = useState(true);               // Whether app is restoring saved state
  const [appState, setAppState] = useState(AppState.currentState);    // Tracks app foreground/background state
  const [backgroundTime, setBackgroundTime] = useState(null);         // When app last went to background
  const [totalBackgroundTime, setTotalBackgroundTime] = useState(0);  // Accumulated background time

  // ─── Refs ─────────────────────────────────────────────────────
  const progressAnim = useRef(new Animated.Value(1)).current;         // For progress bar animation (from 1 → 0)
  const feedbackAnim = useRef(new Animated.Value(100)).current;       // Controls feedback pop-up slide in/out
  const flickerAnim = useRef(new Animated.Value(0)).current;          // Used to animate red glow when time is low
  const bookmarkScale = useRef(new Animated.Value(1)).current;        // Animated scale effect for bookmark icon
  const quizCompletedRef = useRef(false);                             // Tracks if quiz has been completed

  // Current question based on index
  const currentQuestion = questions[currentIndex];

  // ─── Effect ─────────────────────────────────────────────────────
  // Restore or generate a unique quiz ID for session tracking and storage
  useEffect(() => {
    const restoreOrGenerateId = async () => {
      try {
        const storedId = await getStoredQuizId(quizTitle);
        if (storedId) {
          setGeneratedQuizId(storedId);
        } else {
          const newId = `${quizTitle}-${Date.now()}`;
          setGeneratedQuizId(newId);
          await setStoredQuizId(quizTitle, newId);
        }
      } catch (err) {
        console.error('Failed to generate or restore quizId:', err);
      }
    };
    restoreOrGenerateId();
  }, [quizTitle]);

  // Shuffle options on each new question and reset relevant states
  useEffect(() => {
    const options = [...currentQuestion.incorrect_answers];
    const insertIndex = Math.floor(Math.random() * (options.length + 1));
    options.splice(insertIndex, 0, currentQuestion.correct_answer);
    setShuffledOptions(options);
    setSelectedOption(null);
    setRemainingTime(30);
    setTimedOut(false);
    setHintUsed(false);
    setHintOptions([]);
  }, [
    currentIndex,
    currentQuestion.correct_answer,
    currentQuestion.incorrect_answers,
  ]);

  // Timer countdown and animated progress bar reset on each question
  useEffect(() => {
    progressAnim.setValue(1);
    const animation = Animated.timing(progressAnim, {
      toValue: 0,
      duration: 30000,
      useNativeDriver: false,
    });
    animation.start();

    const timer = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimedOut(true);
          setSelectedOption(null);
          setTimeout(() => handleNext(), 1500); // Auto-advance after timeout
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      animation.stop();
    };
  }, [currentIndex, handleNext, progressAnim]);

  // Red flicker animation and countdown sound when only 10 seconds remain
  useEffect(() => {
    if (remainingTime === 10) {
      if (soundEnabled) playCountdown();
      Animated.loop(
        Animated.sequence([
          Animated.timing(flickerAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(flickerAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }

    if (remainingTime === 0) {
      flickerAnim.stopAnimation();
      stopCountdown();
    }
  }, [remainingTime, flickerAnim, playCountdown, stopCountdown, soundEnabled]);

  // Load bookmarks from storage and check if current question is bookmarked
  useEffect(() => {
    const loadBookmarks = async () => {
      try {
        const bookmarks = await getBookmarks();
        setBookmarkedQuestions(bookmarks);
        const isMarked = bookmarks.some(
          (q) => q.question === currentQuestion.question
        );
        setIsBookmarked(isMarked);
      } catch (err) {
        console.error('Failed to load bookmarks:', err);
      }
    };
    loadBookmarks();
  }, [currentQuestion]);

  // Record quiz start time when component mounts
  useEffect(() => {
    setStartTime(Date.now());
  }, []);

  // Track app foreground/background state to calculate idle durations
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground
        const backgroundDuration = Date.now() - backgroundTime;
        setTotalBackgroundTime((prev) => prev + backgroundDuration);
      } else if (nextAppState.match(/inactive|background/)) {
        // App went to background
        setBackgroundTime(Date.now());
      }
      setAppState(nextAppState);
    });

    return () => {
      subscription.remove();
    };
  }, [appState, backgroundTime]);

  // Intercept navigation away during an active quiz and confirm user intent
  useFocusEffect(
    useCallback(() => {
      const onBeforeRemove = (e) => {
        if (quizCompletedRef.current) return; // Allow navigation if quiz is done

        e.preventDefault();
        Alert.alert(
          'Leave Quiz?',
          'You haven’t completed this quiz. Are you sure?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Leave',
              style: 'destructive',
              onPress: () => navigation.dispatch(e.data.action),
            },
          ]
        );
      };

      const unsubscribe = navigation.addListener(
        'beforeRemove',
        onBeforeRemove
      );
      return unsubscribe;
    }, [navigation])
  );

  // Track pause/resume duration to maintain accurate time stats
  useFocusEffect(
    useCallback(() => {
      const now = Date.now();

      // Resume: add pause duration
      if (pauseStartTime) {
        const pausedDuration = now - pauseStartTime;
        setTotalPausedDuration((prev) => prev + pausedDuration);
        setPauseStartTime(null); // Reset pause
      }

      return () => {
        // Pause: mark pause start
        setPauseStartTime(Date.now());
      };
    }, [pauseStartTime])
  );

  // Backup tracker to measure time lost when screen loses focus
  useFocusEffect(
    useCallback(() => {
      // When screen comes into focus
      const resumeTime = Date.now();

      return () => {
        // When screen loses focus
        const pauseTime = Date.now();
        setTotalBackgroundTime((prev) => prev + (pauseTime - resumeTime));
      };
    }, [])
  );

  // Restore saved quiz session state if it exists
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const session = await getQuizSession(quizTitle);
        if (session) {
          // Set all the saved state
          setCurrentIndex(session.currentIndex || 0);
          setXp(session.xp || 0);
          setUserAnswer(session.userAnswer || []);
          setCorrectAnswers(session.correctAnswers || 0);
          setStartTime(session.startTime || Date.now());
          setTotalBackgroundTime(session.totalBackgroundTime || 0);
          console.log('Restored session:', session);

          // Calculate correct answers count from userAnswer if not available
          if (!session.correctAnswers && session.userAnswer) {
            const correctCount = session.userAnswer.filter(
              (a) => a.isCorrect
            ).length;
            setCorrectAnswers(correctCount);
          }
        }
        setIsRestoring(false);
      } catch (error) {
        console.error('Failed to restore session:', error);
        setIsRestoring(false);
      }
    };

    restoreSession();
  }, [quizTitle]);

  // ─── Handlers ───────────────────────────────────────────────
  // Advance to the Next Question or Complete the Quiz
  const handleNext = useCallback(
    async (latestUserAnswer = userAnswer) => {
      // Save user’s current quiz progress
      const currentProgress = currentIndex + 1;
      setQuizProgress(quizTitle, currentProgress, questions.length);

      // Move to next question if available
      if (currentIndex + 1 < questions.length) {
        setCurrentIndex(currentIndex + 1);
      } else {
        // Quiz is completed
        if (!latestUserAnswer || latestUserAnswer.length !== questions.length) {
          console.error('Answer data incomplete!', {
            answers: latestUserAnswer,
            questions: questions.length,
          });
          return; // prevent incomplete save
        }

        // Clear stored session data
        await clearQuizSession(quizTitle);

        // Compute total quiz time (excluding background time)
        const endTime = Date.now();
        const totalTimeInSeconds = Math.floor(
          (endTime - startTime - totalBackgroundTime) / 1000
        );

        // Calculate score
        const correctCount = latestUserAnswer.filter((a) => a.isCorrect).length;
        const score = Math.round((correctCount / questions.length) * 100);
        quizCompletedRef.current = true;

        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user) {
            // Update XP and level in profile
            const { data: profile } = await supabase
              .from('profiles')
              .select('xp, level')
              .eq('user_id', user.id)
              .single();

            if (profile) {
              const newXp = profile.xp + xp;
              const newLevel = Math.floor(newXp / 1000);

              await supabase
                .from('profiles')
                .update({
                  xp: newXp,
                  level: newLevel,
                  last_active_date: new Date().toISOString().split('T')[0],
                })
                .eq('user_id', user.id);
            }

            // Save full quiz activity record
            await saveQuizActivity(user.id, {
              quizId: generatedQuizId,
              title: quizTitle,
              questions,
              answeredCount: questions.length,
              total: questions.length,
              progress: 1,
              status: 'completed',
              score,
              xp,
              time: totalTimeInSeconds,
              userAnswer: latestUserAnswer,
            });

            const answersToSave = latestUserAnswer.map((answer) => ({
              question: answer.question,
              selected: answer.selectedAnswer,
              correct: answer.correctAnswer,
              is_correct: answer.isCorrect,
            }));
          }
        } catch (error) {
          console.error('Failed to update stats:', error);
        }

        // Navigate to result screen
        navigation.replace('Results', {
          quizId: generatedQuizId,
          score,
          xp,
          timeTaken: totalTimeInSeconds,
          totalQuestions: questions.length,
          quizTitle,
          questions,
          userAnswer: latestUserAnswer,
        });
        stopMusic();
      }
    },
    [
      currentIndex,
      questions,
      navigation,
      xp,
      quizTitle,
      startTime,
      stopMusic,
      totalBackgroundTime,
      generatedQuizId,
      userAnswer,
    ]
  );

  // User Selects an Answer
  const handleOptionPress = async (option) => {
    stopCountdown(); // Stop the timer
    setSelectedOption(option);
    setTimedOut(false);
    setShowFeedback(true);

    // Trigger feedback animation
    Animated.timing(feedbackAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Check answer correctness
    const isAnswerCorrect = option === currentQuestion.correct_answer;
    let gained = 0;
    if (isAnswerCorrect) {
      gained = remainingTime * 10;
      if (hintUsed) {
        gained = Math.floor(gained / 2); // Penalty for using hint
      }
    }

    const newXp = xp + gained;
    const newCorrectAnswers = isAnswerCorrect
      ? correctAnswers + 1
      : correctAnswers;

    const newAnswer = {
      question: currentQuestion.question,
      correctAnswer: currentQuestion.correct_answer,
      selectedAnswer: option,
      isCorrect: isAnswerCorrect,
    };

    // Replace previous answer to same question, if any
    const filteredAnswers = userAnswer.filter(
      (a) => a.question !== currentQuestion.question
    );
    const newUserAnswer = [...filteredAnswers, newAnswer];

    // Update local state
    setXp(newXp);
    setCorrectAnswers(newCorrectAnswers);
    setUserAnswer(newUserAnswer);

    // Show result feedback
    if (isAnswerCorrect) {
      setFeedbackCorrect(true);
      setFeedbackMessage(`+ ${gained} XP${hintUsed ? ' (Hint Used)' : ''}`);
      if (soundEnabled) playCorrect();
      if (hapticsEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      setFeedbackCorrect(false);
      const consolation = [
        'Oof! That was tricky.',
        'XP missed... but knowledge gained!',
        "You'll get the next one!",
      ];
      setFeedbackMessage(
        consolation[Math.floor(Math.random() * consolation.length)]
      );
      if (soundEnabled) playWrong();
      if (hapticsEnabled) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }

    try {
      // Save session locally
      await saveQuizSession(quizTitle, {
        currentIndex: currentIndex + 1,
        xp: newXp,
        userAnswer: newUserAnswer,
        correctAnswers: newCorrectAnswers,
        startTime,
        totalBackgroundTime,
      });

      // Save in-progress quiz activity to Supabase
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        console.error(
          '❌ Failed to fetch user for saving quiz activity:',
          userError
        );
      } else {
        console.log('🔄 Saving IN-PROGRESS quiz activity to Supabase...');
        const result = await saveQuizActivity(user.id, {
          quizId: generatedQuizId,
          title: quizTitle,
          questions,
          answeredCount: newUserAnswer.length,
          total: questions.length,
          progress: (newUserAnswer.length / questions.length).toFixed(2),
          status: 'in_progress',
          score: 0,
          xp: newXp,
          time: 0,
          userAnswer: newUserAnswer,
        });
        console.log('✅ In-progress activity saved:', result);
      }
    } catch (err) {
      console.error('❌ Error while saving in-progress activity:', err);
    }

    // Proceed after showing feedback briefly
    setTimeout(() => {
      Animated.timing(feedbackAnim, {
        toValue: 100,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setShowFeedback(false);
        handleNext(newUserAnswer); // Use latest answers
      });
    }, 1500);
  };

  // Add/Remove Bookmark
  const toggleBookmark = async () => {
    // Animate bookmark button
    Animated.sequence([
      Animated.timing(bookmarkScale, {
        toValue: 1.3,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(bookmarkScale, {
        toValue: 1,
        duration: 150,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Data structure for bookmark
    const data = {
      quiz_id: generatedQuizId,
      quiz_title: quizTitle,
      question: currentQuestion.question,
      correct_answer: currentQuestion.correct_answer,
      selected_answer: selectedOption,
      is_correct: selectedOption === currentQuestion.correct_answer,
    };

    try {
      const result = await toggleSupabaseBookmark(data);
      const latest = await getBookmarks();
      setBookmarkedQuestions(latest);
      setIsBookmarked(result === 'added');
    } catch (error) {
      console.error('Bookmark toggle failed:', error);
    }
  };

  // Eliminate Two Incorrect Options
  const handleUseHint = () => {
    if (hintUsed || selectedOption) return; // Prevent reuse or after selection
    const correct = currentQuestion.correct_answer;
    const incorrects = currentQuestion.incorrect_answers;
    const keep = incorrects[Math.floor(Math.random() * incorrects.length)];

    // Keep correct answer and one random incorrect
    setHintOptions([correct, keep].sort(() => Math.random() - 0.5));
    setHintUsed(true);
  };

  return (
    <BaseScreen style={{ backgroundColor: theme.secondaryColor }}>
      <StatusBar style="dark" />
      <View style={styles.centeredWrapper}>
        {remainingTime <= 10 && <RedGlowOverlay flickerAnim={flickerAnim} />}
        <View style={styles.cardContainer}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity testID="return-button" onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{quizTitle}</Text>
            <TouchableOpacity testID="bookmark-icon" onPress={toggleBookmark}>
              <Animated.View style={{ transform: [{ scale: bookmarkScale }] }}>
                <Ionicons
                  name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={22}
                  color={isBookmarked ? '#e74c3c' : '#000'}
                />
              </Animated.View>
            </TouchableOpacity>
          </View>

          {/* Stats */}
          <View style={styles.statsWrapper}>
            <View
              style={[styles.statBox, { backgroundColor: theme.primaryColor }]}>
              <Ionicons name="checkmark-circle" size={18} color="#fff" />
              <Text style={styles.statText}>
                {currentIndex + 1}/{questions.length}
              </Text>
              <Text style={styles.separator}>|</Text>
              <Ionicons name="trophy" size={18} color="#fff" />
              <Text testID="xp-display" style={styles.statText}>{xp}</Text>
            </View>
          </View>

          {/* Question */}
          <View style={styles.questionBox}>
            <Text style={styles.questionText} testID="question-text">
              {he.decode(currentQuestion.question)}
            </Text>
          </View>

          {/* Timer Bar */}
          <View style={styles.timerWrapper}>
            <Text style={styles.timerLabel}>Time</Text>
            <View style={styles.timerBar}>
              <Animated.View
                style={[
                  styles.timerProgress,
                  {
                    backgroundColor: theme.primaryColor,
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            <Text testID="timer-count" style={styles.timerValue}>{remainingTime}s</Text>
          </View>

          {/* Options */}
          {(hintUsed ? hintOptions : shuffledOptions).map((option, index) => {
            const isCorrectAnswer = option === currentQuestion.correct_answer;
            const isSelected = selectedOption === option;
            const isCorrect = !timedOut && isSelected && isCorrectAnswer;
            const isWrong = !timedOut && isSelected && !isCorrectAnswer;
            const isCorrectRevealAfterWrong =
              !timedOut &&
              selectedOption &&
              selectedOption !== currentQuestion.correct_answer &&
              isCorrectAnswer;

            const isTimeoutReveal =
              timedOut && isCorrectAnswer && selectedOption === null;

            return (
              <TouchableOpacity
                key={index}
                testID={`option-${index}`}
                onPress={() => handleOptionPress(option)}
                style={[
                  styles.optionButton,
                  isCorrect && styles.correctOption,
                  isWrong && styles.wrongOption,
                  isCorrectRevealAfterWrong && styles.revealOnly,
                  isTimeoutReveal && styles.revealOnly,
                ]}
                disabled={!!selectedOption || timedOut}>
                <Text style={styles.optionText}>{he.decode(option)}</Text>
                {isCorrect && (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color="#2e7d32"
                    style={styles.checkIcon}
                  />
                )}
                {isWrong && (
                  <Ionicons
                    name="close"
                    size={20}
                    color={'#e74c3c'}
                    style={styles.checkIcon}
                  />
                )}
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[
              styles.hintButton,
              hintUsed && styles.hintButtonUsed,
              { backgroundColor: theme.primaryColor },
            ]}
            onPress={handleUseHint}
            disabled={hintUsed || !!selectedOption || timedOut}
            activeOpacity={0.85}>
            <Text style={styles.hintText}>
              {hintUsed ? 'Hint Used' : 'Use 50/50 Hint'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      {showFeedback && (
        <Animated.View
          style={[
            styles.feedbackPopup,
            feedbackCorrect ? styles.feedbackCorrect : styles.feedbackWrong,
            { transform: [{ translateY: feedbackAnim }] },
          ]}>
          <Text style={styles.feedbackTitle}>
            {feedbackCorrect ? 'Correct!' : 'Incorrect!'}
          </Text>
          <View style={styles.feedbackTag}>
            <Text
              style={[
                styles.feedbackTagText,
                feedbackCorrect
                  ? styles.feedbackCorrectText
                  : styles.feedbackWrongText,
              ]}>
              {feedbackMessage}
            </Text>
          </View>
        </Animated.View>
      )}
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  centeredWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    height: '95%',
    justifyContent: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  statsWrapper: {
    marginVertical: 12,
    alignItems: 'center',
  },
  statBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  statText: {
    color: '#fff',
    marginHorizontal: 6,
    fontWeight: '600',
  },
  separator: {
    color: '#fff',
    fontWeight: 'bold',
    marginHorizontal: 6,
  },
  questionBox: {
    backgroundColor: '#f8f8f8',
    borderRadius: 10,
    padding: 16,
    marginTop: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  timerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 8,
  },
  timerLabel: {
    fontWeight: '600',
    color: '#333',
  },
  timerValue: {
    fontWeight: '600',
    color: '#333',
  },
  timerBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 6,
    overflow: 'hidden',
  },
  timerProgress: {
    height: '100%',
  },
  optionButton: {
    backgroundColor: '#fff',
    borderColor: '#ccc',
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  correctOption: {
    borderColor: '#28C76F',
    backgroundColor: '#e1f7e5',
  },
  wrongOption: {
    borderColor: '#e74c3c',
    backgroundColor: '#fdecea',
  },
  revealOnly: {
    borderColor: '#28C76F',
    backgroundColor: '#e1f7e5',
  },
  optionText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  checkIcon: {
    marginLeft: 10,
  },
  hintButton: {
    marginTop: 'auto',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    width: '100%',
  },
  hintText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  hintButtonUsed: {
    backgroundColor: '#A0E6BA',
  },
  feedbackPopup: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 12,
    alignItems: 'center',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    zIndex: 100,
  },
  feedbackCorrect: {
    backgroundColor: '#28C76F',
  },
  feedbackWrong: {
    backgroundColor: '#e74c3c',
  },
  feedbackTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  feedbackTag: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  feedbackTagText: {
    fontWeight: '600',
    fontSize: 14,
  },
  feedbackCorrectText: {
    color: '#28C76F',
  },

  feedbackWrongText: {
    color: '#e74c3c',
  },
});
