import React from 'react';
import { motion } from 'framer-motion';

// Glassmorphic Card Component
export const GlassCard = ({ children, className = '', onClick, ...props }) => (
  <motion.div
    className={`
      backdrop-blur-xl 
      bg-white/[0.05] 
      border border-white/[0.1] 
      rounded-3xl 
      shadow-[0_8px_32px_rgba(0,0,0,0.3)]
      ${className}
    `}
    whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.08)' }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    transition={{ duration: 0.2 }}
    {...props}
  >
    {children}
  </motion.div>
);

// Glassmorphic Button Component
export const GlassButton = ({ 
  children, 
  variant = 'default', 
  size = 'md',
  className = '', 
  disabled = false,
  ...props 
}) => {
  const variants = {
    default: 'bg-white/[0.08] hover:bg-white/[0.12] text-white',
    primary: 'bg-[var(--theme-accent)]/30 hover:bg-[var(--theme-accent)]/40 text-white border-[var(--theme-accent)]/30',
    solid: 'bg-[var(--theme-accent)] hover:brightness-110 text-white shadow-lg shadow-[var(--theme-shadow)]'
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
    xl: 'px-10 py-5 text-xl'
  };

  return (
    <motion.button
      className={`
        backdrop-blur-md
        border border-white/[0.1]
        rounded-full
        font-medium
        transition-all
        disabled:opacity-50
        disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      whileHover={!disabled ? { scale: 1.03 } : {}}
      whileTap={!disabled ? { scale: 0.97 } : {}}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
};

// Glassmorphic Input Component
export const GlassInput = ({ 
  className = '', 
  ...props 
}) => (
  <input
    className={`
      w-full
      backdrop-blur-md
      bg-white/[0.05]
      border border-white/[0.1]
      rounded-full
      px-6 py-4
      text-white
      placeholder:text-white/40
      focus:outline-none
      focus:border-[var(--theme-accent)]/50
      focus:bg-white/[0.08]
      transition-all
      ${className}
    `}
    {...props}
  />
);

// Glassmorphic Textarea Component
export const GlassTextarea = ({ 
  className = '', 
  ...props 
}) => (
  <textarea
    className={`
      w-full
      backdrop-blur-md
      bg-white/[0.05]
      border border-white/[0.1]
      rounded-2xl
      px-5 py-4
      text-white
      placeholder:text-white/40
      focus:outline-none
      focus:border-[var(--theme-accent)]/50
      focus:bg-white/[0.08]
      transition-all
      resize-none
      ${className}
    `}
    {...props}
  />
);

// Chat Bubble Components
export const ShadowBubble = ({ children, className = '' }) => (
  <motion.div
    className={`
      backdrop-blur-xl
      bg-white/[0.06]
      border border-white/[0.1]
      rounded-2xl rounded-tl-sm
      px-5 py-3
      max-w-[85%]
      shadow-lg
      ${className}
    `}
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.3 }}
  >
    <p className="text-white/90 leading-relaxed">{children}</p>
  </motion.div>
);

export const UserBubble = ({ children, className = '' }) => (
  <motion.div
    className={`
      bg-[var(--theme-accent)]/30
      border border-[var(--theme-accent)]/20
      rounded-2xl rounded-tr-sm
      px-5 py-3
      max-w-[85%]
      shadow-lg
      ${className}
    `}
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.3 }}
  >
    <p className="text-white leading-relaxed">{children}</p>
  </motion.div>
);

// Navigation Header
export const GlassHeader = ({ children, className = '' }) => (
  <div className={`
    backdrop-blur-xl
    bg-white/[0.03]
    border-b border-white/[0.08]
    px-6 py-4
    ${className}
  `}>
    {children}
  </div>
);

// Bottom Input Bar
export const GlassInputBar = ({ children, className = '' }) => (
  <div className={`
    backdrop-blur-xl
    bg-black/40
    border-t border-white/[0.08]
    px-6 py-4
    ${className}
  `}>
    {children}
  </div>
);
