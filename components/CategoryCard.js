import {
  TouchableOpacity,
  ImageBackground,
  Text,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
const screenWidth = Dimensions.get("window").width;
const CARD_MARGIN = 15;
const CARD_WIDTH = (screenWidth - CARD_MARGIN * 4) / 2;

export default function CategoryCard({ item, onPress, cardStyle }) {
  return (
    <TouchableOpacity
      testID="category-card"
      accessibilityRole="button"
      style={[styles.card, cardStyle]}
      onPress={onPress}
    >
      <ImageBackground
        source={item.image}
        style={styles.image}
        imageStyle={{ borderRadius: 15 }}
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.5)"]}
          style={styles.gradient}
        />
        <Text style={styles.label}>{item.name}</Text>
      </ImageBackground>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: 100,
    borderRadius: CARD_MARGIN,
    marginBottom: CARD_MARGIN,
    overflow: "hidden",
  },
  image: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 10,
  },
  gradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "40%",
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
  label: {
    color: "#fff",
    fontWeight: "bold",
    textShadowColor: "#000",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
});
