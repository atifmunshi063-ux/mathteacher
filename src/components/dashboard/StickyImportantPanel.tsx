import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Calendar, Megaphone, X, ChevronRight } from 'lucide-react';

interface Notice {
  id: string;
  type: 'alert' | 'exam' | 'notice';
  title: string;
  subtitle: string;
  date: string;
}

const MOCK_NOTICES: Notice[] = [
  {
    id: '1',
    type: 'exam',
    title: 'Mid-Term Math Exam',
    subtitle: 'Class 10 - All Sections',
    date: 'Tomorrow, 10:00 AM'
  },
  {
    id: '2',
    type: 'alert',
    title: 'Pending Homework Reviews',
    subtitle: '15 submissions waiting for your feedback',
    date: 'Due Today'
  }
];

export function StickyImportantPanel() {
  const [isVisible, setIsVisible] = React.useState(true);
  const [activeNotice, setActiveNotice] = React.useState(0);

  // Auto-rotate notices
  React.useEffect(() => {
    if (MOCK_NOTICES.length <= 1) return;
    
    const interval = setInterval(() => {
      setActiveNotice((prev) => (prev + 1) % MOCK_NOTICES.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  if (!isVisible || MOCK_NOTICES.length === 0) return null;

  const currentNotice = MOCK_NOTICES[activeNotice];

  return (
    <div className="sticky top-0 z-40 mb-6 -mx-4 sm:mx-0 -mt-2">
      <div className="relative overflow-hidden bg-gradient-to-r from-indigo-500 to-purple-600 sm:rounded-xl shadow-md">
        
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0,0 L100,100 M100,0 L0,100" stroke="white" strokeWidth="2" />
          </svg>
        </div>

        <div className="relative px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-4 overflow-hidden flex-1">
            
            <div className="bg-white/20 p-2 rounded-lg shrink-0">
              {currentNotice.type === 'alert' && <AlertCircle className="w-5 h-5 text-white" />}
              {currentNotice.type === 'exam' && <Calendar className="w-5 h-5 text-white" />}
              {currentNotice.type === 'notice' && <Megaphone className="w-5 h-5 text-white" />}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentNotice.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex-1 min-w-0"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                  <h4 className="text-white font-semibold text-sm sm:text-base truncate">
                    {currentNotice.title}
                  </h4>
                  <span className="hidden sm:block text-indigo-100/50">•</span>
                  <p className="text-indigo-100 text-xs sm:text-sm truncate">
                    {currentNotice.subtitle}
                  </p>
                </div>
                <div className="text-white/80 text-[10px] sm:hidden mt-0.5">
                  {currentNotice.date}
                </div>
              </motion.div>
            </AnimatePresence>

          </div>

          <div className="flex items-center gap-3 shrink-0 ml-4">
            <div className="hidden sm:flex items-center px-3 py-1 rounded-full bg-white/10 text-white text-xs font-medium backdrop-blur-sm">
              {currentNotice.date}
            </div>
            
            <button className="flex items-center gap-1 text-white/90 hover:text-white text-xs font-medium px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors">
              <span className="hidden sm:inline">View Details</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            
            <button 
              onClick={() => setIsVisible(false)}
              className="p-1 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Progress bar for rotation */}
        {MOCK_NOTICES.length > 1 && (
          <div className="absolute bottom-0 left-0 h-0.5 bg-white/20 w-full">
            <motion.div 
              key={activeNotice}
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 5, ease: 'linear' }}
              className="h-full bg-white/60"
            />
          </div>
        )}
      </div>
    </div>
  );
}
