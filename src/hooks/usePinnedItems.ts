import { useState, useEffect } from 'react';

export type PinnedItemType = 'student' | 'class' | 'homework' | 'exam' | 'notice';

export interface PinnedItem {
  id: string;
  type: PinnedItemType;
  title: string;
  subtitle?: string;
  url?: string;
  pinnedAt: number;
}

const PINNED_ITEMS_KEY = 'mathteacher_pinned_items';

export function usePinnedItems() {
  const [pinnedItems, setPinnedItems] = useState<PinnedItem[]>([]);

  // Load from local storage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PINNED_ITEMS_KEY);
      if (stored) {
        setPinnedItems(JSON.parse(stored));
      }
    } catch (e) {
      console.warn('Failed to parse pinned items', e);
    }
  }, []);

  // Save to local storage when state changes
  useEffect(() => {
    localStorage.setItem(PINNED_ITEMS_KEY, JSON.stringify(pinnedItems));
  }, [pinnedItems]);

  const togglePin = (item: Omit<PinnedItem, 'pinnedAt'>) => {
    setPinnedItems((prev) => {
      const exists = prev.find((p) => p.id === item.id && p.type === item.type);
      if (exists) {
        // Unpin
        return prev.filter((p) => !(p.id === item.id && p.type === item.type));
      } else {
        // Pin (add to front)
        return [{ ...item, pinnedAt: Date.now() }, ...prev];
      }
    });
  };

  const isPinned = (id: string, type: PinnedItemType) => {
    return pinnedItems.some((p) => p.id === id && p.type === type);
  };

  const unpin = (id: string, type: PinnedItemType) => {
    setPinnedItems((prev) => prev.filter((p) => !(p.id === id && p.type === type)));
  };

  return {
    pinnedItems,
    togglePin,
    isPinned,
    unpin,
  };
}
