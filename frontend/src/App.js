import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MessageCircleHeart, CloudRain, Sun, Sparkles, History, Send } from 'lucide-react';
import { Toaster, toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TypingIndicator = () => (
  <div className="flex items-center gap-2 px-5 py-3 rounded-2xl rounded-tl-sm bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-500/10 backdrop-blur-md max-w-[85%]">
    <div className="typing-indicator flex gap-1">
      <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
      <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
      <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
    </div>
  </div>
);

const ChatBubble = ({ message, isUser }) => (
  <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`} data-testid={isUser ? 'user-message-bubble' : 'shadow-message-bubble'}>
    <div className={isUser 
      ? "bg-slate-800 text-slate-100 rounded-2xl rounded-tr-sm px-5 py-3 max-w-[85%] shadow-md"
      : "bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-500/10 text-indigo-50 rounded-2xl rounded-tl-sm px-5 py-3 max-w-[85%] shadow-sm backdrop-blur-md"
    }>
      <p className="text-base leading-relaxed whitespace-pre-wrap">{message}</p>
    </div>
  </div>
);

const FeatureCard = ({ icon: Icon, title, onClick, gradient = false }) => (
  <div 
    onClick={onClick}
    data-testid={`feature-card-${title.toLowerCase().replace(/\s+/g, '-')}`}
    className={`group relative overflow-hidden ${
      gradient 
        ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40'
        : 'bg-slate-900/40 border border-slate-800/60 hover:border-slate-700 hover:bg-slate-800/60'
    } hover:-translate-y-0.5 transition-all duration-300 rounded-3xl p-6 cursor-pointer`}
  >
    <div className="flex flex-col items-center text-center gap-3">
      <Icon className={`w-8 h-8 ${gradient ? 'text-white' : 'text-purple-400'}`} />
      <h3 className={`font-heading font-bold text-lg ${gradient ? 'text-white' : 'text-slate-200'}`}>{title}</h3>
    </div>
  </div>
);

const HomePage = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-[#020617] flex flex-col" data-testid="home-page">
      <div className="flex-1 overflow-y-auto px-6 py-8 pb-24">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-12 mt-8">
            <div className="mb-6 flex justify-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-[0_0_30px_-5px_rgba(192,132,252,0.5)] animate-pulse-slow" data-testid="shadow-avatar">
                <MessageCircleHeart className="w-12 h-12 text-white" />
              </div>
            </div>
            <h1 className="font-heading font-bold text-4xl md:text-5xl text-slate-50 mb-3">Shadow</h1>
            <p className="text-slate-400 text-base">Your emotional best friend</p>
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

          {/* Chat Button */}
          <button 
            onClick={() => onNavigate('chat')}
            data-testid="start-chat-button"
            className="w-full bg-slate-100 text-slate-900 hover:bg-white hover:scale-105 transition-all duration-300 shadow-lg rounded-full font-bold py-4 px-8 text-lg"
          >
            Start Chatting
          </button>

          {/* Our Story Button */}
          <button 
            onClick={() => onNavigate('story')}
            data-testid="our-story-button"
            className="w-full mt-4 bg-slate-800/50 text-slate-200 hover:bg-slate-700/50 border border-slate-700 hover:border-slate-600 transition-all rounded-full px-6 py-3"
          >
            <History className="inline w-5 h-5 mr-2" />
            Our Story
          </button>
        </div>
      </div>
    </div>
  );
};

const SadFlowPage = ({ onBack }) => {
  const [step, setStep] = useState('choose');
  const [choice, setChoice] = useState(null);
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChoice = async (selectedChoice) => {
    setChoice(selectedChoice);
    setStep('input');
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
      setStep('response');
    } catch (error) {
      console.error('Sad flow error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col" data-testid="sad-flow-page">
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-md mx-auto">
          <button 
            onClick={onBack}
            data-testid="back-button"
            className="text-slate-400 hover:text-slate-100 mb-6 transition-colors"
          >
            ← Back
          </button>

          {step === 'choose' && (
            <div data-testid="sad-flow-choice-step">
              <h2 className="font-heading font-bold text-3xl text-slate-50 mb-6 text-center">I'm here for you</h2>
              <p className="text-slate-400 text-center mb-8">How would you like me to be here?</p>
              
              <div className="space-y-4">
                <div 
                  onClick={() => handleChoice('talk')}
                  data-testid="sad-choice-talk"
                  className="flex flex-col items-center justify-center rounded-3xl bg-slate-800/30 border border-slate-700/30 hover:bg-slate-800/60 hover:border-purple-500/30 transition-all duration-300 p-8 cursor-pointer group"
                >
                  <MessageCircleHeart className="w-12 h-12 text-purple-400 mb-4 group-hover:scale-110 transition-transform" />
                  <h3 className="font-heading font-bold text-xl text-slate-50 mb-2">I want to talk about it</h3>
                  <p className="text-slate-400 text-sm text-center">Let's explore what you're feeling together</p>
                </div>

                <div 
                  onClick={() => handleChoice('hold')}
                  data-testid="sad-choice-hold"
                  className="flex flex-col items-center justify-center rounded-3xl bg-slate-800/30 border border-slate-700/30 hover:bg-slate-800/60 hover:border-purple-500/30 transition-all duration-300 p-8 cursor-pointer group"
                >
                  <CloudRain className="w-12 h-12 text-pink-400 mb-4 group-hover:scale-110 transition-transform" />
                  <h3 className="font-heading font-bold text-xl text-slate-50 mb-2">Just hold me</h3>
                  <p className="text-slate-400 text-sm text-center">Pure comfort, no questions asked</p>
                </div>
              </div>
            </div>
          )}

          {step === 'input' && choice === 'talk' && (
            <div data-testid="sad-flow-input-step">
              <h2 className="font-heading font-bold text-3xl text-slate-50 mb-6 text-center">Tell me what's going on</h2>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share as much or as little as you want..."
                data-testid="sad-talk-input"
                className="w-full h-40 bg-slate-900/80 border border-slate-700 focus:ring-1 focus:ring-purple-500/50 focus:border-purple-500/50 placeholder:text-slate-600 text-slate-200 rounded-2xl py-4 px-6 resize-none mb-4"
              />
              <button 
                onClick={handleSubmit}
                disabled={loading}
                data-testid="sad-flow-submit"
                className="w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all duration-300 rounded-2xl py-4 font-bold disabled:opacity-50"
              >
                {loading ? 'Shadow is listening...' : 'Send'}
              </button>
            </div>
          )}

          {step === 'input' && choice === 'hold' && (
            <div data-testid="sad-flow-hold-step">
              <h2 className="font-heading font-bold text-3xl text-slate-50 mb-6 text-center">Holding you close</h2>
              <button 
                onClick={handleSubmit}
                disabled={loading}
                data-testid="sad-flow-hold-submit"
                className="w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 transition-all duration-300 rounded-2xl py-4 font-bold disabled:opacity-50"
              >
                {loading ? '...' : 'I need comfort'}
              </button>
            </div>
          )}

          {step === 'response' && (
            <div data-testid="sad-flow-response">
              <div className="bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-500/10 rounded-3xl p-6 mb-6 backdrop-blur-md">
                <p className="text-indigo-50 text-base leading-relaxed whitespace-pre-wrap">{response}</p>
              </div>
              <button 
                onClick={onBack}
                data-testid="sad-flow-done"
                className="w-full bg-slate-100 text-slate-900 hover:bg-white hover:scale-105 transition-all duration-300 shadow-lg rounded-full font-bold py-4"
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

const ChatPage = ({ onBack, mode = 'chat', initialPrompt = null }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    if (initialPrompt) {
      handleSend(initialPrompt);
    }
  }, []);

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
      
      setMessages(prev => [...prev, { role: 'shadow', content: res.data.response }]);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    if (mode === 'share') return "Let's hear it! 👀";
    return 'Chat with Shadow';
  };

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col" data-testid="chat-page">
      <div className="bg-slate-900/80 backdrop-blur-2xl border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <button 
          onClick={onBack}
          data-testid="chat-back-button"
          className="text-slate-400 hover:text-slate-100 transition-colors"
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl text-slate-50">{getTitle()}</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6" data-testid="chat-messages">
        <div className="max-w-2xl mx-auto">
          {messages.length === 0 && !loading && (
            <div className="text-center text-slate-400 mt-20">
              <MessageCircleHeart className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>{mode === 'share' ? 'Spill the tea! I\'m all ears 🎉' : 'Start a conversation...'}</p>
            </div>
          )}
          
          {messages.map((msg, idx) => (
            <ChatBubble key={idx} message={msg.content} isUser={msg.role === 'user'} />
          ))}
          
          {loading && <TypingIndicator />}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="bg-slate-900/80 backdrop-blur-2xl border-t border-white/10 px-6 py-4">
        <div className="max-w-2xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={mode === 'share' ? "What happened?! Tell me everything!" : "Type your message..."}
            data-testid="chat-input"
            className="flex-1 bg-slate-900/80 border-0 focus:ring-1 focus:ring-purple-500/50 placeholder:text-slate-600 text-slate-200 rounded-full py-4 px-6 shadow-inner"
          />
          <button 
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            data-testid="chat-send-button"
            className="bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-full p-4 hover:scale-110 transition-transform disabled:opacity-50 disabled:hover:scale-100"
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
    <div className="min-h-screen bg-[#020617] flex flex-col" data-testid="our-story-page">
      <div className="bg-slate-900/80 backdrop-blur-2xl border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <button 
          onClick={onBack}
          data-testid="story-back-button"
          className="text-slate-400 hover:text-slate-100 transition-colors"
        >
          ← Back
        </button>
        <h2 className="font-heading font-bold text-xl text-slate-50">Our Story</h2>
        <div className="w-8"></div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-md mx-auto">
          {loading ? (
            <div className="text-center text-slate-400 mt-20">Loading memories...</div>
          ) : memories.length === 0 ? (
            <div className="text-center text-slate-400 mt-20">
              <History className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No memories yet. Let's create some together.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {memories.map((memory, idx) => (
                <div 
                  key={idx}
                  data-testid={`memory-${idx}`}
                  className="bg-slate-900/40 border border-slate-800/60 rounded-3xl p-6 backdrop-blur-sm"
                >
                  <p className="text-slate-200 leading-relaxed">{memory}</p>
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

function App() {
  const [currentPage, setCurrentPage] = useState('home');

  const handleNavigate = (page) => {
    setCurrentPage(page);
  };

  const handleBack = () => {
    setCurrentPage('home');
  };

  const handleRemindGreat = async () => {
    try {
      const res = await axios.get(`${API}/remind-great`);
      toast.success(res.data.response, { duration: 10000 });
    } catch (error) {
      console.error('Remind great error:', error);
      toast.error('Something went wrong');
    }
  };

  const handleRoast = async () => {
    try {
      const res = await axios.get(`${API}/roast`);
      toast.success(res.data.response, { duration: 10000 });
    } catch (error) {
      console.error('Roast error:', error);
      toast.error('Something went wrong');
    }
  };

  useEffect(() => {
    if (currentPage === 'remind-great') {
      handleRemindGreat();
      setTimeout(() => setCurrentPage('home'), 500);
    } else if (currentPage === 'roast') {
      handleRoast();
      setTimeout(() => setCurrentPage('home'), 500);
    }
  }, [currentPage]);

  // Check for admin route
  useEffect(() => {
    if (window.location.pathname === '/admin-shadow') {
      setCurrentPage('admin');
    }
  }, []);

  return (
    <div className="App">
      <Toaster position="top-center" richColors />
      
      {currentPage === 'home' && <HomePage onNavigate={handleNavigate} />}
      {currentPage === 'sad-flow' && <SadFlowPage onBack={handleBack} />}
      {currentPage === 'chat' && <ChatPage onBack={handleBack} mode="chat" />}
      {currentPage === 'share' && <ChatPage onBack={handleBack} mode="share" initialPrompt="Ooh, spill it! What happened?! 👀" />}
      {currentPage === 'story' && <OurStoryPage onBack={handleBack} />}
      {currentPage === 'admin' && <AdminPanel onBack={handleBack} />}
    </div>
  );
}

export default App;