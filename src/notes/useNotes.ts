import { useState, useEffect, useCallback } from 'react';
import { Note } from './types';
import { getAllNotes, subscribeToNotes } from './service';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>(getAllNotes());

  useEffect(() => {
    return subscribeToNotes(() => setNotes(getAllNotes()));
  }, []);

  const refresh = useCallback(() => {
    setNotes(getAllNotes());
  }, []);

  return {
    notes,
    refresh
  };
}
