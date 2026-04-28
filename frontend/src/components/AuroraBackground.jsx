import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../ThemeContext';

const AuroraBackground = ({ children }) => {
  const { currentTheme } = useTheme();
  const canvasRef = useRef(null);

  // Aurora color schemes for each theme
  const auroraColors = {
    quietRoom: {
      primary: 'rgba(140, 165, 149, 0.15)',
      secondary: 'rgba(76, 107, 84, 0.12)',
      tertiary: 'rgba(209, 224, 215, 0.08)'
    },
    heavyBlanket: {
      primary: 'rgba(192, 132, 121, 0.15)',
      secondary: 'rgba(139, 90, 79, 0.12)',
      tertiary: 'rgba(226, 189, 181, 0.08)'
    },
    warmLamp: {
      primary: 'rgba(232, 165, 152, 0.15)',
      secondary: 'rgba(171, 89, 117, 0.12)',
      tertiary: 'rgba(246, 211, 101, 0.1)'
    }
  };

  const colors = auroraColors[currentTheme] || auroraColors.quietRoom;

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ backgroundColor: '#0A0A0C' }}>
      {/* Animated Aurora Gradients */}
      <motion.div
        className="absolute inset-0"
        animate={{
          background: [
            `radial-gradient(ellipse 80% 50% at 20% 40%, ${colors.primary} 0%, transparent 50%),
             radial-gradient(ellipse 60% 40% at 80% 60%, ${colors.secondary} 0%, transparent 50%),
             radial-gradient(ellipse 50% 30% at 50% 80%, ${colors.tertiary} 0%, transparent 50%)`,
            `radial-gradient(ellipse 70% 60% at 30% 50%, ${colors.primary} 0%, transparent 50%),
             radial-gradient(ellipse 50% 50% at 70% 40%, ${colors.secondary} 0%, transparent 50%),
             radial-gradient(ellipse 60% 40% at 40% 70%, ${colors.tertiary} 0%, transparent 50%)`,
            `radial-gradient(ellipse 80% 50% at 20% 40%, ${colors.primary} 0%, transparent 50%),
             radial-gradient(ellipse 60% 40% at 80% 60%, ${colors.secondary} 0%, transparent 50%),
             radial-gradient(ellipse 50% 30% at 50% 80%, ${colors.tertiary} 0%, transparent 50%)`
          ]
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />

      {/* Subtle noise texture overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
        }}
      />

      {/* Content */}
      <div className="relative z-10 h-full">
        {children}
      </div>
    </div>
  );
};

export default AuroraBackground;
