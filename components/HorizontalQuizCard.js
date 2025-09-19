import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function HorizontalQuizCard({ item, onPress, isCompleted = false, color = '#28C76F' }) {
  const progressPercent = isCompleted
    ? Math.round(item.score || 0)
    : Math.round((item.progress || 0) * 100);

  return (
    <View style={styles.card}>
      {/* Left: Image */}
      <Image source={item.image} style={styles.image} />

      {/* Right: Info and Action */}
      <View style={styles.rightSection}>
        {/* Top Row: Title, Meta + Icon */}
        <View style={styles.topRow}>
          <View style={styles.textInfo}>
            <Text style={styles.title}>{item.quiz_title || item.quiz_id}</Text>
            <Text style={styles.meta}>
              {item.questions?.length || 10} Qs · {item.difficulty || 'Easy'}
            </Text>
          </View>
          <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.iconWrapper}>
            <Ionicons
              name={isCompleted ? 'refresh-circle' : 'play-circle'}
              size={34}
              color={color}
            />
          </TouchableOpacity>
        </View>

        {/* Bottom Row: Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>
              {isCompleted ? 'Accuracy' : 'Progression'}
            </Text>
            <Text style={styles.progressPercent}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressBarBackground}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${progressPercent}%`, backgroundColor: color },
              ]}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 15,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: 110,
    height: '100%',
    resizeMode: 'cover',
  },
  rightSection: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  textInfo: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 2,
    flexWrap: 'wrap',
  },
  meta: {
    fontSize: 12,
    color: '#555',
  },
  iconWrapper: {
    // paddingTop: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressText: {
    fontSize: 10,
    color: '#888',
  },
  progressPercent: {
    fontSize: 10,
    color: '#999',
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: '#eee',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 6,
    borderRadius: 4,
  },
});
