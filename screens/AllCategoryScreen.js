import { View, StyleSheet, FlatList } from "react-native";

import { useCategories } from "../hooks/useCategories";
import CategoryCard from "../components/CategoryCard";
import BaseScreen from "../components/BaseScreen";
import ScreenHeader from "../components/ScreenHeader";

export default function AllCategoriesScreen({ navigation }) {
  // Fetch all available quiz categories
  const categories = useCategories();

  return (
    <BaseScreen>
      <View style={styles.container}>
        {/* Header with Back Button */}
        <ScreenHeader
          title="Quiz Categories"
          onBack={() => navigation.goBack()}
        />

        {/* Category Grid List */}
        <FlatList
          data={categories}
          renderItem={({ item }) => (
            <CategoryCard
              testID="category-card"
              item={item}
              columnWrapperStyle={{ justifyContent: "space-between" }}
              // Navigate to quiz list in this category
              onPress={() => {
                navigation.navigate("AllCategoriesQuiz", {
                  categoryName: item.name,
                  categoryId: item.originalId,
                  quizSets: [],
                  categoryImage: item.image,
                });
              }}
            />
          )}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{
            justifyContent: "space-between",
            paddingHorizontal: 20,
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </BaseScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F2F2F2",
    paddingTop: 10,
  },
  listContent: {
    paddingBottom: 20,
  },
});
