import React from 'react';
import { SafeAreaView, View, StyleSheet, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function BaseScreen({ children, style }) {
  const insets = useSafeAreaInsets();
  
  return (
    <SafeAreaView style={[styles.safeArea, { paddingTop: insets.top }, style]}>
      <StatusBar barStyle="light-content" backgroundColor="#110033" />
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f4f4f4',
  },
});
