import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Shadow's emotional states
const emotions = {
  neutral: {
    eyes: 'normal',
    mouth: 'smile',
    blush: false
  },
  happy: {
    eyes: 'sparkle',
    mouth: 'big-smile',
    blush: true
  },
  sad: {
    eyes: 'concerned',
    mouth: 'worried',
    blush: false
  },
  excited: {
    eyes: 'wide',
    mouth: 'open-smile',
    blush: true
  },
  listening: {
    eyes: 'focused',
    mouth: 'slight-smile',
    blush: false
  },
  comforting: {
    eyes: 'soft',
    mouth: 'gentle',
    blush: false
  }
};

const ShadowCharacter = ({ emotion = 'neutral', isBreathing = false, size = 'large' }) => {
  const [breatheScale, setBreatheScale] = useState(1);
  
  // Breathing animation
  useEffect(() => {
    if (isBreathing) {
      const interval = setInterval(() => {
        setBreatheScale(prev => prev === 1 ? 1.08 : 1);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [isBreathing]);

  const sizeMap = {
    small: { width: 80, height: 80 },
    medium: { width: 120, height: 120 },
    large: { width: 180, height: 180 },
    xl: { width: 240, height: 240 }
  };

  const { width, height } = sizeMap[size] || sizeMap.large;
  const currentEmotion = emotions[emotion] || emotions.neutral;

  // Eye positions and styles based on emotion
  const getEyeStyle = () => {
    switch (currentEmotion.eyes) {
      case 'sparkle':
        return { scaleY: 1.1, sparkle: true };
      case 'concerned':
        return { scaleY: 0.7, tiltInward: true };
      case 'wide':
        return { scaleY: 1.2, scaleX: 1.1 };
      case 'focused':
        return { scaleY: 0.9 };
      case 'soft':
        return { scaleY: 0.8, opacity: 0.9 };
      default:
        return { scaleY: 1 };
    }
  };

  // Mouth shape based on emotion
  const getMouthPath = () => {
    switch (currentEmotion.mouth) {
      case 'big-smile':
        return 'M 35 58 Q 50 72 65 58';
      case 'worried':
        return 'M 38 62 Q 50 56 62 62';
      case 'open-smile':
        return 'M 35 55 Q 50 70 65 55 Q 50 68 35 55';
      case 'gentle':
        return 'M 40 58 Q 50 64 60 58';
      case 'slight-smile':
        return 'M 38 58 Q 50 65 62 58';
      default:
        return 'M 38 58 Q 50 66 62 58';
    }
  };

  const eyeStyle = getEyeStyle();

  return (
    <motion.div
      className="relative"
      animate={{ 
        scale: isBreathing ? breatheScale : 1,
        y: isBreathing ? 0 : [0, -5, 0]
      }}
      transition={{ 
        scale: { duration: 2, ease: 'easeInOut' },
        y: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
      }}
    >
      <svg 
        width={width} 
        height={height} 
        viewBox="0 0 100 100"
        className="drop-shadow-2xl"
      >
        {/* Glow effect */}
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <radialGradient id="bodyGradient" cx="50%" cy="30%" r="60%">
            <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.4"/>
            <stop offset="100%" stopColor="var(--theme-surface)" stopOpacity="0.9"/>
          </radialGradient>
          <radialGradient id="shadowGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.3"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
        </defs>

        {/* Background glow */}
        <circle cx="50" cy="50" r="48" fill="url(#shadowGlow)" />

        {/* Main body - squishy blob shape */}
        <motion.path
          d="M 50 8 
             C 75 8, 92 25, 92 50 
             C 92 75, 75 92, 50 92 
             C 25 92, 8 75, 8 50 
             C 8 25, 25 8, 50 8"
          fill="url(#bodyGradient)"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth="1"
          filter="url(#glow)"
          animate={{
            d: [
              "M 50 8 C 75 8, 92 25, 92 50 C 92 75, 75 92, 50 92 C 25 92, 8 75, 8 50 C 8 25, 25 8, 50 8",
              "M 50 10 C 73 10, 90 27, 90 50 C 90 73, 73 90, 50 90 C 27 90, 10 73, 10 50 C 10 27, 27 10, 50 10",
              "M 50 8 C 75 8, 92 25, 92 50 C 92 75, 75 92, 50 92 C 25 92, 8 75, 8 50 C 8 25, 25 8, 50 8"
            ]
          }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Inner highlight */}
        <ellipse cx="40" cy="35" rx="15" ry="10" fill="rgba(255,255,255,0.08)" />

        {/* Left eye */}
        <motion.g
          animate={{ 
            scaleY: eyeStyle.scaleY,
            scaleX: eyeStyle.scaleX || 1,
            rotate: currentEmotion.eyes === 'concerned' ? -8 : 0
          }}
          style={{ transformOrigin: '35px 42px' }}
        >
          <ellipse cx="35" cy="42" rx="8" ry="10" fill="var(--theme-text)" />
          <ellipse cx="35" cy="40" rx="4" ry="5" fill="#1a1a1a" />
          {eyeStyle.sparkle && (
            <circle cx="37" cy="38" r="2" fill="white" />
          )}
        </motion.g>

        {/* Right eye */}
        <motion.g
          animate={{ 
            scaleY: eyeStyle.scaleY,
            scaleX: eyeStyle.scaleX || 1,
            rotate: currentEmotion.eyes === 'concerned' ? 8 : 0
          }}
          style={{ transformOrigin: '65px 42px' }}
        >
          <ellipse cx="65" cy="42" rx="8" ry="10" fill="var(--theme-text)" />
          <ellipse cx="65" cy="40" rx="4" ry="5" fill="#1a1a1a" />
          {eyeStyle.sparkle && (
            <circle cx="67" cy="38" r="2" fill="white" />
          )}
        </motion.g>

        {/* Blush */}
        <AnimatePresence>
          {currentEmotion.blush && (
            <>
              <motion.ellipse 
                cx="22" cy="52" rx="8" ry="5" 
                fill="var(--theme-accent)"
                opacity="0.3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                exit={{ opacity: 0 }}
              />
              <motion.ellipse 
                cx="78" cy="52" rx="8" ry="5" 
                fill="var(--theme-accent)"
                opacity="0.3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.3 }}
                exit={{ opacity: 0 }}
              />
            </>
          )}
        </AnimatePresence>

        {/* Mouth */}
        <motion.path
          d={getMouthPath()}
          fill="none"
          stroke="var(--theme-text)"
          strokeWidth="2.5"
          strokeLinecap="round"
          animate={{ d: getMouthPath() }}
          transition={{ duration: 0.3 }}
        />

        {/* Tiny arms/appendages */}
        <motion.ellipse 
          cx="12" cy="55" rx="6" ry="8" 
          fill="url(#bodyGradient)"
          stroke="rgba(255,255,255,0.1)"
          animate={{ rotate: [0, 5, 0, -5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{ transformOrigin: '15px 55px' }}
        />
        <motion.ellipse 
          cx="88" cy="55" rx="6" ry="8" 
          fill="url(#bodyGradient)"
          stroke="rgba(255,255,255,0.1)"
          animate={{ rotate: [0, -5, 0, 5, 0] }}
          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          style={{ transformOrigin: '85px 55px' }}
        />
      </svg>

      {/* Character name */}
      {size === 'xl' && (
        <motion.p 
          className="text-center mt-2 font-heading font-bold text-lg"
          style={{ color: 'var(--theme-text-secondary)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          Shadow
        </motion.p>
      )}
    </motion.div>
  );
};

export default ShadowCharacter;
