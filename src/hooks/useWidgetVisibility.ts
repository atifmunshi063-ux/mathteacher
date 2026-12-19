import { useState, useEffect } from 'react';

const VISIBILITY_STORAGE_KEY = 'mec_widget_visibility';

export function useWidgetVisibility(defaultVisible: string[]) {
  const [visibleWidgets, setVisibleWidgets] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(VISIBILITY_STORAGE_KEY);
      if (stored) {
        const parsed: string[] = JSON.parse(stored);
        // Ensure any new default widgets are merged in so they don't get hidden
        const combined = Array.from(new Set([...parsed, ...defaultVisible]));
        return combined;
      }
    } catch (e) {
      console.warn('Failed to parse widget visibility from localStorage');
    }
    return defaultVisible;
  });

  useEffect(() => {
    localStorage.setItem(VISIBILITY_STORAGE_KEY, JSON.stringify(visibleWidgets));
  }, [visibleWidgets]);

  const toggleWidget = (id: string) => {
    setVisibleWidgets(prev => 
      prev.includes(id) 
        ? prev.filter(wId => wId !== id) 
        : [...prev, id]
    );
  };

  return { visibleWidgets, toggleWidget };
}
