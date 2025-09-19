export const isInternetAvailable = async () => {
  const state = await NetInfo.fetch();
  return state.isConnected;
};
