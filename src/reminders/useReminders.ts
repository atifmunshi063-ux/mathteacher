import { useState, useEffect, useCallback } from 'react';
import { Reminder } from './types';
import { getAllReminders, subscribeToReminders } from './service';

export function useReminders() {
  const [reminders, setReminders] = useState<Reminder[]>(getAllReminders());

  useEffect(() => {
    return subscribeToReminders(() => setReminders(getAllReminders()));
  }, []);

  const activeReminders = reminders.filter(r => !r.isCompleted);
  const completedReminders = reminders.filter(r => r.isCompleted);

  const refresh = useCallback(() => {
    setReminders(getAllReminders());
  }, []);

  return {
    reminders,
    activeReminders,
    completedReminders,
    refresh
  };
}
