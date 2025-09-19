import NetInfo from '@react-native-community/netinfo';

export const isInternetAvailable = async () => {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected && state.isInternetReachable;
  } catch (error) {
    console.warn('Network check failed:', error);
    return false;
  }
};
