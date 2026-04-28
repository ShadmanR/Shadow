import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MessageCircleHeart, CloudRain, Sun, Sparkles, History, Send, Download, Palette } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ThemeProvider, useTheme, themes } from './ThemeContext';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('SW registered:', registration.scope);
      })
      .catch((error) => {
        console.log('SW registration failed:', error);
      });
  });
}

// Theme Selector Component
const ThemeSelector = ({ isOpen, onClose }) => {
  const { currentTheme, setTheme, enableAutoTheme, manualOverride } = useTheme();
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div 
        className="relative w-full max-w-md mx-4 mb-6 rounded-3xl p-6 theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)' }}
        onClick={e => e.stopPropagation()}
      >
        <h3 className="font-heading font-bold text-xl mb-2 text-center" style={{ color: 'var(--theme-text)' }}>
          Choose Your Vibe
        </h3>
        <p className="text-center text-sm mb-4" style={{ color: 'var(--theme-text-muted)' }}>
          {manualOverride ? 'Manual mode' : 'Auto-switching by mood'}
        </p>
        
        {manualOverride && (
          <button
            onClick={() => {
              enableAutoTheme();
              onClose();
            }}
            className="w-full mb-4 py-2 rounded-xl text-sm font-medium transition-all"
            style={{ 
              backgroundColor: 'var(--theme-accent-muted)',
              color: 'var(--theme-accent)'
            }}
          >
            Enable auto theme switching
          </button>
        )}
        
        <div className="space-y-3">
          {Object.entries(themes).map(([key, t]) => (
            <button
              key={key}
              onClick={() => {
                setTheme(key);
                onClose();
              }}
              data-testid={`theme-${key}`}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 ${
                currentTheme === key 
                  ? 'ring-2' 
                  : 'hover:scale-[1.02]'
              }`}
              style={{ 
                backgroundColor: t.colors.surface,
                borderColor: currentTheme === key ? t.colors.accent : 'transparent',
                ringColor: currentTheme === key ? t.colors.accent : 'transparent'
              }}
            >
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                style={{ backgroundColor: t.colors.surfaceHighlight }}
              >
                {t.icon}
              </div>
              <div className="flex-1 text-left">
                <p className="font-bold" style={{ color: t.colors.text }}>{t.name}</p>
                <p className="text-sm" style={{ color: t.colors.textSecondary }}>{t.description}</p>
              </div>
              <div 
                className="w-6 h-6 rounded-full"
                style={{ backgroundColor: t.colors.accent }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Theme Toggle Button
const ThemeToggleButton = ({ onClick }) => {
  const { theme } = useTheme();
  
  return (
    <button
      onClick={onClick}
      data-testid="theme-toggle-button"
      className="fixed top-4 right-4 z-40 p-3 rounded-full theme-transition theme-glow"
      style={{ 
        backgroundColor: 'var(--theme-surface)',
        color: 'var(--theme-accent)'
      }}
    >
      <Palette className="w-5 h-5" />
    </button>
  );
};

const TypingIndicator = () => (
  <div 
    className="flex items-center gap-2 px-5 py-3 rounded-2xl rounded-tl-sm backdrop-blur-md max-w-[85%] theme-transition"
    style={{ 
      background: `linear-gradient(to bottom right, var(--theme-accent-muted), var(--theme-surface))`,
      borderColor: 'var(--theme-accent-muted)'
    }}
  >
    <div className="typing-indicator flex gap-1">
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
    </div>
  </div>
);

const ChatBubble = ({ message, isUser, isStreaming = false }) => {
  const [displayedText, setDisplayedText] = useState(isStreaming ? '' : message);
  
  useEffect(() => {
    if (isStreaming && message) {
      const words = message.split(' ');
      let currentIndex = 0;
      setDisplayedText('');
      
      const interval = setInterval(() => {
        if (currentIndex < words.length) {
          setDisplayedText(words.slice(0, currentIndex + 1).join(' '));
          currentIndex++;
        } else {
          clearInterval(interval);
        }
      }, 40);
      
      return () => clearInterval(interval);
    } else {
      setDisplayedText(message);
    }
  }, [message, isStreaming]);
  
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`} data-testid={isUser ? 'user-message-bubble' : 'shadow-message-bubble'}>
      <div 
        className={`rounded-2xl px-5 py-3 max-w-[85%] shadow-md theme-transition ${
          isUser ? 'rounded-tr-sm' : 'rounded-tl-sm backdrop-blur-md'
        }`}
        style={isUser ? {
          backgroundColor: 'var(--theme-surface-highlight)',
          color: 'var(--theme-text)'
        } : {
          background: `linear-gradient(to bottom right, var(--theme-accent-muted), var(--theme-surface))`,
          borderWidth: '1px',
          borderColor: 'var(--theme-accent-muted)',
          color: 'var(--theme-text)'
        }}
      >
        <p className="text-base leading-relaxed whitespace-pre-wrap">
          {displayedText}
          {isStreaming && displayedText !== message && (
            <span className="inline-block w-2 h-4 ml-1 animate-pulse" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
          )}
        </p>
      </div>
    </div>
  );
};

const FeatureCard = ({ icon: Icon, title, onClick, gradient = false }) => {
  const { theme } = useTheme();
  
  return (
    <div 
      onClick={onClick}
      data-testid={`feature-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
      className={`group relative overflow-hidden hover:-translate-y-0.5 transition-all duration-300 rounded-3xl p-6 cursor-pointer theme-transition ${
        gradient ? 'text-white' : ''
      }`}
      style={gradient ? {
        background: `linear-gradient(to right, var(--theme-accent), var(--theme-accent-glow))`,
        boxShadow: `0 10px 40px -10px var(--theme-shadow)`
      } : {
        backgroundColor: 'var(--theme-surface)',
        borderWidth: '1px',
        borderColor: 'var(--theme-accent-muted)'
      }}
    >
      <div className="flex flex-col items-center text-center gap-3">
        <Icon 
          className="w-8 h-8" 
          style={{ color: gradient ? 'white' : 'var(--theme-accent)' }}
        />
        <h3 
          className="font-heading font-bold text-lg"
          style={{ color: gradient ? 'white' : 'var(--theme-text)' }}
        >
          {title}
        </h3>
      </div>
    </div>
  );
};

const HomePage = ({ onNavigate, onQuickChat }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const { setThemeByMode } = useTheme();

  // Set theme for home page
  useEffect(() => {
    setThemeByMode('home');
  }, []);

  // Listen for PWA install prompt
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      // Show install banner if not already installed
      if (!window.matchMedia('(display-mode: standalone)').matches) {
        setShowInstallBanner(true);
      }
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBanner(false);
      toast.success('Shadow is now installed!');
    }
    setInstallPrompt(null);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const message = input.trim();
    setInput('');
    setLoading(true);
    
    try {
      const res = await axios.post(`${API}/chat`, { message, mode: 'chat' });
      onQuickChat(message, res.data.response, res.data.session_id);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col theme-transition" style={{ backgroundColor: 'var(--theme-bg)' }} data-testid="home-page">
      {/* Install Banner */}
      {showInstallBanner && (
        <div 
          className="backdrop-blur-xl px-4 py-3 flex items-center justify-between theme-transition"
          style={{ backgroundColor: 'var(--theme-accent)', color: 'white' }}
        >
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5" />
            <span className="text-sm font-medium">Install Shadow on your device</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowInstallBanner(false)}
              className="text-white/70 text-sm hover:text-white"
            >
              Later
            </button>
            <button 
              onClick={handleInstall}
              data-testid="install-app-button"
              className="px-4 py-1.5 rounded-full text-sm font-bold transition-colors"
              style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-accent)' }}
            >
              Install
            </button>
          </div>
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto px-6 py-8 pb-32">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-12 mt-8">
            <div className="mb-6 flex justify-center">
              <div 
                className="w-24 h-24 rounded-full flex items-center justify-center animate-pulse-slow theme-transition theme-glow"
                style={{ background: `linear-gradient(to bottom right, var(--theme-accent), var(--theme-accent-glow))` }}
                data-testid="shadow-avatar"
              >
                <MessageCircleHeart className="w-12 h-12 text-white" />
              </div>
            </div>
            <h1 className="font-heading font-bold text-4xl md:text-5xl mb-3" style={{ color: 'var(--theme-text)' }}>Shadow</h1>
            <p style={{ color: 'var(--theme-text-secondary)' }}>Your emotional best friend</p>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <FeatureCard 
              icon={CloudRain} 
              title="I'm Sad" 
              onClick={() => onNavigate('sad-flow')}
              gradient={true}
            />
            <FeatureCard 
              icon={Sun} 
              title="Remind Me I'm Great" 
              onClick={() => onNavigate('remind-great')}
            />
            <FeatureCard 
              icon={Sparkles} 
              title="Roast Me" 
              onClick={() => onNavigate('roast')}
            />
            <FeatureCard 
              icon={MessageCircleHeart} 
              title="I Want to Share Something!" 
              onClick={() => onNavigate('share')}
            />
          </div>

          {/* Our Story Button */}
          <button 
            onClick={() => onNavigate('story')}
            data-testid="our-story-button"
            className="w-full transition-all rounded-full px-6 py-3 theme-transition"
            style={{ 
              backgroundColor: 'var(--theme-surface)',
              color: 'var(--theme-text)',
              borderWidth: '1px',
              borderColor: 'var(--theme-accent-muted)'
            }}
          >
            <History className="inline w-5 h-5 mr-2" style={{ color: 'var(--theme-accent)' }} />
            Our Story
          </button>
        </div>
      </div>

      {/* Fixed Bottom Chat Input */}
      <div 
        className="fixed bottom-0 left-0 right-0 backdrop-blur-2xl px-6 py-4 z-40 theme-transition"
        style={{ 
          backgroundColor: 'var(--theme-bg)',
          borderTopWidth: '1px',
          borderColor: 'var(--theme-accent-muted)'
        }}
      >
        <div className="max-w-md mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Talk to Shadow..."
            disabled={loading}
            data-testid="home-chat-input"
            className="flex-1 rounded-full py-4 px-6 shadow-inner disabled:opacity-50 theme-transition"
            style={{
              backgroundColor: 'var(--theme-surface)',
              color: 'var(--theme-text)',
              borderWidth: '1px',
              borderColor: 'var(--theme-accent-muted)'
            }}
          />
          <button 
            onClick={handleSend}
            disabled={loading || !input.trim()}
            data-testid="home-chat-send"
            className="text-white rounded-full p-4 hover:scale-110 transition-transform disabled:opacity-50 disabled:hover:scale-100 theme-transition"
            style={{ background: `linear-gradient(to right, var(--theme-accent), var(--theme-accent-glow))` }}
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const SadFlowPage = ({ onBack, onOpenChat }) => {
  const [step, setStep] = useState('choose');
  const [choice, setChoice] = useState(null);
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [displayedResponse, setDisplayedResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [followUpInput, setFollowUpInput] = useState('');
  const [sendingFollowUp, setSendingFollowUp] = useState(false);
  const { setThemeByMode } = useTheme();

  // Set Heavy Blanket theme for sad flow
  useEffect(() => {
    setThemeByMode('sad-flow');
  }, []);

  // Streaming effect - display text word by word
  useEffect(() => {
    if (response && streaming) {
      const words = response.split(' ');
      let currentIndex = 0;
      
      const interval = setInterval(() => {
        if (currentIndex < words.length) {
          setDisplayedResponse(words.slice(0, currentIndex + 1).join(' '));
          currentIndex++;
        } else {
          setStreaming(false);
          clearInterval(interval);
        }
      }, 50); // 50ms per word for natural feel
      
      return () => clearInterval(interval);
    }
  }, [response, streaming]);

  const handleChoice = async (selectedChoice) => {
    setChoice(selectedChoice);
    
    // For "hold" mode, skip the button and directly get comfort
    if (selectedChoice === 'hold') {
      setStep('loading');
      setLoading(true);
      try {
        const res = await axios.post(`${API}/sad-flow`, {
          choice: 'hold',
          message: "I'm feeling sad"
        });
        setResponse(res.data.response);
        setDisplayedResponse('');
        setSessionId(res.data.session_id);
        setStreaming(true);
        setStep('response');
      } catch (error) {
        console.error('Sad flow error:', error);
        toast.error('Something went wrong. Please try again.');
        setStep('choose');
      } finally {
        setLoading(false);
      }
    } else {
      setStep('input');
    }
  };

  const handleSubmit = async () => {
    if (!message.trim() && choice === 'talk') return;
    
    setLoading(true);
    try {
      const res = await axios.post(`${API}/sad-flow`, {
        choice,
        message: message || "I'm feeling sad"
      });
      setResponse(res.data.response);
      setDisplayedResponse('');
      setSessionId(res.data.session_id);
      setStreaming(true);
      setStep('response');
    } catch (error) {
      console.error('Sad flow error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = async () => {
    if (!followUpInput.trim() || sendingFollowUp) return;
    
    const userMessage = followUpInput.trim();
    setSendingFollowUp(true);
    
    try {
      // Open full chat with existing conversation
      onOpenChat([
        { role: 'user', content: choice === 'hold' ? "I'm feeling sad" : message },
        { role: 'shadow', content: response },
        { role: 'user', content: userMessage }
      ], sessionId, 'sad_' + choice);
    } catch (error) {
      console.error('Follow up error:', error);
      toast.error('Something went wrong');
      setSendingFollowUp(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col theme-transition" style={{ backgroundColor: 'var(--theme-bg)' }} data-testid="sad-flow-page">
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-md mx-auto">
          <button 
            onClick={onBack}
            data-testid="back-button"
            className="mb-6 transition-colors"
            style={{ color: 'var(--theme-text-secondary)' }}
          >
            ← Back
          </button>

          {step === 'choose' && (
            <div data-testid="sad-flow-choice-step">
              <h2 className="font-heading font-bold text-3xl mb-6 text-center" style={{ color: 'var(--theme-text)' }}>I'm here for you</h2>
              <p className="text-center mb-8" style={{ color: 'var(--theme-text-secondary)' }}>How would you like me to be here?</p>
              
              <div className="space-y-4">
                <div 
                  onClick={() => handleChoice('talk')}
                  data-testid="sad-choice-talk"
                  className="flex flex-col items-center justify-center rounded-3xl transition-all duration-300 p-8 cursor-pointer group theme-transition"
                  style={{ 
                    backgroundColor: 'var(--theme-surface)',
                    borderWidth: '1px',
                    borderColor: 'var(--theme-accent-muted)'
                  }}
                >
                  <MessageCircleHeart className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" style={{ color: 'var(--theme-accent)' }} />
                  <h3 className="font-heading font-bold text-xl mb-2" style={{ color: 'var(--theme-text)' }}>I want to talk about it</h3>
                  <p className="text-sm text-center" style={{ color: 'var(--theme-text-secondary)' }}>Let's explore what you're feeling together</p>
                </div>

                <div 
                  onClick={() => handleChoice('hold')}
                  data-testid="sad-choice-hold"
                  className="flex flex-col items-center justify-center rounded-3xl transition-all duration-300 p-8 cursor-pointer group theme-transition"
                  style={{ 
                    backgroundColor: 'var(--theme-surface)',
                    borderWidth: '1px',
                    borderColor: 'var(--theme-accent-muted)'
                  }}
                >
                  <CloudRain className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" style={{ color: 'var(--theme-accent)' }} />
                  <h3 className="font-heading font-bold text-xl mb-2" style={{ color: 'var(--theme-text)' }}>Just hold me</h3>
                  <p className="text-sm text-center" style={{ color: 'var(--theme-text-secondary)' }}>Pure comfort, no questions asked</p>
                </div>
              </div>
            </div>
          )}

          {step === 'input' && choice === 'talk' && (
            <div data-testid="sad-flow-input-step">
              <h2 className="font-heading font-bold text-3xl mb-6 text-center" style={{ color: 'var(--theme-text)' }}>Tell me what's going on</h2>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share as much or as little as you want..."
                data-testid="sad-talk-input"
                className="w-full h-40 rounded-2xl py-4 px-6 resize-none mb-4 theme-transition"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  color: 'var(--theme-text)',
                  borderWidth: '1px',
                  borderColor: 'var(--theme-accent-muted)'
                }}
              />
              <button 
                onClick={handleSubmit}
                disabled={loading}
                data-testid="sad-flow-submit"
                className="w-full text-white hover:-translate-y-0.5 transition-all duration-300 rounded-2xl py-4 font-bold disabled:opacity-50 theme-transition theme-glow"
                style={{ background: `linear-gradient(to right, var(--theme-accent), var(--theme-accent-glow))` }}
              >
                {loading ? 'Shadow is listening...' : 'Send'}
              </button>
            </div>
          )}

          {step === 'loading' && (
            <div data-testid="sad-flow-loading" className="text-center py-20">
              <h2 className="font-heading font-bold text-3xl mb-8" style={{ color: 'var(--theme-text)' }}>Holding you close</h2>
              <div className="flex justify-center mb-6">
                <div 
                  className="w-20 h-20 rounded-full flex items-center justify-center animate-pulse theme-glow"
                  style={{ background: `linear-gradient(to bottom right, var(--theme-accent), var(--theme-accent-glow))` }}
                >
                  <MessageCircleHeart className="w-10 h-10 text-white" />
                </div>
              </div>
              <div className="typing-indicator flex gap-2 justify-center">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
              </div>
            </div>
          )}

          {step === 'response' && (
            <div data-testid="sad-flow-response">
              <div 
                className="rounded-3xl p-6 mb-6 backdrop-blur-md theme-transition"
                style={{
                  background: `linear-gradient(to bottom right, var(--theme-accent-muted), var(--theme-surface))`,
                  borderWidth: '1px',
                  borderColor: 'var(--theme-accent-muted)'
                }}
              >
                <p className="text-base leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--theme-text)' }}>
                  {streaming ? displayedResponse : response}
                  {streaming && <span className="inline-block w-2 h-5 ml-1 animate-pulse" style={{ backgroundColor: 'var(--theme-accent)' }}></span>}
                </p>
              </div>
              
              {/* Soft input field - always visible */}
              <div className="mb-4">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleFollowUp()}
                    data-testid="sad-flow-followup-input"
                    className="flex-1 rounded-full py-3 px-5 theme-transition"
                    style={{
                      backgroundColor: 'var(--theme-surface)',
                      color: 'var(--theme-text)',
                      borderWidth: '1px',
                      borderColor: 'var(--theme-accent-muted)'
                    }}
                  />
                  <button 
                    onClick={handleFollowUp}
                    disabled={!followUpInput.trim() || sendingFollowUp}
                    data-testid="sad-flow-followup-send"
                    className="rounded-full p-3 transition-colors disabled:opacity-30 theme-transition"
                    style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-accent)' }}
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <button 
                onClick={onBack}
                data-testid="sad-flow-done"
                className="w-full hover:scale-105 transition-all duration-300 shadow-lg rounded-full font-bold py-4 theme-transition"
                style={{ backgroundColor: 'var(--theme-text)', color: 'var(--theme-bg)' }}
              >
                Thank you
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ChatPage = ({ onBack, mode = 'chat', initialMessages = [], initialSessionId = null, initialPrompt = null }) => {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingIndex, setStreamingIndex] = useState(-1);
  const [sessionId, setSessionId] = useState(initialSessionId);
  const messagesEndRef = useRef(null);
  const initialProcessed = useRef(false);
  const { setThemeByMode } = useTheme();

  // Set theme based on chat mode
  useEffect(() => {
    setThemeByMode(mode);
  }, [mode]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    // Handle initial prompt (for Share mode)
    if (initialPrompt && !initialProcessed.current) {
      initialProcessed.current = true;
      handleSend(initialPrompt);
    }
    // Handle continuing conversation from sad flow
    if (initialMessages.length > 0 && !initialProcessed.current) {
      initialProcessed.current = true;
      const lastMessage = initialMessages[initialMessages.length - 1];
      if (lastMessage.role === 'user') {
        // Need to get Shadow's response
        continueConversation(lastMessage.content);
      }
    }
  }, []);

  const continueConversation = async (userMessage) => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/chat`, {
        message: userMessage,
        mode,
        session_id: sessionId
      });
      
      if (!sessionId) setSessionId(res.data.session_id);
      const newIndex = messages.length;
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
      setStreamingIndex(newIndex);
      // Reset streaming after animation
      setTimeout(() => setStreamingIndex(-1), res.data.response.split(' ').length * 50);
    } catch (error) {
      console.error('Continue conversation error:', error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    
    const userMessage = text.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const endpoint = mode === 'share' ? `${API}/share` : `${API}/chat`;
      const payload = mode === 'share' 
        ? { message: userMessage, session_id: sessionId }
        : { message: userMessage, mode, session_id: sessionId };

      const res = await axios.post(endpoint, payload);
      
      if (!sessionId) setSessionId(res.data.session_id);
      
      const newIndex = messages.length + 1; // +1 because we added user message
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
      setStreamingIndex(newIndex);
      // Reset streaming after animation
      setTimeout(() => setStreamingIndex(-1), res.data.response.split(' ').length * 50);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    if (mode === 'share') return "Let's hear it! 👀";
    if (mode === 'great') return "You're Amazing";
    if (mode === 'roast') return "Roast Mode 🔥";
    return 'Chat with Shadow';
  };

  return (
    <div className="min-h-screen flex flex-col theme-transition" style={{ backgroundColor: 'var(--theme-bg)' }} data-testid="chat-page">
      <div 
        className="backdrop-blur-2xl px-6 py-4 flex items-center justify-between theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)', borderBottomWidth: '1px', borderColor: 'var(--theme-accent-muted)' }}
      >
        <button 
          onClick={onBack}
          data-testid="chat-back-button"
          className="transition-colors"
          style={{ color: 'var(--theme-text-secondary)' }}
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl" style={{ color: 'var(--theme-text)' }}>{getTitle()}</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6" data-testid="chat-messages">
        <div className="max-w-2xl mx-auto">
          {messages.length === 0 && !loading && (
            <div className="text-center mt-20" style={{ color: 'var(--theme-text-secondary)' }}>
              <MessageCircleHeart className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>{mode === 'share' ? 'Spill the tea! I\'m all ears 🎉' : 'Start a conversation...'}</p>
            </div>
          )}
          
          {messages.map((msg, idx) => (
            <ChatBubble 
              key={idx} 
              message={msg.content} 
              isUser={msg.role === 'user'} 
              isStreaming={idx === streamingIndex}
            />
          ))}
          
          {loading && <TypingIndicator />}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div 
        className="backdrop-blur-2xl px-6 py-4 theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)', borderTopWidth: '1px', borderColor: 'var(--theme-accent-muted)' }}
      >
        <div className="max-w-2xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={mode === 'share' ? "What happened?! Tell me everything!" : "Type your message..."}
            data-testid="chat-input"
            className="flex-1 rounded-full py-4 px-6 shadow-inner theme-transition"
            style={{
              backgroundColor: 'var(--theme-surface-highlight)',
              color: 'var(--theme-text)',
              borderWidth: '1px',
              borderColor: 'var(--theme-accent-muted)'
            }}
          />
          <button 
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            data-testid="chat-send-button"
            className="text-white rounded-full p-4 hover:scale-110 transition-transform disabled:opacity-50 disabled:hover:scale-100 theme-transition"
            style={{ background: `linear-gradient(to right, var(--theme-accent), var(--theme-accent-glow))` }}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const FeatureChatPage = ({ onBack, featureType }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [streamingIndex, setStreamingIndex] = useState(-1);
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);
  const { setThemeByMode } = useTheme();

  // Set Warm Lamp theme for positive features
  useEffect(() => {
    setThemeByMode(featureType);
  }, [featureType]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    // Fetch initial feature response
    fetchFeatureResponse();
  }, []);

  const fetchFeatureResponse = async () => {
    try {
      const endpoint = featureType === 'great' ? `${API}/remind-great` : `${API}/roast`;
      const res = await axios.get(endpoint);
      
      const initialUserMsg = featureType === 'great' 
        ? "Remind me why I'm great" 
        : "Roast me (but make it loving)";
      
      setMessages([
        { role: 'user', content: initialUserMsg },
        { role: 'shadow', content: res.data.response }
      ]);
      setStreamingIndex(1); // Stream the shadow response (index 1)
      setSessionId(res.data.session_id || null);
      // Reset streaming after animation
      setTimeout(() => setStreamingIndex(-1), res.data.response.split(' ').length * 50);
    } catch (error) {
      console.error('Feature response error:', error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    const userMessage = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API}/chat`, {
        message: userMessage,
        mode: featureType,
        session_id: sessionId
      });
      
      if (!sessionId) setSessionId(res.data.session_id);
      const newIndex = messages.length + 1;
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
      setStreamingIndex(newIndex);
      setTimeout(() => setStreamingIndex(-1), res.data.response.split(' ').length * 50);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    return featureType === 'great' ? "You're Amazing ✨" : "Roast Mode 🔥";
  };

  return (
    <div className="min-h-screen flex flex-col theme-transition" style={{ backgroundColor: 'var(--theme-bg)' }} data-testid="feature-chat-page">
      <div 
        className="backdrop-blur-2xl px-6 py-4 flex items-center justify-between theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)', borderBottomWidth: '1px', borderColor: 'var(--theme-accent-muted)' }}
      >
        <button 
          onClick={onBack}
          data-testid="feature-chat-back-button"
          className="transition-colors"
          style={{ color: 'var(--theme-text-secondary)' }}
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl" style={{ color: 'var(--theme-text)' }}>{getTitle()}</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6" data-testid="feature-chat-messages">
        <div className="max-w-2xl mx-auto">
          {messages.length === 0 && loading && (
            <div className="text-center mt-20" style={{ color: 'var(--theme-text-secondary)' }}>
              <div className="typing-indicator flex gap-1 justify-center">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--theme-accent)' }}></span>
              </div>
              <p className="mt-4">Shadow is thinking...</p>
            </div>
          )}
          
          {messages.map((msg, idx) => (
            <ChatBubble 
              key={idx} 
              message={msg.content} 
              isUser={msg.role === 'user'} 
              isStreaming={idx === streamingIndex}
            />
          ))}
          
          {loading && messages.length > 0 && <TypingIndicator />}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div 
        className="backdrop-blur-2xl px-6 py-4 theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)', borderTopWidth: '1px', borderColor: 'var(--theme-accent-muted)' }}
      >
        <div className="max-w-2xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Reply to Shadow..."
            data-testid="feature-chat-input"
            className="flex-1 rounded-full py-4 px-6 shadow-inner theme-transition"
            style={{
              backgroundColor: 'var(--theme-surface-highlight)',
              color: 'var(--theme-text)',
              borderWidth: '1px',
              borderColor: 'var(--theme-accent-muted)'
            }}
          />
          <button 
            onClick={handleSend}
            disabled={loading || !input.trim()}
            data-testid="feature-chat-send-button"
            className="text-white rounded-full p-4 hover:scale-110 transition-transform disabled:opacity-50 disabled:hover:scale-100 theme-transition"
            style={{ background: `linear-gradient(to right, var(--theme-accent), var(--theme-accent-glow))` }}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const OurStoryPage = ({ onBack }) => {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { setThemeByMode } = useTheme();

  // Set Quiet Room theme for story
  useEffect(() => {
    setThemeByMode('story');
  }, []);

  useEffect(() => {
    const fetchStory = async () => {
      try {
        const res = await axios.get(`${API}/story`);
        setMemories(res.data.memories);
      } catch (error) {
        console.error('Story fetch error:', error);
        toast.error('Could not load memories');
      } finally {
        setLoading(false);
      }
    };
    fetchStory();
  }, []);

  return (
    <div className="min-h-screen flex flex-col theme-transition" style={{ backgroundColor: 'var(--theme-bg)' }} data-testid="our-story-page">
      <div 
        className="backdrop-blur-2xl px-6 py-4 flex items-center justify-between theme-transition"
        style={{ backgroundColor: 'var(--theme-surface)', borderBottomWidth: '1px', borderColor: 'var(--theme-accent-muted)' }}
      >
        <button 
          onClick={onBack}
          data-testid="story-back-button"
          className="transition-colors"
          style={{ color: 'var(--theme-text-secondary)' }}
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl" style={{ color: 'var(--theme-text)' }}>Our Story</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-md mx-auto">
          {loading ? (
            <div className="text-center mt-20" style={{ color: 'var(--theme-text-secondary)' }}>Loading memories...</div>
          ) : memories.length === 0 ? (
            <div className="text-center mt-20" style={{ color: 'var(--theme-text-secondary)' }}>
              <History className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No memories yet. Let's create some together.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {memories.map((memory, idx) => (
                <div 
                  key={idx}
                  data-testid={`memory-${idx}`}
                  className="rounded-3xl p-6 backdrop-blur-sm theme-transition"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderWidth: '1px',
                    borderColor: 'var(--theme-accent-muted)'
                  }}
                >
                  <p className="leading-relaxed" style={{ color: 'var(--theme-text)' }}>{memory}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminPanel = ({ onBack }) => {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      await axios.post(`${API}/admin/login`, { password });
      setAuthenticated(true);
      loadConversations();
    } catch (error) {
      toast.error('Invalid password');
    }
  };

  const loadConversations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/admin/conversations`);
      setConversations(res.data.conversations);
    } catch (error) {
      console.error('Load conversations error:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center px-6" data-testid="admin-login">
        <div className="max-w-md w-full">
          <button 
            onClick={onBack}
            className="text-slate-400 hover:text-slate-100 mb-6 transition-colors"
          >
            ← Back
          </button>
          <h2 className="font-heading font-bold text-3xl text-slate-50 mb-6 text-center">Admin Panel</h2>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Enter password"
            data-testid="admin-password-input"
            className="w-full bg-slate-900/80 border border-slate-700 focus:ring-1 focus:ring-purple-500/50 placeholder:text-slate-600 text-slate-200 rounded-full py-4 px-6 mb-4"
          />
          <button 
            onClick={handleLogin}
            data-testid="admin-login-button"
            className="w-full bg-slate-100 text-slate-900 hover:bg-white hover:scale-105 transition-all duration-300 shadow-lg rounded-full font-bold py-4"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col" data-testid="admin-panel">
      <div className="bg-slate-900/80 backdrop-blur-2xl border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <button 
          onClick={onBack}
          data-testid="admin-back-button"
          className="text-slate-400 hover:text-slate-100 transition-colors"
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl text-slate-50">All Conversations</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {loading ? (
            <div className="text-center text-slate-400 mt-20">Loading conversations...</div>
          ) : conversations.length === 0 ? (
            <div className="text-center text-slate-400 mt-20">No conversations yet.</div>
          ) : (
            <div className="space-y-6">
              {conversations.map((conv, idx) => (
                <div key={idx} className="bg-slate-900/40 border border-slate-800/60 rounded-3xl p-6">
                  <div className="mb-4">
                    <p className="text-slate-400 text-sm">Session: {conv.session_id}</p>
                    <p className="text-slate-500 text-xs">Messages: {conv.message_count}</p>
                  </div>
                  <div className="space-y-3">
                    {conv.messages.map((msg, mIdx) => (
                      <div key={mIdx} className={`p-3 rounded-lg ${msg.role === 'user' ? 'bg-slate-800/50' : 'bg-indigo-900/20'}`}>
                        <p className="text-slate-400 text-xs mb-1">{msg.role}</p>
                        <p className="text-slate-200 text-sm">{msg.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function AppContent() {
  const [currentPage, setCurrentPage] = useState('home');
  const [chatContext, setChatContext] = useState({ messages: [], sessionId: null, mode: 'chat' });
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  const handleNavigate = (page) => {
    setCurrentPage(page);
  };

  const handleBack = () => {
    setCurrentPage('home');
    setChatContext({ messages: [], sessionId: null, mode: 'chat' });
  };

  const handleQuickChat = (userMessage, shadowResponse, sessionId) => {
    setChatContext({
      messages: [
        { role: 'user', content: userMessage },
        { role: 'shadow', content: shadowResponse }
      ],
      sessionId,
      mode: 'chat'
    });
    setCurrentPage('chat');
  };

  const handleOpenChatFromSadFlow = (messages, sessionId, mode) => {
    setChatContext({ messages, sessionId, mode });
    setCurrentPage('chat');
  };

  // Check for admin route
  useEffect(() => {
    if (window.location.pathname === '/admin-shadow') {
      setCurrentPage('admin');
    }
  }, []);

  return (
    <div className="App">
      <Toaster position="top-center" richColors />
      
      {/* Theme Toggle Button - show on all pages except admin */}
      {currentPage !== 'admin' && (
        <ThemeToggleButton onClick={() => setShowThemeSelector(true)} />
      )}
      
      {/* Theme Selector Modal */}
      <ThemeSelector 
        isOpen={showThemeSelector} 
        onClose={() => setShowThemeSelector(false)} 
      />
      
      {currentPage === 'home' && <HomePage onNavigate={handleNavigate} onQuickChat={handleQuickChat} />}
      {currentPage === 'sad-flow' && <SadFlowPage onBack={handleBack} onOpenChat={handleOpenChatFromSadFlow} />}
      {currentPage === 'chat' && (
        <ChatPage 
          onBack={handleBack} 
          mode={chatContext.mode} 
          initialMessages={chatContext.messages}
          initialSessionId={chatContext.sessionId}
        />
      )}
      {currentPage === 'share' && <ChatPage onBack={handleBack} mode="share" initialPrompt="Ooh, spill it! What happened?! 👀" />}
      {currentPage === 'remind-great' && <FeatureChatPage onBack={handleBack} featureType="great" />}
      {currentPage === 'roast' && <FeatureChatPage onBack={handleBack} featureType="roast" />}
      {currentPage === 'story' && <OurStoryPage onBack={handleBack} />}
      {currentPage === 'admin' && <AdminPanel onBack={handleBack} />}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
