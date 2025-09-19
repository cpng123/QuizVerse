import quizImageMap from '../utils/quizImageMap';
import { getAbbreviationByName } from '../utils/categoryUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Importing all difficulty levels for each quiz category
// These are pre-fetched and stored locally for offline access and performance
import genEasy from '../assets/data/gen-easy.json';
import genMedium from '../assets/data/gen-medium.json';
import genHard from '../assets/data/gen-hard.json';

import booksEasy from '../assets/data/books-easy.json';
import booksMedium from '../assets/data/books-medium.json';
import booksHard from '../assets/data/books-hard.json';

import filmEasy from '../assets/data/film-easy.json';
import filmMedium from '../assets/data/film-medium.json';
import filmHard from '../assets/data/film-hard.json';

import musicEasy from '../assets/data/music-easy.json';
import musicMedium from '../assets/data/music-medium.json';
import musicHard from '../assets/data/music-hard.json';

import theatEasy from '../assets/data/theat-easy.json';
import theatMedium from '../assets/data/theat-medium.json';
import theatHard from '../assets/data/theat-hard.json';

import tvEasy from '../assets/data/tv-easy.json';
import tvMedium from '../assets/data/tv-medium.json';
import tvHard from '../assets/data/tv-hard.json';

import gamesEasy from '../assets/data/games-easy.json';
import gamesMedium from '../assets/data/games-medium.json';
import gamesHard from '../assets/data/games-hard.json';

import boardEasy from '../assets/data/board-easy.json';
import boardMedium from '../assets/data/board-medium.json';
import boardHard from '../assets/data/board-hard.json';

import sciEasy from '../assets/data/sci-easy.json';
import sciMedium from '../assets/data/sci-medium.json';
import sciHard from '../assets/data/sci-hard.json';

import compEasy from '../assets/data/comp-easy.json';
import compMedium from '../assets/data/comp-medium.json';
import compHard from '../assets/data/comp-hard.json';

import mathEasy from '../assets/data/math-easy.json';
import mathMedium from '../assets/data/math-medium.json';
import mathHard from '../assets/data/math-hard.json';

import mythEasy from '../assets/data/myth-easy.json';
import mythMedium from '../assets/data/myth-medium.json';
import mythHard from '../assets/data/myth-hard.json';

import sportEasy from '../assets/data/sport-easy.json';
import sportMedium from '../assets/data/sport-medium.json';
import sportHard from '../assets/data/sport-hard.json';

import geoEasy from '../assets/data/geo-easy.json';
import geoMedium from '../assets/data/geo-medium.json';
import geoHard from '../assets/data/geo-hard.json';

import histEasy from '../assets/data/hist-easy.json';
import histMedium from '../assets/data/hist-medium.json';
import histHard from '../assets/data/hist-hard.json';

import polEasy from '../assets/data/pol-easy.json';
import polMedium from '../assets/data/pol-medium.json';
import polHard from '../assets/data/pol-hard.json';

import artEasy from '../assets/data/art-easy.json';
import artMedium from '../assets/data/art-medium.json';
import artHard from '../assets/data/art-hard.json';

import fameEasy from '../assets/data/fame-easy.json';
import fameMedium from '../assets/data/fame-medium.json';
import fameHard from '../assets/data/fame-hard.json';

import animalEasy from '../assets/data/animal-easy.json';
import animalMedium from '../assets/data/animal-medium.json';
import animalHard from '../assets/data/animal-hard.json';

import carsEasy from '../assets/data/cars-easy.json';
import carsMedium from '../assets/data/cars-medium.json';
import carsHard from '../assets/data/cars-hard.json';

import comicEasy from '../assets/data/comic-easy.json';
import comicMedium from '../assets/data/comic-medium.json';
import comicHard from '../assets/data/comic-hard.json';

import gadgetEasy from '../assets/data/gadget-easy.json';
import gadgetMedium from '../assets/data/gadget-medium.json';

import animeEasy from '../assets/data/anime-easy.json';
import animeMedium from '../assets/data/anime-medium.json';
import animeHard from '../assets/data/anime-hard.json';

import cartoonEasy from '../assets/data/cartoon-easy.json';
import cartoonMedium from '../assets/data/cartoon-medium.json';
import cartoonHard from '../assets/data/cartoon-hard.json';

// Helper to determine index for image key mapping (e.g., easy = 1)
const difficultyToIndex = {
  easy: 1,
  medium: 2,
  hard: 3,
};

// Normalizes certain category names for consistency
const canonicalNameMap = {
  GeneralKnowledge: 'General Knowledge',
  VideoGames: 'Video Games',
};

// All local quiz data categorized by name and difficulty
export const allLocalData = {
  'General Knowledge': { easy: genEasy, medium: genMedium, hard: genHard },
  Books: { easy: booksEasy, medium: booksMedium, hard: booksHard },
  Film: { easy: filmEasy, medium: filmMedium, hard: filmHard },
  Music: { easy: musicEasy, medium: musicMedium, hard: musicHard },
  'Musicals & Theatres': {
    easy: theatEasy,
    medium: theatMedium,
    hard: theatHard,
  },
  Television: { easy: tvEasy, medium: tvMedium, hard: tvHard },
  'Video Games': { easy: gamesEasy, medium: gamesMedium, hard: gamesHard },
  'Board Games': { easy: boardEasy, medium: boardMedium, hard: boardHard },
  'Science & Nature': { easy: sciEasy, medium: sciMedium, hard: sciHard },
  Computers: { easy: compEasy, medium: compMedium, hard: compHard },
  Mathematics: { easy: mathEasy, medium: mathMedium, hard: mathHard },
  Mythology: { easy: mythEasy, medium: mythMedium, hard: mythHard },
  Sports: { easy: sportEasy, medium: sportMedium, hard: sportHard },
  Geography: { easy: geoEasy, medium: geoMedium, hard: geoHard },
  History: { easy: histEasy, medium: histMedium, hard: histHard },
  Politics: { easy: polEasy, medium: polMedium, hard: polHard },
  Art: { easy: artEasy, medium: artMedium, hard: artHard },
  Celebrities: { easy: fameEasy, medium: fameMedium, hard: fameHard },
  Animals: { easy: animalEasy, medium: animalMedium, hard: animalHard },
  Vehicles: { easy: carsEasy, medium: carsMedium, hard: carsHard },
  Comics: { easy: comicEasy, medium: comicMedium, hard: comicHard },
  Gadgets: { easy: gadgetEasy, medium: gadgetMedium },
  'Japanese Anime & Manga': {
    easy: animeEasy,
    medium: animeMedium,
    hard: animeHard,
  },
  'Cartoon & Animations': {
    easy: cartoonEasy,
    medium: cartoonMedium,
    hard: cartoonHard,
  },
};

// Shortened display names for UI cards and quiz titles
const displayNameMap = {
  'General Knowledge': 'General',
  'Musicals & Theatres': 'Theatres',
  'Video Games': 'Games',
  'Board Games': 'Board',
  'Science & Nature': 'Science',
  'Japanese Anime & Manga': 'Anime',
  'Cartoon & Animations': 'Cartoons',
};

// Returns quiz sets by category name, grouped into sets of 10 questions.
// Falls back to local JSON files for offline use.
export async function fetchQuizSetsByCategory(categoryId, rawCategoryName) {
  const result = [];

  // Standardize the name for matching local data
  const categoryName = canonicalNameMap[rawCategoryName] || rawCategoryName;
  const abbrev = getAbbreviationByName(categoryName);
  const difficulties = ['easy', 'medium', 'hard'];

  if (!allLocalData[categoryName]) {
    console.warn(`⚠️ No local data available for "${categoryName}"`);
    return { data: [], source: 'local' };
  }

  const displayName = displayNameMap[categoryName] || categoryName;

  for (const difficulty of difficulties) {
    const questions = allLocalData[categoryName]?.[difficulty]?.results || [];
    const diffIndex = difficultyToIndex[difficulty];

    // Create full sets of 10 questions each
    const numSets = Math.floor(questions.length / 10);
    for (let i = 0; i < numSets; i++) {
      result.push({
        id: `${categoryName}-${difficulty}-${i + 1}`,
        name: `${displayName} - ${difficulty} - ${i + 1}`,
        difficulty,
        questions: questions.slice(i * 10, (i + 1) * 10),
        progress: 0,
        image: quizImageMap[`${abbrev}-${diffIndex}`],
      });
    }

    // Add leftover set if at least 5 questions remain
    const leftover = questions.length % 10;
    if (leftover >= 5) {
      result.push({
        id: `${categoryName} - ${difficulty} - 1`,
        name: `${displayName} - ${difficulty} - 1`,
        difficulty,
        questions: questions.slice(-leftover),
        progress: 0,
        image: quizImageMap[`${abbrev}-${diffIndex}`],
      });
    }
  }

  return { data: result, source: 'local' };
}

/**
 * Generates a daily challenge of 10 questions pulled from random categories
 * - 5 categories selected: 2 easy, 2 medium, 1 hard
 * - If insufficient questions in a category, uses fallback
 * - Caches the result in AsyncStorage with date to avoid regenerating daily
 */
export async function generateDailyChallenge() {
  const STORAGE_KEY = 'dailyChallenge';
  const STORAGE_DATE_KEY = 'dailyChallengeDate';
  const today = new Date().toISOString().split('T')[0];

  // Return cached daily challenge if already generated today
  const storedDate = await AsyncStorage.getItem(STORAGE_DATE_KEY);
  const cached = await AsyncStorage.getItem(STORAGE_KEY);
  if (storedDate === today && cached) {
    return JSON.parse(cached);
  }

  // Randomly pick 5 categories
  const categoryNames = Object.keys(allLocalData);
  const shuffled = categoryNames.sort(() => Math.random() - 0.5);
  const selectedCategories = shuffled.slice(0, 5);
  const questionPool = [];
  for (let i = 0; i < selectedCategories.length; i++) {
    const category = selectedCategories[i];
    const difficulty = i < 2 ? 'easy' : i < 4 ? 'medium' : 'hard';
    const allQuestions = allLocalData[category]?.[difficulty]?.results || [];

    // If not enough questions, fallback to another category with 2+ questions
    if (allQuestions.length < 2) {
      const fallback = categoryNames.find((name) => {
        const alt = allLocalData[name]?.[difficulty]?.results || [];
        return alt.length >= 2 && !selectedCategories.includes(name);
      });
      if (fallback) {
        const fallbackQuestions = allLocalData[fallback][difficulty].results;
        questionPool.push(...fallbackQuestions.sort(() => 0.5 - Math.random()).slice(0, 2));
      }
      continue;
    }
    // Pick 2 random questions from the selected category and difficulty
    const picked = allQuestions.sort(() => 0.5 - Math.random()).slice(0, 2);
    questionPool.push(...picked);
  }

  // If still under 10, fill with random extra questions
  if (questionPool.length < 10) {
    const extras = categoryNames.flatMap((name) =>
      Object.values(allLocalData[name] || {}).flatMap((q) => q?.results || [])
    );
    const extraNeeded = 10 - questionPool.length;
    questionPool.push(...extras.sort(() => 0.5 - Math.random()).slice(0, extraNeeded));
  }

  // Final daily set structure
  const finalSet = {
    id: `daily-${today}`,
    name: 'Daily Challenge',
    date: today,
    questions: questionPool,
  };

  // Save for reuse
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(finalSet));
  await AsyncStorage.setItem(STORAGE_DATE_KEY, today);
  return finalSet;
}