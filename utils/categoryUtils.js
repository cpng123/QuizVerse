import AsyncStorage from '@react-native-async-storage/async-storage';

export const CATEGORY_CACHE_KEY = 'cachedCategories';
export const CATEGORY_TIMESTAMP_KEY = 'categoriesLastFetched';
export const REFRESH_INTERVAL_HOURS = 7 * 24; // one week

// Maps Category ID to readable name
export const idToNameMap = {
  9: 'General Knowledge',
  10: 'Books',
  11: 'Film',
  12: 'Music',
  13: 'Musicals & Theatres',
  14: 'Television',
  15: 'Video Games',
  16: 'Board Games',
  17: 'Science & Nature',
  18: 'Computers',
  19: 'Mathematics',
  20: 'Mythology',
  21: 'Sports',
  22: 'Geography',
  23: 'History',
  24: 'Politics',
  25: 'Art',
  26: 'Celebrities',
  27: 'Animals',
  28: 'Vehicles',
  29: 'Comics',
  30: 'Gadgets',
  31: 'Anime',
  32: 'Cartoon & Animation',
};

export const categoryAbbrevMap = {
  9: 'gen',
  10: 'books',
  11: 'film',
  12: 'music',
  13: 'theat',
  14: 'tv',
  15: 'games',
  16: 'board',
  17: 'sci',
  18: 'comp',
  19: 'math',
  20: 'myth',
  21: 'sport',
  22: 'geo',
  23: 'hist',
  24: 'pol',
  25: 'art',
  26: 'fame',
  27: 'animal',
  28: 'cars',
  29: 'comic',
  30: 'gadget',
  31: 'anime',
  32: 'cartoon',
};

// Category ID to image mapping
export const categoryImageMap = {
  9: require('../assets/Categories/general-knowledge.jpg'),
  10: require('../assets/Categories/books.jpg'),
  11: require('../assets/Categories/film.jpg'),
  12: require('../assets/Categories/music.jpg'),
  13: require('../assets/Categories/musical.jpg'),
  14: require('../assets/Categories/television.jpg'),
  15: require('../assets/Categories/video-game.jpg'),
  16: require('../assets/Categories/board-game.jpg'),
  17: require('../assets/Categories/science-nature.jpg'),
  18: require('../assets/Categories/science-computers.jpg'),
  19: require('../assets/Categories/science-math.jpg'),
  20: require('../assets/Categories/mythology.jpg'),
  21: require('../assets/Categories/sports.jpg'),
  22: require('../assets/Categories/geography.jpg'),
  23: require('../assets/Categories/history.jpg'),
  24: require('../assets/Categories/politics.jpg'),
  25: require('../assets/Categories/art.jpg'),
  26: require('../assets/Categories/celebrities.jpg'),
  27: require('../assets/Categories/animals.jpg'),
  28: require('../assets/Categories/vehicles.jpg'),
  29: require('../assets/Categories/comics.jpg'),
  30: require('../assets/Categories/science-gadgets.jpg'),
  31: require('../assets/Categories/anime.jpg'),
  32: require('../assets/Categories/cartoon.jpg'),
};

// Util: Get readable name from ID
export const idToName = (id) => idToNameMap[id] || `Category ${id}`;

// Util: Get abbreviation from name
export const getAbbreviationByName = (name) => {
  const normalized = name.toLowerCase().replace(/[^a-z]/g, '');
  
  for (const [id, value] of Object.entries(idToNameMap)) {
    const valueNorm = value.toLowerCase().replace(/[^a-z]/g, '');
    if (normalized.includes(valueNorm) || valueNorm.includes(normalized)) {
      return categoryAbbrevMap[id];
    }
  }

  return 'gen';
};

export const getCategoriesWithImages = (categories) =>
  categories.map((item) => ({
    ...item,
    image:
      categoryImageMap[item.originalId] ||
      require('../assets/Categories/default.jpg'),
  }));

export const getFallbackCategories = () =>
  Object.entries(categoryImageMap).map(([id, image]) => ({
    id,
    originalId: parseInt(id, 10),
    name: idToName(id),
    image,
  }));

export const loadCachedCategories = async () => {
  const cached = await AsyncStorage.getItem(CATEGORY_CACHE_KEY);
  return cached ? JSON.parse(cached) : null;
};

export const saveCategoriesToCache = async (categories) => {
  const now = new Date().getTime();
  await AsyncStorage.setItem(CATEGORY_CACHE_KEY, JSON.stringify(categories));
  await AsyncStorage.setItem(CATEGORY_TIMESTAMP_KEY, now.toString());
};

export const shouldUseCache = async () => {
  const lastFetchedStr = await AsyncStorage.getItem(CATEGORY_TIMESTAMP_KEY);
  if (!lastFetchedStr) return false;

  const lastFetched = parseInt(lastFetchedStr, 10);
  const now = new Date().getTime();
  const hoursSinceLastFetch = (now - lastFetched) / (1000 * 60 * 60);
  return hoursSinceLastFetch < REFRESH_INTERVAL_HOURS;
};
 