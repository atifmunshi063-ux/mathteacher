import React from 'react';
import { Clock, Users, BookOpen, FileText, CheckCircle2, Bell, ChevronRight } from 'lucide-react';
import { useRecentlyViewed, ViewedItemType, ViewedItem } from '../../hooks/useRecentlyViewed';
import { motion, AnimatePresence } from 'framer-motion';

interface RecentlyViewedWidgetProps {
  onNavigate: (route: string) => void;
}

const TYPE_ICONS: Record<ViewedItemType, React.ElementType> = {
  student: Users,
  class: BookOpen,
  homework: FileText,
  exam: CheckCircle2,
  notice: Bell,
};

const TYPE_COLORS: Record<ViewedItemType, string> = {
  student: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400',
  class: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
  homework: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
  exam: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400',
  notice: 'text-purple-500 bg-purple-50 dark:bg-purple-500/10 dark:text-purple-400',
};

// Helper function to format timestamp relative to now
const formatRelativeTime = (timestamp: number) => {
  const diffInMinutes = Math.floor((Date.now() - timestamp) / 60000);
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

export function RecentlyViewedWidget({ onNavigate }: RecentlyViewedWidgetProps) {
  const { viewedItems, addViewedItem } = useRecentlyViewed();

  // Show only top 5 items in the widget
  const displayItems = viewedItems.slice(0, 5);

  const handleNavigate = (item: ViewedItem) => {
    // Refresh timestamp
    addViewedItem({ id: item.id, type: item.type, title: item.title, subtitle: item.subtitle, url: item.url });
    
    if (item.url) {
      onNavigate(item.url);
      return;
    }
    
    // Default fallback routing logic
    switch (item.type) {
      case 'student':
        onNavigate('students');
        break;
      case 'class':
        onNavigate('classes');
        break;
      case 'homework':
      case 'exam':
        onNavigate('assignments-marks');
        break;
      case 'notice':
        onNavigate('notices');
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          Recently Viewed
        </h3>
      </div>

      {displayItems.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/50">
          <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Nothing viewed yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-[200px]">
            Your recently visited profiles, homeworks, and exams will appear here.
          </p>
          
          {/* Demo Button to add dummy data for demonstration */}
          <button 
            onClick={() => {
              addViewedItem({ id: 'demo-student-1', type: 'student', title: 'Rahul Sharma', subtitle: 'Class 10 - Section A' });
              addViewedItem({ id: 'demo-exam-1', type: 'exam', title: 'Mid-Term Math Exam', subtitle: 'Conducted on 15 Oct' });
            }}
            className="mt-4 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-3 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
          >
            Add Demo History
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {displayItems.map((item) => {
              const Icon = TYPE_ICONS[item.type];
              const colorClass = TYPE_COLORS[item.type];

              return (
                <motion.div 
                  key={`${item.type}-${item.id}`}
                  initial={{ opacity: 0, height: 0, scale: 0.95 }}
                  animate={{ opacity: 1, height: 'auto', scale: 1 }}
                  exit={{ opacity: 0, height: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="group relative flex items-center gap-3 p-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-900/40 dark:hover:bg-slate-800/80 transition-all cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700 overflow-hidden"
                  onClick={() => handleNavigate(item)}
                >
                  <div className={`p-2 rounded-lg ${colorClass} shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  
                  <div className="flex-1 min-w-0 pr-4">
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                      </p>
                      <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                      <p className="text-[10px] text-slate-400 font-mono">
                        {formatRelativeTime(item.viewedAt)}
                      </p>
                    </div>
                  </div>
                  
                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 group-hover:text-blue-500 transition-transform group-hover:translate-x-0.5 mr-1" />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
