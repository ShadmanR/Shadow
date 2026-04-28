import React, { createContext, useContext, useState, useEffect } from 'react';

// New biophilic, low-saturation dark mode themes with Aurora effects
export const themes = {
  quietRoom: {
    name: 'The Quiet Room',
    description: 'Grounded & restful',
    icon: '🌿',
    colors: {
      bg: '#0A0A0C',
      surface: 'rgba(255, 255, 255, 0.05)',
      surfaceHighlight: 'rgba(255, 255, 255, 0.08)',
      accent: '#8CA595',
      accentGlow: '#9DB5A6',
      accentMuted: 'rgba(140, 165, 149, 0.25)',
      secondary: '#D1E0D7',
      text: '#E2E6E3',
      textSecondary: '#A8B0AC',
      textMuted: '#6B7570',
      shadow: 'rgba(140, 165, 149, 0.2)',
    }
  },
  heavyBlanket: {
    name: 'The Heavy Blanket',
    description: 'Deeply comforting',
    icon: '🧸',
    colors: {
      bg: '#0A0A0C',
      surface: 'rgba(255, 255, 255, 0.05)',
      surfaceHighlight: 'rgba(255, 255, 255, 0.08)',
      accent: '#C08479',
      accentGlow: '#D19589',
      accentMuted: 'rgba(192, 132, 121, 0.25)',
      secondary: '#E2BDB5',
      text: '#EAE0D5',
      textSecondary: '#B5A99D',
      textMuted: '#7A6E64',
      shadow: 'rgba(192, 132, 121, 0.2)',
    }
  },
  warmLamp: {
    name: 'The Warm Lamp',
    description: 'Cheerful golden hour',
    icon: '🌅',
    colors: {
      bg: '#0A0A0C',
      surface: 'rgba(255, 255, 255, 0.05)',
      surfaceHighlight: 'rgba(255, 255, 255, 0.08)',
      accent: '#E8A598',
      accentGlow: '#F6D365',
      accentMuted: 'rgba(232, 165, 152, 0.25)',
      secondary: '#F6D365',
      text: '#F3E8EE',
      textSecondary: '#BFB1B9',
      textMuted: '#8A7D85',
      shadow: 'rgba(246, 211, 101, 0.2)',
    }
  }
};

// Map modes/pages to themes
export const modeThemeMap = {
  'home': 'quietRoom',
  'chat': 'quietRoom',
  'sad-flow': 'heavyBlanket',
  'sad_talk': 'heavyBlanket',
  'sad_hold': 'heavyBlanket',
  'share': 'warmLamp',
  'remind-great': 'warmLamp',
  'roast': 'warmLamp',
  'story': 'quietRoom',
  'great': 'warmLamp',
};

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState('quietRoom');
  const [manualOverride, setManualOverride] = useState(false);
  
  // Load saved theme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('shadow-theme');
    const savedOverride = localStorage.getItem('shadow-theme-override');
    if (savedTheme && themes[savedTheme]) {
      setCurrentTheme(savedTheme);
    }
    if (savedOverride === 'true') {
      setManualOverride(true);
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
    root.style.setProperty('--theme-secondary', theme.colors.secondary);
    root.style.setProperty('--theme-text', theme.colors.text);
    root.style.setProperty('--theme-text-secondary', theme.colors.textSecondary);
    root.style.setProperty('--theme-text-muted', theme.colors.textMuted);
    root.style.setProperty('--theme-shadow', theme.colors.shadow);
    
    // Save to localStorage
    localStorage.setItem('shadow-theme', currentTheme);
  }, [currentTheme]);

  // Set theme manually (user choice)
  const setTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
      setManualOverride(true);
      localStorage.setItem('shadow-theme-override', 'true');
    }
  };

  // Set theme automatically based on mode (only if no manual override)
  const setThemeByMode = (mode) => {
    if (!manualOverride) {
      const mappedTheme = modeThemeMap[mode] || 'quietRoom';
      if (mappedTheme !== currentTheme) {
        setCurrentTheme(mappedTheme);
      }
    }
  };

  // Reset to auto mode
  const enableAutoTheme = () => {
    setManualOverride(false);
    localStorage.setItem('shadow-theme-override', 'false');
  };

  return (
    <ThemeContext.Provider value={{ 
      currentTheme, 
      setTheme, 
      setThemeByMode,
      enableAutoTheme,
      manualOverride,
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
