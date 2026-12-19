import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import Confetti from 'react-confetti';

interface CelebrationContextType {
  triggerCelebration: () => void;
  triggerReward: (message: string) => void;
}

const CelebrationContext = createContext<CelebrationContextType | undefined>(undefined);

function useWindowDimensions() {
  const [dimensions, setDimensions] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return dimensions;
}

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [rewardMessage, setRewardMessage] = useState<string | null>(null);

  const triggerCelebration = useCallback(() => {
    setIsCelebrating(true);
    setTimeout(() => {
      setIsCelebrating(false);
    }, 4000);
  }, []);

  const triggerReward = useCallback((message: string) => {
    setRewardMessage(message);
    setIsCelebrating(true);
    setTimeout(() => {
      setRewardMessage(null);
      setIsCelebrating(false);
    }, 4000);
  }, []);

  return (
    <CelebrationContext.Provider value={{ triggerCelebration, triggerReward }}>
      {children}
      {isCelebrating && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <Confetti
            width={width}
            height={height}
            recycle={false}
            numberOfPieces={400}
            gravity={0.15}
          />
          {rewardMessage && (
            <div className="absolute top-1/4 animate-bounce bg-white/90 backdrop-blur-sm px-8 py-4 rounded-full shadow-2xl border-4 border-indigo-500 flex items-center gap-3">
              <span className="text-3xl">🎉</span>
              <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                {rewardMessage}
              </span>
              <span className="text-3xl">🎉</span>
            </div>
          )}
        </div>
      )}
    </CelebrationContext.Provider>
  );
}

export function useCelebration() {
  const context = useContext(CelebrationContext);
  if (context === undefined) {
    throw new Error('useCelebration must be used within a CelebrationProvider');
  }
  return context;
}
