// React hook for loading quiz categories with robust fallback and caching.
// Prioritizes live fetch from OpenTDB, but supports offline use with cached or fallback data.
import { useEffect, useState } from 'react';
import {
  getFallbackCategories,
  getCategoriesWithImages,
  loadCachedCategories,
  saveCategoriesToCache,
  shouldUseCache,
} from '../utils/categoryUtils';
import { isInternetAvailable } from '../utils/networkUtils';

export const useCategories = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const online = await isInternetAvailable();
        if (!online) {
          // Offline: Use cache if available, otherwise fallback
          console.warn('Offline: loading from cache or fallback.');
          const cached = await loadCachedCategories();
          if (cached) {
            setCategories(getCategoriesWithImages(cached));
          } else {
            setCategories(getFallbackCategories());
          }
          return;
        }

        // Online: Prefer cached version if cache is still fresh
        if (await shouldUseCache()) {
          const cached = await loadCachedCategories();
          if (cached) {
            setCategories(getCategoriesWithImages(cached));
            return;
          }
        }

        // If no cache or expired, fetch from OpenTDB API
        const res = await fetch('https://opentdb.com/api_category.php');
        const data = await res.json();

        // Clean and map API data into consistent format
        const mapped = data.trivia_categories.map((cat) => ({
          id: String(cat.id),
          originalId: cat.id,
          name: cat.name.includes(':') ? cat.name.split(': ')[1] : cat.name,
        }));

        await saveCategoriesToCache(mapped); // Store for offline use
        // Add images and set final state
        setCategories(getCategoriesWithImages(mapped)); 
      } catch (err) {
        // Any failure: fallback to cache or hardcoded defaults
        console.warn('Category fetch failed:', err);
        const cached = await loadCachedCategories();
        if (cached) {
          setCategories(getCategoriesWithImages(cached));
        } else {
          setCategories(getFallbackCategories());
        }
      }
    };

    load();
  }, []);

  return categories;
};
