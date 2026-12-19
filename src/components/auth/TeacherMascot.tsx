import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Shield, Eye, Loader2, Award, HeartHandshake, EyeOff } from 'lucide-react';
import './TeacherMascot.css';

export interface TeacherMascotProps {
  focusField: 'email' | 'password' | 'name' | 'pin' | null;
  showPassword?: boolean;
  isLoading?: boolean;
  error?: string | null;
  success?: boolean;
  role: 'student' | 'teacher' | 'parent';
  studentMode?: 'login' | 'register';
  motionDisabled?: boolean;
}

export const TeacherMascot: React.FC<TeacherMascotProps> = ({
  focusField,
  showPassword = false,
  isLoading = false,
  error = null,
  success = false,
  role,
  studentMode = 'login',
  motionDisabled = false,
}) => {
  const [avatarMode, setAvatarMode] = useState<'real' | '3d'>('real');
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMotionReduced = prefersReducedMotion || motionDisabled;

  // Reduced motion detection
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  // Subtle 3D mouse parallax tracking
  useEffect(() => {
    if (isMotionReduced) {
      setMouseOffset({ x: 0, y: 0 });
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // Normalized offset (-1 to 1) with damping
      const rawX = (e.clientX - centerX) / (window.innerWidth / 2);
      const rawY = (e.clientY - centerY) / (window.innerHeight / 2);

      const clampedX = Math.max(-1, Math.min(1, rawX));
      const clampedY = Math.max(-1, Math.min(1, rawY));

      setMouseOffset({
        x: clampedX * 5, // max 5 degrees rotateY
        y: -clampedY * 3, // max 3 degrees rotateX
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isMotionReduced]);

  // Determine target message & badge based on interactive state
  const getSpeechContent = () => {
    if (success) {
      return {
        text: 'Brilliant! Verification successful. Welcome to Mathematics Excellence Centre!',
        badge: 'Verified',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: Sparkles,
      };
    }

    if (error) {
      return {
        text: error.includes('password')
          ? "Double check your password characters or request a secure recovery link below."
          : "Every great problem requires patience! Check your details and let's try again.",
        badge: 'Assistance',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        icon: HeartHandshake,
      };
    }

    if (isLoading) {
      return {
        text: 'Verifying your academic record with the MEC central server...',
        badge: 'Authenticating',
        badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        icon: Loader2,
      };
    }

    if (focusField === 'password') {
      if (showPassword) {
        return {
          text: 'Password is unmasked — make sure no one is peeking behind you! 👀',
          badge: 'Password Visible',
          badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
          icon: Eye,
        };
      }
      return {
        text: "I'm looking away! Your password is encrypted and completely confidential. 🔒",
        badge: 'Privacy Shield Active',
        badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        icon: Shield,
      };
    }

    if (focusField === 'email') {
      return {
        text: 'Please enter your registered email address to access your mathematics workspace.',
        badge: 'Identification',
        badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
        icon: Award,
      };
    }

    if (focusField === 'name') {
      return {
        text: 'Welcome to our cohort! What is your full legal name for the batch roster?',
        badge: 'New Scholar',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: Sparkles,
      };
    }

    if (focusField === 'pin') {
      return {
        text: "Enter your registered guardian mobile digits to view your ward's analytics.",
        badge: 'Guardian Gateway',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        icon: Shield,
      };
    }

    // Role-specific idle dialogues
    if (role === 'teacher') {
      return {
        text: 'Welcome back, Faculty! Ready to evaluate assignments and mentor our scholars?',
        badge: 'Faculty Portal',
        badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        icon: Award,
      };
    }

    if (role === 'parent') {
      return {
        text: 'Namaste Guardians! Review attendance, weekly marks, and performance insights.',
        badge: 'Guardian Portal',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        icon: HeartHandshake,
      };
    }

    if (studentMode === 'register') {
      return {
        text: 'Take the first step towards mathematics mastery! Register your student account.',
        badge: 'Admissions Open',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: Sparkles,
      };
    }

    return {
      text: "Namaste! I'm your Mathematics mentor. Ready to explore conceptual excellence today?",
      badge: 'Lead Mentor',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
      icon: Sparkles,
    };
  };

  const speech = getSpeechContent();
  const SpeechIcon = speech.icon;

  // Typewriter effect that does NOT reset continuously on re-render
  const [displayedText, setDisplayedText] = useState(speech.text);
  const [isTyping, setIsTyping] = useState(false);
  const prevTextRef = useRef(speech.text);

  useEffect(() => {
    // If text hasn't changed, don't restart typing
    if (speech.text === prevTextRef.current) return;
    prevTextRef.current = speech.text;

    // If reduced motion is active, show text immediately
    if (isMotionReduced) {
      setDisplayedText(speech.text);
      setIsTyping(false);
      return;
    }

    setDisplayedText('');
    setIsTyping(true);
    let currentIndex = 0;
    const fullText = speech.text;

    const interval = setInterval(() => {
      currentIndex++;
      setDisplayedText(fullText.slice(0, currentIndex));

      if (currentIndex >= fullText.length) {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, 22);

    return () => clearInterval(interval);
  }, [speech.text, isMotionReduced]);

  const isPrivacyMode = focusField === 'password' && !showPassword;

  // Reactive class for image focus reactions
  let reactionClass = '';
  if (focusField === 'email') reactionClass = 'mascot-react-email';
  else if (focusField === 'password') reactionClass = 'mascot-react-password';
  else if (isLoading) reactionClass = 'mascot-react-loading';

  return (
    <div
      ref={containerRef}
      className={`mascot-container w-full max-w-md mx-auto select-none ${
        isMotionReduced ? 'motion-disabled' : ''
      }`}
    >
      {/* 1. Animated Speech Bubble with Typing Effect */}
      <motion.div
        initial={{ opacity: 0, y: -15, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mascot-speech-bubble w-full rounded-2xl p-4 sm:p-5 mb-5 sm:mb-6 text-left z-20 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${speech.badgeColor}`}
          >
            <SpeechIcon className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{speech.badge}</span>
          </span>

          {/* Toggle between High-Res Cutout & 3D Avatar */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[10px]">
            <button
              type="button"
              onClick={() => setAvatarMode('real')}
              className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                avatarMode === 'real'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Natural Reference Cutout"
            >
              Mentor Photo
            </button>
            <button
              type="button"
              onClick={() => setAvatarMode('3d')}
              className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                avatarMode === '3d'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="3D Stylized Mascot"
            >
              3D Mascot
            </button>
          </div>
        </div>

        {/* Typing message content */}
        <p className="text-xs sm:text-sm text-slate-100 font-medium leading-relaxed min-h-[30px] sm:min-h-[40px] flex items-center">
          <span>{displayedText}</span>
          {isTyping && <span className="typing-cursor" />}
        </p>
      </motion.div>

      {/* 2. Full-Body Teacher Character Standing Freely on Left Side */}
      {/* Layer 1: Mouse Tilt / Parallax */}
      <div
        className="mascot-tilt-layer relative w-full flex items-center justify-center"
        style={
          !isMotionReduced
            ? {
                transform: `rotateY(${mouseOffset.x}deg) rotateX(${mouseOffset.y}deg)`,
              }
            : undefined
        }
      >
        {/* Layer 2: Continuous Sinusoidal CSS Floating */}
        <div className="mascot-floating-layer relative w-full flex flex-col items-center justify-center">
          {/* Ambient Silhouetting Aura */}
          <div className="mascot-ambient-aura" />

          {/* Layer 3: Subtle Breathing Movement Container */}
          <div className="mascot-breathing-layer relative flex items-center justify-center">
            {/* Full-Body Teacher Image (Standing freely, generous height, no box border) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="relative flex items-center justify-center"
            >
              <img
                src={avatarMode === 'real' ? '/assets/teacher-real.png?v=2' : '/assets/teacher-3d.png?v=2'}
                alt="Alokesh Sir - Mathematics Excellence Centre"
                className={`mascot-character-img h-[180px] xs:h-[220px] sm:h-[320px] md:h-[400px] lg:h-[520px] xl:h-[580px] w-auto object-contain filter drop-shadow-[0_20px_35px_rgba(0,0,0,0.7)] ${reactionClass}`}
                loading="eager"
              />

              {/* Privacy Shield Reaction Overlay on Password Focus */}
              <AnimatePresence>
                {isPrivacyMode && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, y: 10 }}
                    transition={{ duration: 0.3 }}
                    className="absolute top-16 left-1/2 -translate-x-1/2 bg-slate-950/95 border border-indigo-500/60 rounded-2xl px-3.5 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-2.5 z-30 min-w-[210px]"
                  >
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/25 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                        <span>Confidential Input</span>
                        <EyeOff className="w-3 h-3 text-indigo-400" />
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        Security active • Gaze diverted
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Natural Contact Floor Shadow */}
            <div className="mascot-shadow" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherMascot;
