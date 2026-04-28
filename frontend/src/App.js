import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Menu, X, History, Sparkles, Heart, MessageCircle, Wind } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ThemeProvider, useTheme, themes } from './ThemeContext';
import ShadowCharacter from './components/ShadowCharacter';
import AuroraBackground from './components/AuroraBackground';
import { GlassCard, GlassButton, GlassInput, GlassTextarea, ShadowBubble, UserBubble, GlassHeader, GlassInputBar } from './components/GlassUI';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  });
}

// Typing Indicator
const TypingIndicator = () => (
  <motion.div 
    className="flex gap-1.5 px-4 py-2"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
  >
    {[0, 1, 2].map(i => (
      <motion.span
        key={i}
        className="w-2 h-2 rounded-full bg-white/40"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
      />
    ))}
  </motion.div>
);

// Streaming Chat Bubble
const StreamingBubble = ({ text, isComplete }) => {
  const [displayText, setDisplayText] = useState('');
  
  useEffect(() => {
    if (text) {
      const words = text.split(' ');
      let idx = 0;
      setDisplayText('');
      const interval = setInterval(() => {
        if (idx < words.length) {
          setDisplayText(words.slice(0, idx + 1).join(' '));
          idx++;
        } else {
          clearInterval(interval);
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [text]);

  return (
    <ShadowBubble>
      {displayText}
      {!isComplete && <span className="inline-block w-0.5 h-4 bg-white/50 ml-1 animate-pulse" />}
    </ShadowBubble>
  );
};

// Side Menu
const SideMenu = ({ isOpen, onClose, onNavigate, currentPage }) => (
  <AnimatePresence>
    {isOpen && (
      <>
        <motion.div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />
        <motion.div
          className="fixed top-0 left-0 h-full w-72 z-50 backdrop-blur-2xl bg-black/40 border-r border-white/10"
          initial={{ x: -300 }}
          animate={{ x: 0 }}
          exit={{ x: -300 }}
          transition={{ type: 'spring', damping: 25 }}
        >
          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-bold text-white">Shadow</h2>
              <button onClick={onClose} className="text-white/60 hover:text-white">
                <X size={24} />
              </button>
            </div>
            
            <nav className="space-y-2">
              {[
                { id: 'home', label: 'Home', icon: MessageCircle },
                { id: 'story', label: 'Our Story', icon: History },
                { id: 'breathe', label: 'Breathe with Me', icon: Wind },
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => { onNavigate(item.id); onClose(); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                    currentPage === item.id 
                      ? 'bg-white/10 text-white' 
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <item.icon size={20} />
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="mt-8 pt-6 border-t border-white/10">
              <p className="text-white/40 text-sm">Theme Settings</p>
              <div className="mt-4 space-y-2">
                {Object.entries(themes).map(([key, theme]) => (
                  <ThemeOption key={key} themeKey={key} theme={theme} onClose={onClose} />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

const ThemeOption = ({ themeKey, theme, onClose }) => {
  const { currentTheme, setTheme } = useTheme();
  return (
    <button
      onClick={() => { setTheme(themeKey); }}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm ${
        currentTheme === themeKey 
          ? 'bg-white/10 text-white' 
          : 'text-white/50 hover:bg-white/5'
      }`}
    >
      <span>{theme.icon}</span>
      <span>{theme.name}</span>
    </button>
  );
};

// Onboarding Component
const Onboarding = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');

  const messages = [
    "Hey there... *waves shyly*",
    "I'm Shadow. I've been waiting for someone like you.",
    "What should I call you?"
  ];

  useEffect(() => {
    if (step < messages.length - 1) {
      const timer = setTimeout(() => setStep(s => s + 1), 2000);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleSubmit = () => {
    if (name.trim()) {
      localStorage.setItem('shadow-user-name', name.trim());
      onComplete(name.trim());
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, type: 'spring' }}
      >
        <ShadowCharacter emotion="happy" size="xl" />
      </motion.div>

      <div className="mt-8 space-y-4 max-w-sm w-full">
        <AnimatePresence mode="wait">
          {messages.slice(0, step + 1).map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <ShadowBubble className="inline-block">{msg}</ShadowBubble>
            </motion.div>
          ))}
        </AnimatePresence>

        {step >= messages.length - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-4 mt-8"
          >
            <GlassInput
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name..."
              onKeyPress={e => e.key === 'Enter' && handleSubmit()}
              data-testid="onboarding-name-input"
            />
            <GlassButton 
              variant="solid" 
              className="w-full"
              onClick={handleSubmit}
              disabled={!name.trim()}
              data-testid="onboarding-submit"
            >
              That's me!
            </GlassButton>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// Main Home Page
const HomePage = ({ onNavigate, userName }) => {
  const [input, setInput] = useState('');
  const [emotion, setEmotion] = useState('neutral');
  const { setThemeByMode } = useTheme();

  useEffect(() => {
    setThemeByMode('home');
  }, []);

  const handleFeatureClick = (feature) => {
    if (feature === 'sad') {
      setEmotion('comforting');
      setTimeout(() => onNavigate('sad-flow'), 500);
    } else if (feature === 'share') {
      setEmotion('excited');
      setTimeout(() => onNavigate('share'), 500);
    } else if (feature === 'great') {
      setEmotion('happy');
      setTimeout(() => onNavigate('remind-great'), 500);
    } else if (feature === 'roast') {
      setEmotion('excited');
      setTimeout(() => onNavigate('roast'), 500);
    } else if (feature === 'breathe') {
      setEmotion('comforting');
      setTimeout(() => onNavigate('breathe'), 500);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;
    onNavigate('chat', { initialMessage: input.trim() });
    setInput('');
  };

  return (
    <div className="min-h-screen flex flex-col" data-testid="home-page">
      {/* Main Content - Centered Character */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-32">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 20 }}
        >
          <ShadowCharacter emotion={emotion} size="xl" />
        </motion.div>

        <motion.p
          className="text-white/60 mt-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Hey {userName}... how are you feeling?
        </motion.p>

        {/* Quick Action Buttons */}
        <motion.div 
          className="flex flex-wrap justify-center gap-3 mt-8 max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <GlassButton 
            onClick={() => handleFeatureClick('sad')}
            data-testid="btn-sad"
            className="flex items-center gap-2"
          >
            <Heart size={18} /> I'm a bit off
          </GlassButton>
          <GlassButton 
            onClick={() => handleFeatureClick('share')}
            data-testid="btn-share"
            className="flex items-center gap-2"
          >
            <Sparkles size={18} /> I wanna share something
          </GlassButton>
          <GlassButton 
            onClick={() => handleFeatureClick('great')}
            data-testid="btn-great"
          >
            Remind Me I'm Great
          </GlassButton>
          <GlassButton 
            onClick={() => handleFeatureClick('roast')}
            data-testid="btn-roast"
          >
            Roast Me
          </GlassButton>
          <GlassButton 
            onClick={() => handleFeatureClick('breathe')}
            data-testid="btn-breathe"
            className="flex items-center gap-2"
          >
            <Wind size={18} /> Breathe with me
          </GlassButton>
        </motion.div>
      </div>

      {/* Bottom Input Bar */}
      <GlassInputBar className="fixed bottom-0 left-0 right-0">
        <div className="max-w-lg mx-auto flex gap-3">
          <GlassInput
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
            placeholder="Talk to Shadow..."
            data-testid="home-input"
          />
          <GlassButton 
            variant="solid"
            onClick={handleSendMessage}
            disabled={!input.trim()}
            data-testid="home-send"
            className="px-4"
          >
            <Send size={20} />
          </GlassButton>
        </div>
      </GlassInputBar>
    </div>
  );
};

// Emotional states for "I want to talk" flow
const emotionalStates = [
  { id: 'foggy', emoji: '🌫️', label: 'Foggy', message: "I'm feeling foggy and unclear" },
  { id: 'overwhelmed', emoji: '🔥', label: 'Overwhelmed', message: "I'm feeling overwhelmed" },
  { id: 'numb', emoji: '😶', label: 'Numb', message: "I'm feeling numb" },
  { id: 'sad', emoji: '🌧️', label: 'Sad', message: "I'm feeling sad" },
  { id: 'frustrated', emoji: '😤', label: 'Frustrated', message: "I'm feeling frustrated" },
  { id: 'okay', emoji: '✨', label: 'Actually okay', message: "Actually, I think I'm okay" },
];

// Sad Flow Page
const SadFlowPage = ({ onBack, onNavigate }) => {
  const [step, setStep] = useState('choose');
  const [messages, setMessages] = useState([]);
  const [selectedEmotion, setSelectedEmotion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [additionalText, setAdditionalText] = useState('');
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [streamingIdx, setStreamingIdx] = useState(-1);
  const messagesEndRef = useRef(null);
  const { setThemeByMode } = useTheme();

  useEffect(() => {
    setThemeByMode('sad-flow');
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleChoice = async (choice) => {
    if (choice === 'hold') {
      setStep('loading');
      setLoading(true);
      try {
        const res = await axios.post(`${API}/sad-flow`, { choice: 'hold', message: "I need comfort" });
        setMessages([
          { role: 'user', content: "Just hold me..." },
          { role: 'shadow', content: res.data.response }
        ]);
        setSessionId(res.data.session_id);
        setStreamingIdx(1);
        setStep('chat');
        setTimeout(() => setStreamingIdx(-1), res.data.response.split(' ').length * 60);
      } catch (e) {
        toast.error('Something went wrong');
        setStep('choose');
      } finally {
        setLoading(false);
      }
    } else {
      // "I want to talk about it" → first ask if they want to breathe
      setStep('breathe-prompt');
    }
  };

  const handleBreathePrompt = (wantsToBreathe) => {
    if (wantsToBreathe) {
      setStep('breathing');
    } else {
      setStep('emotions');
    }
  };

  const handleBreathingComplete = () => {
    setStep('emotions');
  };

  const handleEmotionSelect = async (emotion) => {
    setSelectedEmotion(emotion);
    setStep('loading');
    setLoading(true);
    
    const fullMessage = additionalText.trim() 
      ? `${emotion.message}. ${additionalText.trim()}`
      : emotion.message;
    
    try {
      const res = await axios.post(`${API}/sad-flow`, { choice: 'talk', message: fullMessage });
      setMessages([
        { role: 'user', content: `${emotion.emoji} ${emotion.label}` },
        { role: 'shadow', content: res.data.response }
      ]);
      setSessionId(res.data.session_id);
      setStreamingIdx(1);
      setStep('chat');
      setTimeout(() => setStreamingIdx(-1), res.data.response.split(' ').length * 60);
    } catch (e) {
      toast.error('Something went wrong');
      setStep('emotions');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API}/chat`, { 
        message: userMsg, 
        mode: 'sad_talk', 
        session_id: sessionId 
      });
      if (!sessionId) setSessionId(res.data.session_id);
      const newIdx = messages.length + 1;
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
      setStreamingIdx(newIdx);
      setTimeout(() => setStreamingIdx(-1), res.data.response.split(' ').length * 60);
    } catch (e) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden" data-testid="sad-flow-page">
      <GlassHeader className="flex items-center justify-between shrink-0">
        <button onClick={onBack} className="text-white/60 hover:text-white">← Back</button>
        <span className="text-white/80 font-medium">I'm here for you</span>
        <div className="w-12" />
      </GlassHeader>

      {step !== 'chat' && step !== 'breathing' && (
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-20 overflow-y-auto min-h-0">
          <ShadowCharacter emotion={step === 'response' ? 'comforting' : 'sad'} size="large" />

          <AnimatePresence mode="wait">
            {step === 'choose' && (
              <motion.div
                key="choose"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-8 space-y-4 max-w-sm w-full"
              >
                <GlassCard 
                  className="p-6 cursor-pointer text-center"
                  onClick={() => handleChoice('talk')}
                  data-testid="sad-choice-talk"
                >
                  <MessageCircle className="w-10 h-10 mx-auto mb-3 text-white/70" />
                  <h3 className="text-white font-bold text-lg">I want to talk about it</h3>
                  <p className="text-white/50 text-sm mt-1">Let's explore together</p>
                </GlassCard>

                <GlassCard 
                  className="p-6 cursor-pointer text-center"
                  onClick={() => handleChoice('hold')}
                  data-testid="sad-choice-hold"
                >
                  <Heart className="w-10 h-10 mx-auto mb-3 text-white/70" />
                  <h3 className="text-white font-bold text-lg">Just hold me</h3>
                  <p className="text-white/50 text-sm mt-1">No questions, just comfort</p>
                </GlassCard>
              </motion.div>
            )}

            {step === 'breathe-prompt' && (
              <motion.div
                key="breathe-prompt"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-8 space-y-5 max-w-sm w-full"
              >
                <div className="text-center">
                  <p className="text-white/80 text-lg font-medium leading-relaxed">
                    Before we dive in...
                  </p>
                  <p className="text-white/60 mt-2">
                    Do you want to breathe with me first?
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <GlassCard
                    className="p-5 cursor-pointer text-center"
                    onClick={() => handleBreathePrompt(true)}
                    data-testid="breathe-prompt-yes"
                  >
                    <Wind className="w-8 h-8 mx-auto mb-2 text-white/70" />
                    <h3 className="text-white font-bold">Yes</h3>
                    <p className="text-white/50 text-xs mt-1">Let's breathe</p>
                  </GlassCard>

                  <GlassCard
                    className="p-5 cursor-pointer text-center"
                    onClick={() => handleBreathePrompt(false)}
                    data-testid="breathe-prompt-no"
                  >
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 text-white/70" />
                    <h3 className="text-white font-bold">No</h3>
                    <p className="text-white/50 text-xs mt-1">Skip ahead</p>
                  </GlassCard>
                </div>
              </motion.div>
            )}

            {step === 'emotions' && (
              <motion.div
                key="emotions"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-6 w-full max-w-sm"
              >
                <p className="text-white/60 text-center mb-6">How are you feeling?</p>
                <div className="grid grid-cols-2 gap-3">
                  {emotionalStates.map((emotion) => (
                    <GlassCard
                      key={emotion.id}
                      className="p-4 cursor-pointer text-center"
                      onClick={() => handleEmotionSelect(emotion)}
                      data-testid={`emotion-${emotion.id}`}
                    >
                      <span className="text-3xl mb-2 block">{emotion.emoji}</span>
                      <span className="text-white/80 text-sm font-medium">{emotion.label}</span>
                    </GlassCard>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'loading' && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-8 text-center"
              >
                <TypingIndicator />
                <p className="text-white/50 mt-4">Shadow is here...</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {step === 'breathing' && (
        <BreathePage
          onBack={() => setStep('breathe-prompt')}
          onComplete={handleBreathingComplete}
          inline
        />
      )}

      {step === 'chat' && (
        <>
          <div className="flex justify-center py-2 shrink-0">
            <ShadowCharacter emotion="comforting" size="small" />
          </div>
          
          <div className="flex-1 overflow-y-auto px-4 pb-24 min-h-0">
            <div className="max-w-lg mx-auto space-y-4">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'user' ? (
                    <UserBubble>{msg.content}</UserBubble>
                  ) : idx === streamingIdx ? (
                    <StreamingBubble text={msg.content} isComplete={false} />
                  ) : (
                    <ShadowBubble>{msg.content}</ShadowBubble>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <ShadowBubble><TypingIndicator /></ShadowBubble>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <GlassInputBar className="fixed bottom-0 left-0 right-0">
            <div className="max-w-lg mx-auto flex gap-3">
              <GlassInput
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleSendReply()}
                placeholder="Reply to Shadow..."
                data-testid="sad-reply-input"
              />
              <GlassButton
                variant="solid"
                onClick={handleSendReply}
                disabled={loading || !input.trim()}
                className="px-4"
              >
                <Send size={20} />
              </GlassButton>
            </div>
          </GlassInputBar>
        </>
      )}
    </div>
  );
};

// Chat Page
const ChatPage = ({ onBack, mode = 'chat', initialMessage = null }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [emotion, setEmotion] = useState('neutral');
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);
  const { setThemeByMode } = useTheme();
  const initialized = useRef(false);

  useEffect(() => {
    setThemeByMode(mode);
  }, [mode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (initialMessage && !initialized.current) {
      initialized.current = true;
      handleSend(initialMessage);
    }
  }, [initialMessage]);

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    
    const userMsg = text.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);
    setEmotion('listening');

    try {
      const endpoint = mode === 'share' ? `${API}/share` : `${API}/chat`;
      const res = await axios.post(endpoint, { message: userMsg, mode, session_id: sessionId });
      
      if (!sessionId) setSessionId(res.data.session_id);
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response, streaming: true }]);
      setEmotion(mode === 'share' ? 'excited' : 'neutral');
      
      // Mark as done streaming after delay
      setTimeout(() => {
        setMessages(prev => prev.map((m, i) => 
          i === prev.length - 1 ? { ...m, streaming: false } : m
        ));
      }, res.data.response.split(' ').length * 60);
    } catch (e) {
      toast.error('Something went wrong');
      setEmotion('sad');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    if (mode === 'share') return "Spill the tea! ☕";
    return "Chat with Shadow";
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden" data-testid="chat-page">
      <GlassHeader className="flex items-center justify-between shrink-0">
        <button onClick={onBack} className="text-white/60 hover:text-white" data-testid="chat-back">← Back</button>
        <span className="text-white/80 font-medium">{getTitle()}</span>
        <div className="w-12" />
      </GlassHeader>

      {/* Shadow Character - Fixed at top */}
      <div className="flex justify-center py-2 shrink-0">
        <ShadowCharacter emotion={emotion} size="small" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 min-h-0" data-testid="chat-messages">
        <div className="max-w-lg mx-auto space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'user' ? (
                <UserBubble>{msg.content}</UserBubble>
              ) : msg.streaming ? (
                <StreamingBubble text={msg.content} isComplete={false} />
              ) : (
                <ShadowBubble>{msg.content}</ShadowBubble>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <ShadowBubble><TypingIndicator /></ShadowBubble>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Bar */}
      <GlassInputBar className="fixed bottom-0 left-0 right-0">
        <div className="max-w-lg mx-auto flex gap-3">
          <GlassInput
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSend()}
            placeholder={mode === 'share' ? "What happened?!" : "Type a message..."}
            data-testid="chat-input"
          />
          <GlassButton
            variant="solid"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            data-testid="chat-send"
            className="px-4"
          >
            <Send size={20} />
          </GlassButton>
        </div>
      </GlassInputBar>
    </div>
  );
};

// Feature Chat (Remind Great / Roast)
const FeatureChatPage = ({ onBack, featureType }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [emotion, setEmotion] = useState('happy');
  const [sessionId, setSessionId] = useState(null);
  const [streamingIdx, setStreamingIdx] = useState(-1);
  const messagesEndRef = useRef(null);
  const fetchedRef = useRef(false);
  const { setThemeByMode } = useTheme();

  useEffect(() => {
    setThemeByMode(featureType);
    // Prevent double fetch in React Strict Mode
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      fetchInitial();
    }
  }, []);

  const fetchInitial = async () => {
    try {
      const endpoint = featureType === 'great' ? `${API}/remind-great` : `${API}/roast`;
      const res = await axios.get(endpoint);
      const userMsg = featureType === 'great' ? "Remind me why I'm great" : "Roast me!";
      setMessages([
        { role: 'user', content: userMsg },
        { role: 'shadow', content: res.data.response }
      ]);
      setSessionId(res.data.session_id);
      setEmotion(featureType === 'great' ? 'happy' : 'excited');
      setStreamingIdx(1);
      setTimeout(() => setStreamingIdx(-1), res.data.response.split(' ').length * 60);
    } catch (e) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(`${API}/chat`, { message: userMsg, mode: featureType, session_id: sessionId });
      if (!sessionId) setSessionId(res.data.session_id);
      const newIdx = messages.length + 1;
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
      setStreamingIdx(newIdx);
      setTimeout(() => setStreamingIdx(-1), res.data.response.split(' ').length * 60);
    } catch (e) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingIdx]);

  return (
    <div className="h-screen flex flex-col overflow-hidden" data-testid="feature-chat-page">
      <GlassHeader className="flex items-center justify-between shrink-0">
        <button onClick={onBack} className="text-white/60 hover:text-white">← Back</button>
        <span className="text-white/80 font-medium">
          {featureType === 'great' ? "You're Amazing ✨" : "Roast Mode 🔥"}
        </span>
        <div className="w-12" />
      </GlassHeader>

      <div className="flex justify-center py-2 shrink-0">
        <ShadowCharacter emotion={emotion} size="small" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-24 min-h-0">
        <div className="max-w-lg mx-auto space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'user' ? (
                <UserBubble>{msg.content}</UserBubble>
              ) : idx === streamingIdx ? (
                <StreamingBubble text={msg.content} isComplete={false} />
              ) : (
                <ShadowBubble>{msg.content}</ShadowBubble>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <GlassInputBar className="fixed bottom-0 left-0 right-0">
        <div className="max-w-lg mx-auto flex gap-3">
          <GlassInput
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSend()}
            placeholder="Reply to Shadow..."
            data-testid="feature-input"
          />
          <GlassButton
            variant="solid"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-4"
          >
            <Send size={20} />
          </GlassButton>
        </div>
      </GlassInputBar>
    </div>
  );
};

// Breathe with Shadow
const BreathePage = ({ onBack, onComplete, inline = false }) => {
  const [phase, setPhase] = useState('inhale');
  const [count, setCount] = useState(4);
  const [isActive, setIsActive] = useState(false);
  const [cycles, setCycles] = useState(0);
  const { setThemeByMode } = useTheme();

  useEffect(() => {
    if (!inline) setThemeByMode('home');
  }, [inline]);

  useEffect(() => {
    if (!isActive) return;

    const phases = [
      { name: 'inhale', duration: 4 },
      { name: 'hold', duration: 4 },
      { name: 'exhale', duration: 6 }
    ];

    let phaseIdx = 0;
    let countdown = phases[0].duration;
    setPhase(phases[0].name);
    setCount(countdown);

    const interval = setInterval(() => {
      countdown--;
      setCount(countdown);

      if (countdown <= 0) {
        phaseIdx = (phaseIdx + 1) % phases.length;
        setPhase(phases[phaseIdx].name);
        countdown = phases[phaseIdx].duration;
        setCount(countdown);
        if (phaseIdx === 0) setCycles(c => c + 1);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  const phaseLabel = {
    inhale: 'Breathe in',
    hold: 'Hold',
    exhale: 'Let it go'
  }[phase];

  const targetScale = phase === 'inhale' ? 1.25 : phase === 'exhale' ? 0.85 : 1.1;
  const phaseDuration = phase === 'exhale' ? 6 : phase === 'hold' ? 4 : 4;

  return (
    <div className={`${inline ? 'fixed inset-0 z-30' : 'min-h-screen'} flex flex-col`} data-testid="breathe-page">
      <GlassHeader className="flex items-center justify-between shrink-0">
        <button onClick={onBack} className="text-white/60 hover:text-white" data-testid="breathe-back">← Back</button>
        <span className="text-white/80 font-medium">Breathe with Shadow</span>
        <div className="w-12" />
      </GlassHeader>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {/* Soft halo behind shadow that pulses with breath */}
        <div className="relative flex items-center justify-center">
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 320,
              height: 320,
              background: 'radial-gradient(circle, var(--theme-accent-muted) 0%, transparent 70%)',
              filter: 'blur(24px)',
            }}
            animate={{
              scale: isActive ? targetScale : 1,
              opacity: isActive ? [0.6, 0.9, 0.6] : 0.4,
            }}
            transition={{
              scale: { duration: phaseDuration, ease: 'easeInOut' },
              opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
            }}
          />
          <motion.div
            animate={{ scale: isActive ? targetScale : 1 }}
            transition={{ duration: phaseDuration, ease: 'easeInOut' }}
          >
            <ShadowCharacter emotion="comforting" size="xl" />
          </motion.div>
        </div>

        <motion.div
          key={phase}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-10 text-center"
        >
          <p className="text-2xl font-light text-white/80">{isActive ? phaseLabel : 'Ready when you are'}</p>
          <p className="text-5xl font-bold text-white mt-2 tabular-nums">
            {isActive ? count : '·'}
          </p>
          {isActive && cycles > 0 && (
            <p className="text-white/40 text-sm mt-3">{cycles} {cycles === 1 ? 'cycle' : 'cycles'} done</p>
          )}
        </motion.div>

        <div className="mt-10 flex flex-col gap-3 w-full max-w-xs">
          <GlassButton
            variant={isActive ? 'default' : 'solid'}
            onClick={() => setIsActive(!isActive)}
            data-testid="breathe-toggle"
          >
            {isActive ? 'Pause' : cycles > 0 ? 'Resume' : 'Start breathing'}
          </GlassButton>

          {inline && (
            <GlassButton
              variant="default"
              onClick={() => { setIsActive(false); onComplete && onComplete(); }}
              data-testid="breathe-im-ready"
            >
              I'm ready to talk
            </GlassButton>
          )}
        </div>
      </div>
    </div>
  );
};

// Our Story Page
const OurStoryPage = ({ onBack }) => {
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { setThemeByMode } = useTheme();

  useEffect(() => {
    setThemeByMode('story');
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const res = await axios.get(`${API}/story`);
      setMemories(res.data.memories);
    } catch (e) {
      toast.error('Could not load memories');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" data-testid="story-page">
      <GlassHeader className="flex items-center justify-between">
        <button onClick={onBack} className="text-white/60 hover:text-white">← Back</button>
        <span className="text-white/80 font-medium">Our Story</span>
        <div className="w-12" />
      </GlassHeader>

      <div className="flex justify-center py-6">
        <ShadowCharacter emotion="happy" size="medium" />
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-8">
        <div className="max-w-md mx-auto space-y-4">
          {loading ? (
            <p className="text-center text-white/50">Loading memories...</p>
          ) : memories.length === 0 ? (
            <GlassCard className="p-6 text-center">
              <History className="w-12 h-12 mx-auto mb-3 text-white/30" />
              <p className="text-white/50">No memories yet. Let's create some together.</p>
            </GlassCard>
          ) : (
            memories.map((memory, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <GlassCard className="p-5">
                  <p className="text-white/80 leading-relaxed">{memory}</p>
                </GlassCard>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// Admin Panel
const AdminPanel = ({ onBack }) => {
  const [auth, setAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      await axios.post(`${API}/admin/login`, { password });
      setAuth(true);
      loadConversations();
    } catch (e) {
      toast.error('Invalid password');
    }
  };

  const loadConversations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/admin/conversations`);
      setConversations(res.data.conversations);
    } catch (e) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  if (!auth) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-sm w-full space-y-4">
          <button onClick={onBack} className="text-white/60 hover:text-white">← Back</button>
          <h2 className="text-2xl font-bold text-white text-center">Admin Panel</h2>
          <GlassInput
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleLogin()}
            placeholder="Password"
            data-testid="admin-password"
          />
          <GlassButton variant="solid" className="w-full" onClick={handleLogin}>
            Login
          </GlassButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <GlassHeader className="flex items-center justify-between">
        <button onClick={onBack} className="text-white/60 hover:text-white">← Back</button>
        <span className="text-white/80 font-medium">Conversations</span>
        <div className="w-12" />
      </GlassHeader>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {loading ? (
            <p className="text-white/50 text-center">Loading...</p>
          ) : conversations.map((conv, idx) => (
            <GlassCard key={idx} className="p-4">
              <p className="text-white/50 text-sm mb-2">Session: {conv.session_id.slice(0, 8)}...</p>
              <div className="space-y-2">
                {conv.messages.slice(0, 5).map((msg, mIdx) => (
                  <div key={mIdx} className={`text-sm ${msg.role === 'user' ? 'text-white/70' : 'text-white/50'}`}>
                    <span className="font-medium">{msg.role}:</span> {msg.content.slice(0, 100)}...
                  </div>
                ))}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
};

// Main App
function AppContent() {
  const [page, setPage] = useState('loading');
  const [menuOpen, setMenuOpen] = useState(false);
  const [userName, setUserName] = useState('');
  const [chatProps, setChatProps] = useState({});

  useEffect(() => {
    const savedName = localStorage.getItem('shadow-user-name');
    if (savedName) {
      setUserName(savedName);
      setPage('home');
    } else {
      setPage('onboarding');
    }

    // Check for admin route
    if (window.location.pathname === '/admin-shadow') {
      setPage('admin');
    }
  }, []);

  const handleNavigate = (newPage, props = {}) => {
    setChatProps(props);
    setPage(newPage);
  };

  const handleBack = () => {
    setPage('home');
    setChatProps({});
  };

  const handleOnboardingComplete = (name) => {
    setUserName(name);
    setPage('home');
  };

  return (
    <AuroraBackground>
      <Toaster position="top-center" richColors />
      
      {/* Menu Button */}
      {page !== 'onboarding' && page !== 'admin' && page !== 'loading' && (
        <button
          onClick={() => setMenuOpen(true)}
          className="fixed top-4 left-4 z-30 p-3 rounded-full bg-white/5 backdrop-blur-md border border-white/10 text-white/70 hover:text-white transition-all"
          data-testid="menu-button"
        >
          <Menu size={20} />
        </button>
      )}

      <SideMenu 
        isOpen={menuOpen} 
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        currentPage={page}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="h-full"
        >
          {page === 'loading' && <div className="min-h-screen" />}
          {page === 'onboarding' && <Onboarding onComplete={handleOnboardingComplete} />}
          {page === 'home' && <HomePage onNavigate={handleNavigate} userName={userName} />}
          {page === 'sad-flow' && <SadFlowPage onBack={handleBack} onNavigate={handleNavigate} />}
          {page === 'chat' && <ChatPage onBack={handleBack} mode="chat" initialMessage={chatProps.initialMessage} />}
          {page === 'share' && <ChatPage onBack={handleBack} mode="share" />}
          {page === 'remind-great' && <FeatureChatPage onBack={handleBack} featureType="great" />}
          {page === 'roast' && <FeatureChatPage onBack={handleBack} featureType="roast" />}
          {page === 'story' && <OurStoryPage onBack={handleBack} />}
          {page === 'breathe' && <BreathePage onBack={handleBack} />}
          {page === 'admin' && <AdminPanel onBack={handleBack} />}
        </motion.div>
      </AnimatePresence>
    </AuroraBackground>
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
