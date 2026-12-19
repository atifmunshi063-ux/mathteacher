import { Reminder } from './types';
import { createMemoryStore, createLocalStore } from '../lib/createStore';

const REMINDERS_KEY = 'mathteacher_reminders_v1';
export const INITIAL_REMINDERS: Reminder[] = [];

const remindersStore = createLocalStore<Reminder>(REMINDERS_KEY, INITIAL_REMINDERS);

export const subscribeToReminders = remindersStore.subscribe;

export function getAllReminders(): Reminder[] {
  return remindersStore.get().sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
}

export function addReminder(data: Omit<Reminder, 'id' | 'createdAt' | 'isCompleted'>) {
  const newReminder: Reminder = {
    ...data,
    id: `rem_${Date.now()}`,
    isCompleted: false,
    createdAt: new Date().toISOString(),
  };
  remindersStore.update(reminders => [...reminders, newReminder]);
  return newReminder;
}

export function toggleReminderCompletion(id: string) {
  remindersStore.update(reminders => 
    reminders.map(r => r.id === id ? { ...r, isCompleted: !r.isCompleted } : r)
  );
}

export function deleteReminder(id: string) {
  remindersStore.update(reminders => reminders.filter(r => r.id !== id));
}
