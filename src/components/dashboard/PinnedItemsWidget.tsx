import React from 'react';
import { Pin, Users, BookOpen, FileText, Bell, CheckCircle2, ChevronRight, X } from 'lucide-react';
import { usePinnedItems, PinnedItemType, PinnedItem } from '../../hooks/usePinnedItems';

interface PinnedItemsWidgetProps {
  onNavigate: (route: string) => void;
}

const TYPE_ICONS: Record<PinnedItemType, React.ElementType> = {
  student: Users,
  class: BookOpen,
  homework: FileText,
  exam: CheckCircle2,
  notice: Bell,
};

const TYPE_COLORS: Record<PinnedItemType, string> = {
  student: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 dark:text-indigo-400',
  class: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
  homework: 'text-amber-500 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
  exam: 'text-rose-500 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400',
  notice: 'text-purple-500 bg-purple-50 dark:bg-purple-500/10 dark:text-purple-400',
};

export function PinnedItemsWidget({ onNavigate }: PinnedItemsWidgetProps) {
  const { pinnedItems, unpin, togglePin } = usePinnedItems();

  const handleNavigate = (item: PinnedItem) => {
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
          <Pin className="w-4 h-4 text-rose-500" />
          Pinned Items
        </h3>
        
        {/* Helper text if items exist */}
        {pinnedItems.length > 0 && (
          <span className="text-xs font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
            {pinnedItems.length}
          </span>
        )}
      </div>

      {pinnedItems.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/50">
          <Pin className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No pinned items</p>
          <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-[200px]">
            Important classes, students, or homework will appear here for quick access.
          </p>
          
          {/* Demo Button to add dummy data for demonstration */}
          <button 
            onClick={() => {
              togglePin({ id: 'demo-class', type: 'class', title: 'Class 10 - Algebra', subtitle: 'Tomorrow 10:00 AM' });
              togglePin({ id: 'demo-hw', type: 'homework', title: 'Linear Equations WS', subtitle: 'Due in 2 days' });
            }}
            className="mt-4 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors"
          >
            Add Demo Pins
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pinnedItems.map((item) => {
            const Icon = TYPE_ICONS[item.type];
            const colorClass = TYPE_COLORS[item.type];

            return (
              <div 
                key={`${item.type}-${item.id}`}
                className="group relative flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 transition-colors cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                onClick={() => handleNavigate(item)}
              >
                {/* Unpin button (visible on hover) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    unpin(item.id, item.type);
                  }}
                  className="absolute right-2 top-2 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/20 rounded-md opacity-0 group-hover:opacity-100 transition-all z-10"
                  title="Unpin"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className={`p-2 rounded-lg ${colorClass} shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                
                <div className="flex-1 min-w-0 pr-8">
                  <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {item.title}
                  </h4>
                  {item.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                
                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 group-hover:text-indigo-500 transition-colors mr-1" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
