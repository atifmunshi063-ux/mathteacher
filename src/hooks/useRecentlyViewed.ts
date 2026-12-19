import { useState, useEffect } from 'react';

export type ViewedItemType = 'student' | 'class' | 'homework' | 'exam' | 'notice';

export interface ViewedItem {
  id: string;
  type: ViewedItemType;
  title: string;
  subtitle?: string;
  url?: string;
  viewedAt: number;
}

const RECENTLY_VIEWED_KEY = 'mathteacher_recently_viewed';
const MAX_HISTORY = 10;

export function useRecentlyViewed() {
  const [viewedItems, setViewedItems] = useState<ViewedItem[]>([]);

  // Load from local storage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
      if (stored) {
        setViewedItems(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to parse recently viewed items', e);
    }
  }, []);

  // Save to local storage when state changes
  useEffect(() => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(viewedItems));
  }, [viewedItems]);

  const addViewedItem = (item: Omit<ViewedItem, 'viewedAt'>) => {
    setViewedItems((prev) => {
      // Remove the item if it already exists to move it to the top
      const filtered = prev.filter((p) => !(p.id === item.id && p.type === item.type));
      
      const newItems = [
        { ...item, viewedAt: Date.now() },
        ...filtered
      ].slice(0, MAX_HISTORY);

      return newItems;
    });
  };

  const clearHistory = () => {
    setViewedItems([]);
  };

  return {
    viewedItems,
    addViewedItem,
    clearHistory,
  };
}
