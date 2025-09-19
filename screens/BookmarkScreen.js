import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useContext,
} from 'react';
import {
  Alert,
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  TextInput,
  PanResponder,
  RefreshControl,
} from 'react-native';
import he from 'he';
import { Ionicons } from '@expo/vector-icons';

// components & utils
import BaseScreen from '../components/BaseScreen';
import FilterTabs from '../components/FilterTabs';
import SwipeHintOverlay from '../components/SwipeHintOverlay';
import { deleteBookmarkById } from '../utils/bookmarkUtils';
import { AppSettingsContext } from '../utils/AppSettingsContext';
import { getBookmarks } from '../utils/bookmarkUtils';

// assets
import HashtagIcon from '../assets/General/hashtag.png';
import QuestionIcon from '../assets/General/question.png';
import CorrectIcon from '../assets/General/correct.png';
import WrongIcon from '../assets/General/wrong.png';
import Correct2Icon from '../assets/General/correct2.png';
import LogoIcon from '../assets/General/logo2.png';

export default function BookmarkScreen({ navigation }) {
  const { theme } = useContext(AppSettingsContext);

  // Local state
  const [bookmarkedQuestions, setBookmarkedQuestions] = useState([]);
  const [filter, setFilter] = useState('all');
  const filterTypes = ['all', 'correct', 'incorrect'];
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const underlineScale = useRef(new Animated.Value(0)).current;

  // Load bookmarks from storage
  const fetchBookmarks = async () => {
    try {
      const bookmarks = await getBookmarks();
      setBookmarkedQuestions(bookmarks);
    } catch (err) {
      console.error('Failed to fetch bookmarks:', err);
    }
  };

  // Pull to refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookmarks();
    setRefreshing(false);
  };

  // Swipe gesture to switch filters
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 20; // Only respond to horizontal swipe
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -50) {
          // Swipe left
          setActiveIndex((prev) => {
            const next = Math.min(prev + 1, filterTypes.length - 1);
            setFilter(filterTypes[next]);
            animateUnderline();
            return next;
          });
        } else if (gestureState.dx > 50) {
          // Swipe right
          setActiveIndex((prev) => {
            const next = Math.max(prev - 1, 0);
            setFilter(filterTypes[next]);
            animateUnderline();
            return next;
          });
        }
      },
    })
  ).current;

  // Load on screen focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchBookmarks);
    return unsubscribe;
  }, [navigation]);

  // Filter + Search Logic
  const filteredBookmarks = bookmarkedQuestions.filter((q) => {
    const matchesFilter =
      filter === 'all' ||
      (filter === 'correct' && q.is_correct) ||
      (filter === 'incorrect' && q.selected_answer != null && !q.is_correct);

    const lowerQuery = searchQuery.toLowerCase();
    const matchesSearch =
      q.question.toLowerCase().includes(lowerQuery) ||
      (q.quiz_title && q.quiz_title.toLowerCase().includes(lowerQuery)) ||
      (q.correct_answer && q.correct_answer.toLowerCase().includes(lowerQuery));

    return matchesFilter && (!searchQuery || matchesSearch);
  });

  // Animate underline when switching tabs
  const animateUnderline = useCallback(() => {
    underlineScale.setValue(0);
    Animated.timing(underlineScale, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [underlineScale]);

  useEffect(() => {
    animateUnderline();
  }, [activeIndex, animateUnderline]);

  // Delete a bookmark
  const handleDelete = (id) => {
    Alert.alert(
      'Delete Bookmark',
      'Are you sure you want to delete this bookmark?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBookmarkById(id);
              setBookmarkedQuestions((prev) => prev.filter((q) => q.id !== id));
            } catch (err) {
              console.error('Failed to delete bookmark:', err);
            }
          },
        },
      ]
    );
  };

  // Render each bookmarked item
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      {/* Quiz Title + Delete Button */}
      <View style={styles.row}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Image source={HashtagIcon} style={styles.icon} />
          <Text style={styles.quizTitle}>
            {item.quiz_title || 'Untitled Quiz'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => handleDelete(item.id)}>
          <Ionicons testID={`trash-icon-${item.id}`} name="trash" size={22} color="#e74c3c" />
        </TouchableOpacity>
      </View>

      {/* Question */}
      <View style={styles.row}>
        <Image source={QuestionIcon} style={styles.icon} />
        <Text style={styles.question}>{he.decode(item.question || '')}</Text>
      </View>

      {/* Answer display */}
      {item.selected_answer == null ? (
        <View style={styles.row}>
          <Image source={Correct2Icon} style={styles.icon} />
          <Text style={styles.correctReveal}>
            {he.decode(item.correct_answer || '')}
          </Text>
        </View>
      ) : item.is_correct ? (
        <View style={styles.row}>
          <Image source={CorrectIcon} style={styles.icon} />
          <Text style={styles.correctAnswer}>
            {he.decode(item.selected_answer || '')}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.row}>
            <Image source={WrongIcon} style={styles.icon} />
            <Text style={styles.wrongAnswer}>
              {he.decode(item.selected_answer || '')}
            </Text>
          </View>
          <View style={styles.row}>
            <Image source={Correct2Icon} style={styles.icon} />
            <Text style={styles.correctReveal}>
              {he.decode(item.correct_answer || '')}
            </Text>
          </View>
        </>
      )}
    </View>
  );

  return (
    <BaseScreen>
      <View style={styles.container}>
        {/* Header Row */}
        <View style={styles.headerRow}>
          <Image source={LogoIcon} style={styles.logo} />
          <Text style={styles.headerTitle}>Bookmark</Text>
          <TouchableOpacity
            onPress={() => {
              if (showSearch) {
                setSearchQuery('');
              }
              setShowSearch(!showSearch);
            }}>
            <Ionicons
              name={showSearch ? 'close' : 'search'}
              size={24}
              color="#333"
            />
          </TouchableOpacity>
        </View>

        {/* Search Box */}
        {showSearch && (
          <View style={styles.searchContainer}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search bookmarked questions..."
              style={styles.searchInput}
              autoFocus
            />
          </View>
        )}

        {/* Filter Tabs */}
        <FilterTabs
          filterTypes={filterTypes}
          activeFilter={filter}
          setActiveFilter={(val) => {
            setFilter(val);
            setActiveIndex(filterTypes.findIndex((t) => t === val));
          }}
          underlineColor={theme.primaryColor}
        />

        {/* Subtitle */}
        <Text style={styles.subtitle}>
          {filteredBookmarks.length} Bookmarked Question
          {filteredBookmarks.length !== 1 ? 's' : ''}
        </Text>

        {/* Bookmark List */}
        <View testID="swipe-area" style={styles.swipeArea} {...panResponder.panHandlers}>
          {filteredBookmarks.length === 0 ? (
            <Text style={styles.empty}>No bookmarks found.</Text>
          ) : (
            <FlatList
              data={filteredBookmarks}
              keyExtractor={(item, idx) => idx.toString()}
              renderItem={renderItem}
              contentContainerStyle={{
                paddingBottom: 65,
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
      </View>

      {/* Swipe gesture hint */}
      <SwipeHintOverlay />
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eef9f0',
    paddingTop: 12,
  },
  swipeArea: {
    flex: 1,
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
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  searchInput: {
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderColor: '#ccc',
    borderWidth: 1,
  },
  subtitle: {
    fontSize: 18,
    color: '#555',
    textAlign: 'center',
    marginVertical: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingLeft: 16,
    paddingTop: 16,
    paddingBottom: 10,
    paddingRight: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quizTitle: {
    fontWeight: 'bold',
    color: '#555',
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
    resizeMode: 'contain',
  },
  question: {
    fontSize: 15,
    color: '#444',
    paddingRight: 25,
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
  empty: {
    marginTop: 50,
    textAlign: 'center',
    fontSize: 16,
    color: '#888',
  },
});
