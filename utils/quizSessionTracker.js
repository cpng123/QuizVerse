import AsyncStorage from '@react-native-async-storage/async-storage';

export const saveQuizSession = async (quizTitle, state) => {
  try {
    await AsyncStorage.setItem(`session_${quizTitle}`, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save session:', err);
  }
};

export const getQuizSession = async (quizTitle) => {
  try {
    const json = await AsyncStorage.getItem(`session_${quizTitle}`);
    return json ? JSON.parse(json) : null;
  } catch (err) {
    console.error('Failed to load session:', err);
    return null;
  }
};

export const clearQuizSession = async (quizTitle) => {
  try {
    await AsyncStorage.removeItem(`session_${quizTitle}`);
  } catch (err) {
    console.error('Failed to clear session:', err);
  }
};
