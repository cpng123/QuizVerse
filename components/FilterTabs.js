import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
} from 'react-native';

export default function FilterTabs({
  filterTypes = [],
  activeFilter,
  setActiveFilter,
  tabStyle = {},
  textStyle = {},
  underlineColor = '#28C76F',
  inactiveTextColor = '#ccc',
}) {
  const underlineScale = useRef(new Animated.Value(0)).current;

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
  }, [activeFilter, animateUnderline]);

  return (
    <View style={styles.filterRow}>
      <View style={styles.filterUnderlineBackground} />
      {filterTypes.map((type) => {
        const isActive = type === activeFilter;
        return (
          <TouchableOpacity
            key={type}
            onPress={() => {
              setActiveFilter(type);
            }}
            style={[styles.filterTab, tabStyle]}
          >
            <Text
              style={[
                styles.filterText,
                textStyle,
                { color: isActive ? underlineColor : inactiveTextColor },
              ]}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Text>
            {isActive && (
              <Animated.View
                style={[
                  styles.activeUnderline,
                  {
                    backgroundColor: underlineColor,
                    transform: [{ scaleX: underlineScale }],
                  },
                ]}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    position: 'relative',
    paddingHorizontal: 20,
  },
  filterUnderlineBackground: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 2,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    zIndex: 0,
  },
  filterTab: {
    alignItems: 'center',
    flex: 1,
    zIndex: 1,
  },
  filterText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  activeUnderline: {
    marginTop: 4,
    height: 3,
    width: '100%',
    borderRadius: 2,
    transform: [{ scaleX: 0 }],
    transformOrigin: 'center',
  },
});
