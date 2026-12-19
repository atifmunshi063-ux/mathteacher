/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bell, CheckCircle2, Circle, Trash2, Plus, Calendar, Clock } from 'lucide-react';
import { useReminders } from '../../reminders/useReminders';
import { addReminder, toggleReminderCompletion, deleteReminder } from '../../reminders/service';

export const QuickRemindersCard: React.FC = () => {
  const { activeReminders, completedReminders } = useReminders();
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const finalDate = dueDate || new Date().toISOString().split('T')[0];
    addReminder({ title: title.trim(), dueDate: finalDate, description: '' });
    setTitle('');
    setDueDate('');
    setIsAdding(false);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Quick Reminders
              {activeReminders.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  {activeReminders.length} pending
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">Deadlines, grading & tasks</p>
          </div>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add</span>
        </button>
      </div>

      {/* Add form */}
      {isAdding && (
        <form onSubmit={handleAdd} className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 space-y-2">
          <input
            type="text"
            placeholder="Task description..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="text-xs font-medium px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex-1 flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 shadow-xs transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {/* List */}
      <div className="p-3.5 space-y-2 max-h-72 overflow-y-auto scrollbar-thin">
        {activeReminders.length === 0 && !isAdding && (
          <div className="text-center py-5 text-xs text-slate-400">
            No active reminders. You are all caught up!
          </div>
        )}

        {activeReminders.map((reminder) => (
          <div
            key={reminder.id}
            className="flex items-start justify-between p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 border border-slate-100 dark:border-slate-800/80 transition-all group"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <button
                onClick={() => toggleReminderCompletion(reminder.id)}
                className="mt-0.5 text-slate-400 hover:text-emerald-500 transition-colors shrink-0 cursor-pointer"
                title="Mark complete"
              >
                <Circle className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug break-words">
                  {reminder.title}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                  <Calendar className="w-3 h-3" />
                  {reminder.dueDate ? new Date(reminder.dueDate).toLocaleDateString() : 'No date'}
                </span>
              </div>
            </div>

            <button
              onClick={() => deleteReminder(reminder.id)}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition-opacity rounded cursor-pointer"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {completedReminders.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Completed ({completedReminders.length})
            </p>
            <div className="space-y-1.5 opacity-60">
              {completedReminders.slice(0, 3).map((reminder) => (
                <div
                  key={reminder.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/30 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      onClick={() => toggleReminderCompletion(reminder.id)}
                      className="text-emerald-500 hover:text-slate-400 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="line-through text-slate-500 truncate text-[11px]">
                      {reminder.title}
                    </span>
                  </div>
                  <button
                    onClick={() => deleteReminder(reminder.id)}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
