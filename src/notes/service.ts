import { Note } from './types';
import { createMemoryStore, createLocalStore } from '../lib/createStore';

const NOTES_KEY = 'mathteacher_notes_v1';
export const INITIAL_NOTES: Note[] = [];

const notesStore = createLocalStore<Note>(NOTES_KEY, INITIAL_NOTES);

export const subscribeToNotes = notesStore.subscribe;

export function getAllNotes(): Note[] {
  return notesStore.get().sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function addNote(data: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) {
  const newNote: Note = {
    ...data,
    id: `note_${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  notesStore.update(notes => [...notes, newNote]);
  return newNote;
}

export function updateNote(id: string, data: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>) {
  notesStore.update(notes => 
    notes.map(n => n.id === id ? { ...n, ...data, updatedAt: new Date().toISOString() } : n)
  );
}

export function deleteNote(id: string) {
  notesStore.update(notes => notes.filter(n => n.id !== id));
}
