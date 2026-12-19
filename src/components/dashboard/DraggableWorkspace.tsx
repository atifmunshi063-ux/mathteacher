import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Settings2, Eye, EyeOff, GripVertical } from 'lucide-react';
import { useWidgetVisibility } from '../../hooks/useWidgetVisibility';
import { motion, AnimatePresence } from 'framer-motion';

interface SortableItemProps {
  id: string;
  children: React.ReactNode;
}

function SortableItem({ id, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    position: 'relative' as const,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="group relative bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
      <div 
        {...attributes} 
        {...listeners}
        className="absolute top-3 right-3 p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10"
      >
        <GripVertical className="w-4 h-4" />
      </div>
      <div className="p-4 sm:p-5">
        {children}
      </div>
    </div>
  );
}

interface WidgetDef {
  id: string;
  title?: string;
  content: React.ReactNode;
}

interface DraggableWorkspaceProps {
  leftWidgets: WidgetDef[];
  rightWidgets: WidgetDef[];
  onLeftOrderChange?: (newOrder: string[]) => void;
  onRightOrderChange?: (newOrder: string[]) => void;
}

export function DraggableWorkspace({ 
  leftWidgets, 
  rightWidgets, 
  onLeftOrderChange, 
  onRightOrderChange 
}: DraggableWorkspaceProps) {
  const [leftItems, setLeftItems] = useState(leftWidgets);
  const [rightItems, setRightItems] = useState(rightWidgets);
  const [isEditMode, setIsEditMode] = useState(false);

  const allWidgetIds = [...leftWidgets, ...rightWidgets].map(w => w.id);
  const { visibleWidgets, toggleWidget } = useWidgetVisibility(allWidgetIds);

  // Sync props to state on mount or change
  useEffect(() => {
    setLeftItems((prev) => {
      if (prev.length === 0) return leftWidgets;
      const existingIds = new Set(prev.map((p) => p.id));
      const newWidgets = leftWidgets.filter((w) => !existingIds.has(w.id));
      return newWidgets.length > 0 ? [...prev, ...newWidgets] : prev;
    });
    setRightItems((prev) => {
      if (prev.length === 0) return rightWidgets;
      const existingIds = new Set(prev.map((p) => p.id));
      const newWidgets = rightWidgets.filter((w) => !existingIds.has(w.id));
      return newWidgets.length > 0 ? [...prev, ...newWidgets] : prev;
    });
  }, [leftWidgets, rightWidgets]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEndLeft = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setLeftItems((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        const newArray = arrayMove(items, oldIndex, newIndex);
        if (onLeftOrderChange) onLeftOrderChange(newArray.map(i => i.id));
        return newArray;
      });
    }
  };

  const handleDragEndRight = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setRightItems((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        const newArray = arrayMove(items, oldIndex, newIndex);
        if (onRightOrderChange) onRightOrderChange(newArray.map(i => i.id));
        return newArray;
      });
    }
  };

  const activeLeftItems = leftItems.filter(w => visibleWidgets.includes(w.id));
  const activeRightItems = rightItems.filter(w => visibleWidgets.includes(w.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Your Workspace</h3>
        <button
          onClick={() => setIsEditMode(!isEditMode)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            isEditMode 
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300' 
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Settings2 className="w-4 h-4" />
          Customize
        </button>
      </div>

      <AnimatePresence>
        {isEditMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 sm:p-6 border border-slate-200 dark:border-slate-800 mb-6">
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Toggle Widgets Visibility</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[...leftWidgets, ...rightWidgets].map(widget => {
                  const isVisible = visibleWidgets.includes(widget.id);
                  return (
                    <button
                      key={widget.id}
                      onClick={() => toggleWidget(widget.id)}
                      className={`flex items-center justify-between p-3 rounded-lg border text-left transition-colors ${
                        isVisible 
                          ? 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-500/30 text-slate-700 dark:text-slate-200 shadow-sm' 
                          : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 opacity-60'
                      }`}
                    >
                      <span className="text-sm font-medium capitalize truncate mr-2">
                        {widget.id.replace(/_/g, ' ')}
                      </span>
                      {isVisible ? <Eye className="w-4 h-4 text-indigo-500 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column */}
      <div className="lg:col-span-7 xl:col-span-8">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEndLeft}
        >
          <SortableContext 
            items={activeLeftItems.map(i => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-6">
              {activeLeftItems.map((widget) => (
                <SortableItem key={widget.id} id={widget.id}>
                  {widget.content}
                </SortableItem>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Right Column */}
      <div className="lg:col-span-5 xl:col-span-4">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEndRight}
        >
          <SortableContext 
            items={activeRightItems.map(i => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-6">
              {activeRightItems.map((widget) => (
                <SortableItem key={widget.id} id={widget.id}>
                  {widget.content}
                </SortableItem>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
    </div>
  );
}
