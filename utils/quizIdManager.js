import AsyncStorage from '@react-native-async-storage/async-storage';

export const getStoredQuizId = async (quizTitle) => {
  const key = `quiz_id:${quizTitle}`;
  return await AsyncStorage.getItem(key);
};

export const setStoredQuizId = async (quizTitle, id) => {
  const key = `quiz_id:${quizTitle}`;
  await AsyncStorage.setItem(key, id);
}