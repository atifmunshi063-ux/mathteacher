import React, { useState } from 'react';
import { useReminders } from '../../reminders/useReminders';
import { addReminder, toggleReminderCompletion, deleteReminder } from '../../reminders/service';
import { Bell, CheckCircle2, Circle, Trash2, Plus, Calendar } from 'lucide-react';

export const RemindersView: React.FC = () => {
  const { activeReminders, completedReminders } = useReminders();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    addReminder({ title, dueDate, description: '' });
    setTitle('');
    setDueDate('');
    setShowAdd(false);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-600" />
            Reminders
          </h1>
          <p className="text-sm text-slate-500 mt-1">Manage your tasks and upcoming deadlines</p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Reminder
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="mb-8 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="What needs to be done?"
              className="flex-1 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
            <input
              type="date"
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              required
            />
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
            Active
            <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs">{activeReminders.length}</span>
          </h2>
          <div className="space-y-3">
            {activeReminders.map(reminder => (
              <div key={reminder.id} className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:shadow-sm transition-shadow">
                <div className="flex items-center gap-4">
                  <button onClick={() => toggleReminderCompletion(reminder.id)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                    <Circle className="w-6 h-6" />
                  </button>
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white">{reminder.title}</h3>
                    <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(reminder.dueDate).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <button onClick={() => deleteReminder(reminder.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {activeReminders.length === 0 && (
              <div className="text-center py-8 text-slate-500">No active reminders. You're all caught up!</div>
            )}
          </div>
        </div>

        {completedReminders.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
              Completed
              <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-xs">{completedReminders.length}</span>
            </h2>
            <div className="space-y-3 opacity-60">
              {completedReminders.map(reminder => (
                <div key={reminder.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-4">
                    <button onClick={() => toggleReminderCompletion(reminder.id)} className="text-emerald-500 transition-colors">
                      <CheckCircle2 className="w-6 h-6" />
                    </button>
                    <div>
                      <h3 className="font-medium text-slate-500 line-through">{reminder.title}</h3>
                    </div>
                  </div>
                  <button onClick={() => deleteReminder(reminder.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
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
