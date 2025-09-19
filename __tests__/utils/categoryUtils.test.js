import {
  loadCachedCategories,
  saveCategoriesToCache,
  shouldUseCache,
  getFallbackCategories,
  getCategoriesWithImages,
  idToName,
  getAbbreviationByName,
} from "../../utils/categoryUtils";
import AsyncStorage from "@react-native-async-storage/async-storage";
jest.mock("@react-native-async-storage/async-storage");

describe("categoryUtils", () => {
  const mockCategories = [
    { id: 9, originalId: 9, name: "General Knowledge" },
    { id: 10, originalId: 10, name: "Books" },
  ];

  beforeEach(() => {
    AsyncStorage.clear();
    jest.clearAllMocks();
  });

  describe("saveCategoriesToCache()", () => {
    it("should save categories and timestamp to AsyncStorage", async () => {
      await saveCategoriesToCache(mockCategories);

      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "cachedCategories",
        JSON.stringify(mockCategories)
      );

      const timestampCall = AsyncStorage.setItem.mock.calls.find(
        ([key]) => key === "categoriesLastFetched"
      );
      expect(timestampCall).toBeDefined();
      expect(Number.isNaN(parseInt(timestampCall[1]))).toBe(false);
    });
  });

  describe("loadCachedCategories()", () => {
    it("should return parsed categories from AsyncStorage", async () => {
      await AsyncStorage.setItem(
        "cachedCategories",
        JSON.stringify(mockCategories)
      );
      const result = await loadCachedCategories();
      expect(result).toEqual(mockCategories);
    });

    it("should return null if no data exists", async () => {
      const result = await loadCachedCategories();
      expect(result).toBeNull();
    });
  });

  describe("shouldUseCache()", () => {
    it("should return true if last fetch was recent", async () => {
      const now = new Date().getTime();
      await AsyncStorage.setItem("categoriesLastFetched", now.toString());

      const result = await shouldUseCache();
      expect(result).toBe(true);
    });

    it("should return false if last fetch is too old", async () => {
      const old = new Date().getTime() - 8 * 24 * 60 * 60 * 1000; // 8 days ago
      await AsyncStorage.setItem("categoriesLastFetched", old.toString());

      const result = await shouldUseCache();
      expect(result).toBe(false);
    });

    it("should return false if timestamp is missing", async () => {
      const result = await shouldUseCache();
      expect(result).toBe(false);
    });
  });

  describe("getFallbackCategories()", () => {
    it("should return fallback categories with image and name", () => {
      const fallback = getFallbackCategories();
      expect(Array.isArray(fallback)).toBe(true);
      expect(fallback[0]).toHaveProperty("id");
      expect(fallback[0]).toHaveProperty("originalId");
      expect(fallback[0]).toHaveProperty("name");
      expect(fallback[0]).toHaveProperty("image");
    });
  });

  describe("getCategoriesWithImages()", () => {
    it("should return categories with image added", () => {
      const result = getCategoriesWithImages(mockCategories);
      expect(result[0]).toHaveProperty("image");
      expect(result[1]).toHaveProperty("image");
    });
  });

  describe("idToName()", () => {
    it("should return correct name for known ID", () => {
      expect(idToName(9)).toBe("General Knowledge");
    });

    it("should return fallback string for unknown ID", () => {
      expect(idToName(99)).toBe("Category 99");
    });
  });

  describe("getAbbreviationByName()", () => {
    it("should return correct abbreviation for known category name", () => {
      expect(getAbbreviationByName("General Knowledge")).toBe("gen");
      expect(getAbbreviationByName("Science & Nature")).toBe("sci");
      expect(getAbbreviationByName("Musicals & Theatres")).toBe("music");
    });

    it('should return "gen" for unknown category name', () => {
      expect(getAbbreviationByName("RandomName")).toBe("gen");
    });
  });
});
