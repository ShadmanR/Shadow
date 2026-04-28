import React, { createContext, useContext, useState, useEffect } from 'react';

// Theme definitions
export const themes = {
  safeHarbor: {
    name: 'Safe Harbor',
    description: 'Calming & peaceful',
    icon: '🌙',
    colors: {
      bg: '#0D1117',
      surface: '#161B22',
      surfaceHighlight: '#21262D',
      accent: '#B39DDB',
      accentGlow: '#9575CD',
      accentMuted: '#B39DDB40',
      text: '#F0F6FC',
      textSecondary: '#8B949E',
      textMuted: '#6E7681',
      gradient: 'from-purple-400 via-violet-400 to-purple-500',
      gradientBg: 'from-purple-600/20 to-violet-600/20',
      shadow: 'rgba(179, 157, 219, 0.3)',
    }
  },
  emberGlow: {
    name: 'Ember Glow',
    description: 'Warm & grounded',
    icon: '🔥',
    colors: {
      bg: '#121212',
      surface: '#1E1E1E',
      surfaceHighlight: '#2D2D2D',
      accent: '#D4AF37',
      accentGlow: '#FFD700',
      accentMuted: '#D4AF3740',
      text: '#FAFAFA',
      textSecondary: '#A0A0A0',
      textMuted: '#6B6B6B',
      gradient: 'from-amber-400 via-yellow-500 to-orange-400',
      gradientBg: 'from-amber-600/20 to-orange-600/20',
      shadow: 'rgba(212, 175, 55, 0.3)',
    }
  },
  electricGossip: {
    name: 'Electric Gossip',
    description: 'Vibrant & energetic',
    icon: '⚡',
    colors: {
      bg: '#0F051D',
      surface: '#1C0B2D',
      surfaceHighlight: '#2A1042',
      accent: '#00F5FF',
      accentGlow: '#00D4FF',
      accentMuted: '#00F5FF40',
      text: '#F0F8FF',
      textSecondary: '#A0C4E8',
      textMuted: '#6B8FAD',
      gradient: 'from-cyan-400 via-teal-400 to-cyan-300',
      gradientBg: 'from-cyan-600/20 to-teal-600/20',
      shadow: 'rgba(0, 245, 255, 0.3)',
    }
  }
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState('safeHarbor');
  
  // Load saved theme from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('shadow-theme');
    if (savedTheme && themes[savedTheme]) {
      setCurrentTheme(savedTheme);
    }
  }, []);

  // Apply theme CSS variables
  useEffect(() => {
    const theme = themes[currentTheme];
    const root = document.documentElement;
    
    root.style.setProperty('--theme-bg', theme.colors.bg);
    root.style.setProperty('--theme-surface', theme.colors.surface);
    root.style.setProperty('--theme-surface-highlight', theme.colors.surfaceHighlight);
    root.style.setProperty('--theme-accent', theme.colors.accent);
    root.style.setProperty('--theme-accent-glow', theme.colors.accentGlow);
    root.style.setProperty('--theme-accent-muted', theme.colors.accentMuted);
    root.style.setProperty('--theme-text', theme.colors.text);
    root.style.setProperty('--theme-text-secondary', theme.colors.textSecondary);
    root.style.setProperty('--theme-text-muted', theme.colors.textMuted);
    root.style.setProperty('--theme-shadow', theme.colors.shadow);
    
    // Save to localStorage
    localStorage.setItem('shadow-theme', currentTheme);
  }, [currentTheme]);

  const setTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  };

  return (
    <ThemeContext.Provider value={{ 
      currentTheme, 
      setTheme, 
      theme: themes[currentTheme],
      themes 
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
