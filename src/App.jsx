import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Calendar, Droplet, Activity, X, Loader2, ChevronRight, ChevronLeft, Info, BookOpen, ChevronUp, Dumbbell, Sparkles, MessageCircle, Send, LogOut, User, ArrowLeft, Mail, Shield, CheckCircle2, History } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

// --- CONFIG ---
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// --- DATA ---
const LIFESTYLE_INFO = {
  Menstrual: { skin: "Skin is sensitive. Hydrate.", workout: "Yoga or walking.", skinIcon: "💧", workoutIcon: "🧘‍♀️" },
  Follicular: { skin: "Collagen rising. Glowing!", workout: "Cardio & HIIT.", skinIcon: "✨", workoutIcon: "🏃‍♀️" },
  Ovulation: { skin: "Oil increases. Cleanse.", workout: "Strength & Power.", skinIcon: "🧼", workoutIcon: "💪" },
  Luteal: { skin: "Pores clog. Salicylic acid.", workout: "Pilates, Light weights.", skinIcon: "🧖‍♀️", workoutIcon: "🤸‍♀️" }
};

const PHASE_INFO = {
  Menstrual: { desc: "Low energy. Rest & recharge.", do: ["Nap", "Warm food", "Stretch"], dont: ["Cardio", "Caffeine", "Skip meals"] },
  Follicular: { desc: "Estrogen rising. Creative peak.", do: ["Socialize", "Projects", "Classes"], dont: ["Overcommit", "Late nights", "Stress"] },
  Ovulation: { desc: "Peak fertility & confidence.", do: ["Dates", "Ask for raise", "HIIT"], dont: ["No sleep", "Dehydration", "Pain"] },
  Luteal: { desc: "Progesterone rising. Slow down.", do: ["Organize", "Journal", "Carbs"], dont: ["Parties", "Criticism", "New projects"] }
};

const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatDateShort = (date) => `${months[date.getMonth()].substring(0, 3)} ${date.getDate()}`;

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')) || null);
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [authView, setAuthView] = useState('welcome');
  const [appView, setAppView] = useState('dashboard');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [activeModal, setActiveModal] = useState(null);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(null);
  const [lastCycleStart, setLastCycleStart] = useState(null);
  const [cycleHistory, setCycleHistory] = useState([]);
  const [editingMode, setEditingMode] = useState('start');
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  const [expandedPhase, setExpandedPhase] = useState(null);
  const [cycleDay, setCycleDay] = useState(1);
  const [phase, setPhase] = useState("Menstrual");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([{ text: "Hi! I'm Luna. Ask me about your period", sender: 'bot' }]);
  const chatEndRef = useRef(null);
  const [isTyping, setIsTyping] = useState(false);

  const processCycleData = (data) => {
    if (data && data.startDate) {
      const start = new Date(data.startDate);
      setLastCycleStart(start);
      setStartDate(start);
      const today = new Date();
      const diff = Math.ceil(Math.abs(today - start) / (1000 * 60 * 60 * 24));
      setCycleDay(diff || 1);
      updatePhase(diff || 1);
    }
    if (data && data.history) setCycleHistory(data.history);
  };

  const updatePhase = (d) => { if (d <= 5) setPhase("Menstrual"); else if (d <= 13) setPhase("Follicular"); else if (d === 14) setPhase("Ovulation"); else setPhase("Luteal"); };

  const getHormoneLevels = (day) => {
    let estrogen = 20; let progesterone = 10;
    if (day <= 5) { estrogen = 20; progesterone = 10; }
    else if (day <= 13) { estrogen = 30 + ((day - 5) * 8); progesterone = 10; }
    else if (day === 14) { estrogen = 100; progesterone = 20; }
    else if (day <= 28) { estrogen = 60; if (day <= 21) progesterone = 30 + ((day - 14) * 10); else progesterone = 100 - ((day - 21) * 12); }
    return { estrogen, progesterone };
  };
  const hormones = getHormoneLevels(cycleDay);

  const handleAuth = async (e) => {
    e.preventDefault();

    // --- NAME VALIDATION FEATURE ---
    if (authView === 'register') {
      const nameRegex = /^[A-Za-z\s]+$/;
      if (!nameRegex.test(authForm.name)) {
        toast.error("Name should only contain letters! ✨");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = authView === 'login' ? '/api/login' : '/api/register';
      const response = await axios.post(`${API_BASE}${endpoint}`, authForm);

      if (authView === 'login') {
        const { token: receivedToken, user: receivedUser } = response.data;
        localStorage.setItem('token', receivedToken);
        localStorage.setItem('user', JSON.stringify(receivedUser));
        setToken(receivedToken);
        setUser(receivedUser);

        setPageLoading(true);
        const cycleRes = await axios.get(`${API_BASE}/api/get-cycle`, {
          headers: { Authorization: receivedToken }
        });
        if (cycleRes.data) processCycleData(cycleRes.data);

        setTimeout(() => setPageLoading(false), 1200);
        setAppView('dashboard');
        toast.success(`Welcome back, ${receivedUser.name}! 🌸`);
      } else {
        toast.success("Account created! Please log in.");
        setAuthView('login');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleChatSend = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMessage = chatInput;
    setMessages(prev => [...prev, { text: userMessage, sender: 'user' }]);
    setChatInput("");
    setIsTyping(true);
    try {
      const response = await axios.post(`${API_BASE}/api/chat`, { message: userMessage });
      setMessages(prev => [...prev, { text: response.data.reply, sender: 'bot' }]);
    } catch (error) {
      if (error.response?.status === 429 || error.message?.includes('429')) {
        setMessages(prev => [...prev, { text: "I'm receiving too many requests right now! Please wait about 60 seconds so I can recharge. ⏳", sender: 'bot' }]);
      } else {
        setMessages(prev => [...prev, { text: "I'm having a little trouble connecting. Please check your internet or try again in a moment! 🔌", sender: 'bot' }]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setShowLogoutConfirm(false);
    setAppView('dashboard');
    setAuthView('welcome');
    setLastCycleStart(null);
    setCycleHistory([]);
    setCycleDay(1);
    setPhase("Menstrual");
    toast.success("Logged out safely");
  };

  useEffect(() => {
    if (!token) return;
    const fetchCycleData = async () => {
      setPageLoading(true);
      try {
        const response = await axios.get(`${API_BASE}/api/get-cycle`, {
          headers: { Authorization: token }
        });
        if (response.data) processCycleData(response.data);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setTimeout(() => setPageLoading(false), 800);
      }
    };
    fetchCycleData();
  }, [token]);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    const savingToast = toast.loading("Saving your cycle...");
    try {
      await axios.post(`${API_BASE}/api/add-cycle`,
        { startDate: startDate.toISOString().split('T')[0], endDate: endDate ? endDate.toISOString().split('T')[0] : null },
        { headers: { Authorization: token } }
      );

      const res = await axios.get(`${API_BASE}/api/get-cycle`, { headers: { Authorization: token } });
      if (res.data) processCycleData(res.data);

      setActiveModal(null);
      toast.success("Cycle updated successfully! ✨", { id: savingToast });
    } catch (error) {
      toast.error("Failed to save data", { id: savingToast });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);
  const getPhaseDates = (b, s, e) => { if (!b) return "..."; const st = new Date(b); st.setDate(b.getDate() + (s - 1)); const en = new Date(b); en.setDate(b.getDate() + (e - 1)); return `${formatDateShort(st)} - ${formatDateShort(en)}`; };

  const renderCalendar = (mode) => {
    const dInM = getDaysInMonth(viewYear, viewMonth); const fDay = getFirstDayOfMonth(viewYear, viewMonth);
    const blanks = Array(fDay).fill(null); const days = Array.from({ length: dInM }, (_, i) => i + 1);
    let pStart = null; let pEnd = null;
    if (mode === 'prediction' && lastCycleStart) { const n = new Date(lastCycleStart); n.setDate(n.getDate() + 28); pStart = n; const ne = new Date(n); ne.setDate(n.getDate() + 4); pEnd = ne; }
    return (
      <div className="grid grid-cols-7 gap-2 mt-4">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => <div key={d} className="text-center text-xs font-bold text-slate-400 mb-2">{d}</div>)}
        {blanks.map((_, i) => <div key={`b-${i}`} />)}
        {days.map(d => {
          const curr = new Date(viewYear, viewMonth, d); let style = "text-slate-600 hover:bg-rose-50";
          if (mode === 'log') { const isS = startDate.getDate() === d && startDate.getMonth() === viewMonth; const isE = endDate && endDate.getDate() === d && endDate.getMonth() === viewMonth; if ((editingMode === 'start' && isS) || (editingMode === 'end' && isE)) style = "bg-brand-primary text-white shadow-lg shadow-brand-primary/40 scale-110"; }
          else if (mode === 'prediction' && pStart) { if (curr >= pStart && curr <= pEnd) style = "border-2 border-brand-primary text-brand-primary font-bold"; }
          return <button key={d} type="button" onClick={() => mode === 'log' && (editingMode === 'start' ? setStartDate(curr) : setEndDate(curr))} className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300 ${style}`}>{d}</button>;
        })}
      </div>
    );
  };

  const glassCard = "bg-white/60 backdrop-blur-xl border-t border-l border-white/80 border-b border-r border-rose-200/50 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] rounded-[2.5rem]";
  const button3D = "bg-gradient-to-br from-brand-primary to-rose-600 text-white shadow-[0_10px_20px_-5px_rgba(225,29,72,0.4)] border-t border-white/20 active:translate-y-1 active:shadow-sm transition-all duration-300";
  const buttonSec3D = "bg-white text-brand-primary shadow-[0_10px_20px_-5px_rgba(0,0,0,0.05)] border border-white hover:bg-rose-50 active:translate-y-1 transition-all duration-300";

  const LoadingOverlay = () => (
    <div className="fixed inset-0 z-[1000] bg-[#fdf2f4] flex flex-col items-center justify-center animate-[fadeIn_0.3s_ease-in]">
      <div className="relative">
        <div className="w-24 h-24 bg-white rounded-full shadow-[0_10px_40px_rgba(225,29,72,0.2)] flex items-center justify-center animate-bounce">
          <Droplet size={48} className="text-brand-primary fill-brand-primary" />
        </div>
        <div className="absolute inset-0 w-24 h-24 border-4 border-rose-100 border-t-brand-primary rounded-full animate-spin"></div>
      </div>
      <div className="mt-8 text-center">
        <h2 className="text-2xl font-bold text-slate-800">LunaLoop</h2>
        <p className="text-slate-500 font-medium animate-pulse mt-2">Syncing with your body...</p>
      </div>
      <div className="absolute bottom-10 flex gap-2">
        <div className="w-2 h-2 bg-rose-300 rounded-full animate-[bounce_1s_infinite_0.1s]"></div>
        <div className="w-2 h-2 bg-rose-400 rounded-full animate-[bounce_1s_infinite_0.2s]"></div>
        <div className="w-2 h-2 bg-rose-500 rounded-full animate-[bounce_1s_infinite_0.3s]"></div>
      </div>
    </div>
  );

  if (!token) {
    return (
      <div className="min-h-screen bg-[#fdf2f4] relative overflow-hidden flex items-center justify-center p-4 selection:bg-rose-200">
        <Toaster position="top-center" reverseOrder={false} />
        {pageLoading && <LoadingOverlay />}
        <div className="absolute top-[-10%] right-[-5%] w-[40vw] h-[40vw] rounded-full bg-gradient-to-br from-rose-300 to-indigo-200 opacity-40 blur-[80px] animate-[pulse_6s_infinite]"></div>
        <div className="absolute bottom-[-10%] left-[-5%] w-[35vw] h-[35vw] rounded-full bg-gradient-to-tr from-orange-200 to-rose-200 opacity-40 blur-[80px] animate-[bounce_8s_infinite]"></div>
        <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 md:gap-20 items-center relative z-10">
          <div className="hidden md:block space-y-8 animate-[fadeIn_0.8s_ease-out]">
            <h1 className="text-7xl font-bold text-slate-800 leading-tight drop-shadow-sm">Sync with <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-orange-500">your body.</span></h1>
            <p className="text-lg text-slate-600 leading-relaxed max-w-md font-medium">An intelligent experience for your cycle, hormones, and lifestyle.</p>
          </div>
          <div className={`w-full max-w-md mx-auto ${glassCard} p-10 relative transform hover:scale-[1.01] transition-transform duration-500`}>
            {authView === 'welcome' && (
              <div className="text-center space-y-8 py-4">
                <h2 className="text-3xl font-bold text-slate-800">Welcome</h2>
                <div className="space-y-4">
                  <button onClick={() => setAuthView('login')} className={`w-full py-4 rounded-2xl font-bold text-lg ${button3D}`}>Log In</button>
                  <button onClick={() => setAuthView('register')} className={`w-full py-4 rounded-2xl font-bold text-lg ${buttonSec3D}`}>Create Account</button>
                </div>
              </div>
            )}
            {(authView === 'login' || authView === 'register') && (
              <div className="animate-[fadeIn_0.3s]">
                <button onClick={() => setAuthView('welcome')} className="text-slate-400 hover:text-brand-primary flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-6 transition-colors"><ArrowLeft size={14} /> Back</button>
                <h2 className="text-3xl font-bold text-slate-800 mb-6">{authView === 'login' ? 'Sign In' : 'Join Us'}</h2>
                <form onSubmit={handleAuth} className="space-y-5">
                  {authView === 'register' && (
                    <div className="group bg-white/50 rounded-2xl px-5 py-3 border border-white shadow-[inset_2px_2px_5px_rgba(0,0,0,0.03)] focus-within:bg-white focus-within:shadow-md transition-all">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Name</label>
                      <input type="text" placeholder="Riya" className="w-full bg-transparent outline-none text-slate-800 font-bold placeholder:text-slate-300" value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} required />
                    </div>
                  )}
                  <div className="group bg-white/50 rounded-2xl px-5 py-3 border border-white shadow-[inset_2px_2px_5px_rgba(0,0,0,0.03)] focus-within:bg-white focus-within:shadow-md transition-all">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Email</label>
                    <input type="email" placeholder="riya@example.com" className="w-full bg-transparent outline-none text-slate-800 font-bold placeholder:text-slate-300" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} required />
                  </div>
                  <div className="group bg-white/50 rounded-2xl px-5 py-3 border border-white shadow-[inset_2px_2px_5px_rgba(0,0,0,0.03)] focus-within:bg-white focus-within:shadow-md transition-all">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Password</label>
                    <input type="password" placeholder="••••••••" className="w-full bg-transparent outline-none text-slate-800 font-bold placeholder:text-slate-300" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} required />
                  </div>
                  <button type="submit" disabled={loading} className={`w-full py-4 rounded-2xl font-bold text-lg mt-4 ${button3D}`}>
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : (authView === 'login' ? "Access Dashboard" : "Start Tracking")}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-8 overflow-hidden bg-[#fdf2f4] text-slate-800 relative">
      <Toaster position="top-center" reverseOrder={false} />
      {pageLoading && <LoadingOverlay />}
      <nav className="w-full max-w-6xl flex justify-between items-center mb-8 px-2 relative z-10">
        <h1 className="text-2xl font-bold text-brand-primary drop-shadow-sm">LunaLoop<span className="text-slate-800">.</span></h1>
        <button onClick={() => setAppView(appView === 'dashboard' ? 'profile' : 'dashboard')} className="p-2 bg-white/80 hover:bg-white rounded-full text-slate-600 shadow-sm border border-white transition-all flex items-center gap-2 px-4 backdrop-blur-sm">
          {appView === 'dashboard' ? <><User size={18} /> <span className="text-xs font-bold hidden sm:inline">Profile</span></> : <><ArrowLeft size={18} /> <span className="text-xs font-bold hidden sm:inline">Back</span></>}
        </button>
      </nav>

      <main className="w-full max-w-6xl h-[85vh] md:h-auto overflow-y-auto no-scrollbar pb-24 relative z-10">
        {appView === 'profile' && (
          <div className="flex flex-col items-center gap-6 animate-[fadeIn_0.3s_ease-out]">
            <div className={`${glassCard} w-full max-w-md p-10 text-center`}>
              <div className="w-28 h-28 bg-gradient-to-br from-rose-100 to-indigo-100 rounded-full mx-auto mb-6 flex items-center justify-center text-5xl border-4 border-white shadow-inner">👩</div>
              <h2 className="text-3xl font-bold text-slate-800 mb-1">{user?.name}</h2>
              <p className="text-slate-500 text-sm mb-8 flex items-center justify-center gap-2"><Mail size={14} /> {user?.email}</p>
              <button onClick={() => setShowLogoutConfirm(true)} className="w-full py-4 bg-slate-100 hover:bg-rose-50 text-slate-600 font-bold rounded-2xl transition-all flex justify-center items-center gap-2 shadow-sm border border-white"><LogOut size={18} /> Log Out</button>
            </div>

            <div className={`${glassCard} w-full max-w-md p-8`}>
              <div className="flex items-center gap-2 mb-6">
                <History className="text-brand-primary" size={20} />
                <h3 className="font-bold text-slate-800 text-lg">Cycle History</h3>
              </div>
              <div className="space-y-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                {cycleHistory.length > 0 ? (
                  cycleHistory.map((item, index) => (
                    <div key={index} className="bg-white/80 p-4 rounded-2xl border border-white flex justify-between items-center shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center"><Calendar size={18} className="text-brand-primary" /></div>
                        <div>
                          <p className="text-sm font-bold text-slate-700">Period Date</p>
                          <p className="text-xs text-slate-500">{new Date(item.startDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-slate-400 text-sm py-4">No history logged yet. ✨</p>
                )}
              </div>
            </div>
          </div>
        )}

        {appView === 'dashboard' && (
          <div className="flex flex-col md:grid md:grid-cols-12 md:gap-10 gap-6 animate-[fadeIn_0.3s_ease-out]">
            <div className={`md:col-span-5 ${glassCard} p-8 text-center relative overflow-hidden flex flex-col justify-center min-h-[500px]`}>
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-primary to-orange-400"></div>
              <div className="flex justify-center mb-8 mt-4">
                <div className="relative w-52 aspect-square rounded-full border-8 border-white bg-[#fff5f6] shadow-[inset_0_10px_20px_rgba(0,0,0,0.05),0_20px_40px_rgba(225,29,72,0.15)] flex flex-col justify-center items-center animate-pulse-warm">
                  <span className="text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-brand-primary to-rose-400 mb-1 leading-none">{cycleDay}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em]">Day</span>
                </div>
              </div>
              <h2 className="text-4xl font-bold text-slate-800 mb-2">{phase}</h2>
              <button onClick={() => setActiveModal('details')} className="text-brand-primary text-sm font-bold hover:underline flex items-center justify-center gap-1 mx-auto mt-2 mb-8">View Details <ChevronRight size={14} /></button>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setActiveModal('log')} className={`col-span-1 py-4 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 ${button3D}`}><Droplet className="w-5 h-5" /><span className="text-xs">Log</span></button>
                <button onClick={() => setActiveModal('prediction')} className={`col-span-1 py-4 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 ${buttonSec3D}`}><Calendar className="w-5 h-5" /><span className="text-xs">Calendar</span></button>
              </div>
            </div>

            <div className="md:col-span-7 space-y-6">
              <div className={`${glassCard} p-8`}>
                <h3 className="text-sm font-bold flex gap-2 text-slate-700 mb-6"><Activity className="w-4 text-brand-primary" /> Hormone Levels</h3>
                <div className="flex gap-8 h-48 px-4 items-end">
                  <div className="w-1/2 h-full flex flex-col items-center gap-3"><span className="text-xs font-bold text-brand-primary">{Math.round(hormones.estrogen)}%</span><div className="w-full bg-slate-100 rounded-2xl flex-1 flex items-end p-1 shadow-inner"><div style={{ height: `${hormones.estrogen}%` }} className="w-full bg-gradient-to-t from-brand-primary to-rose-300 rounded-xl"></div></div><span className="text-[10px] font-bold text-slate-400 uppercase">Estrogen</span></div>
                  <div className="w-1/2 h-full flex flex-col items-center gap-3"><span className="text-xs font-bold text-indigo-600">{Math.round(hormones.progesterone)}%</span><div className="w-full bg-slate-100 rounded-2xl flex-1 flex items-end p-1 shadow-inner"><div style={{ height: `${hormones.progesterone}%` }} className="w-full bg-gradient-to-t from-indigo-600 to-indigo-300 rounded-xl"></div></div><span className="text-[10px] font-bold text-slate-400 uppercase">Progesterone</span></div>
                </div>
              </div>
              <div className={`${glassCard} p-8`}>
                <h3 className="text-sm font-bold mb-6 flex gap-2 text-slate-700"><Sparkles className="w-4 text-yellow-500" /> Daily Insights</h3>
                <div className="space-y-4">
                  <div className="flex gap-5 p-5 bg-white rounded-2xl border border-white shadow-sm"><div className="text-3xl">{LIFESTYLE_INFO[phase]?.skinIcon}</div><div><h4 className="text-xs font-bold text-brand-primary uppercase mb-1">Skincare</h4><p className="text-sm text-slate-600 font-medium">{LIFESTYLE_INFO[phase]?.skin}</p></div></div>
                  <div className="flex gap-5 p-5 bg-white rounded-2xl border border-white shadow-sm"><div className="text-3xl">{LIFESTYLE_INFO[phase]?.workoutIcon}</div><div><h4 className="text-xs font-bold text-indigo-500 uppercase mb-1">Workout</h4><p className="text-sm text-slate-600 font-medium">{LIFESTYLE_INFO[phase]?.workout}</p></div></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-[fadeIn_0.2s_ease-out]">
          <div className={`${glassCard} w-full max-w-sm p-8 text-center shadow-2xl scale-100 border-2 border-white`}>
            <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <LogOut size={32} className="text-brand-primary" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Logout?</h3>
            <p className="text-slate-500 mb-8 font-medium">Are you sure you want to end your session, {user?.name}?</p>
            <div className="flex flex-col gap-3">
              <button onClick={logout} className={`w-full py-4 rounded-2xl font-bold text-lg ${button3D}`}>Yes, Log Out</button>
              <button onClick={() => setShowLogoutConfirm(false)} className={`w-full py-4 rounded-2xl font-bold text-lg ${buttonSec3D}`}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* CHATBOT */}
      {appView === 'dashboard' && !isChatOpen && <div className="fixed bottom-24 right-6 md:right-10 z-40 animate-bounce cursor-pointer" onClick={() => setIsChatOpen(true)}><div className="bg-white text-brand-primary text-xs font-bold py-2 px-4 rounded-full shadow-lg border border-rose-100">✨ Ask Luna!</div></div>}
      {appView === 'dashboard' && <button onClick={() => setIsChatOpen(!isChatOpen)} className={`fixed bottom-6 right-6 md:bottom-10 md:right-10 p-4 rounded-full flex justify-center items-center z-50 ${button3D}`}>{isChatOpen ? <X size={24} /> : <MessageCircle size={28} />}</button>}

      {isChatOpen && (
        <div className="fixed bottom-24 right-6 md:bottom-28 md:right-10 w-80 md:w-96 h-[500px] bg-white/90 backdrop-blur-xl rounded-[2rem] shadow-2xl border border-white/50 flex flex-col overflow-hidden z-40">
          <div className="bg-gradient-to-r from-brand-primary to-rose-500 p-4 flex items-center gap-3 text-white"><Sparkles className="w-5 h-5" /><h3 className="font-bold text-sm">Luna AI</h3></div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white/50">{messages.map((m, i) => <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] p-3 text-sm rounded-2xl shadow-sm ${m.sender === 'user' ? 'bg-brand-primary text-white rounded-tr-none' : 'bg-white text-slate-600'}`}>{m.text}</div></div>)}{isTyping && <div className="text-xs italic text-slate-400 ml-4">Luna is typing...</div>}<div ref={chatEndRef} /></div>
          <form onSubmit={handleChatSend} className="p-3 bg-white border-t border-slate-100 flex gap-2"><input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type a symptom..." className="flex-1 bg-slate-100 rounded-xl px-4 text-sm outline-none" /><button type="submit" className="p-3 bg-brand-primary text-white rounded-xl shadow-md"><Send size={18} /></button></form>
        </div>
      )}

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 backdrop-blur-sm p-4 animate-[fadeIn_0.2s_ease-out]">
          <div className={`${glassCard} w-full max-w-sm p-8 max-h-[85vh] overflow-y-auto no-scrollbar`}>
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-transparent z-10 border-b border-slate-100 pb-4"><h3 className="text-xl font-bold text-slate-800">{activeModal === 'log' ? 'Log Period' : activeModal === 'prediction' ? 'Upcoming' : 'Cycle Details'}</h3><button onClick={() => setActiveModal(null)} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200 text-slate-500"><X size={20} /></button></div>
            {activeModal === 'details' && <div className="space-y-4">{Object.keys(PHASE_INFO).map(p => { let start = 1, end = 5; if (p === 'Follicular') { start = 6; end = 13 } if (p === 'Ovulation') { start = 14; end = 16 } if (p === 'Luteal') { start = 17; end = 28 } return <div key={p} className={`rounded-2xl border transition-all ${expandedPhase === p ? 'bg-rose-50 border-rose-200 shadow-sm' : 'bg-white border-slate-100'}`}><div className="p-4 flex justify-between items-center cursor-pointer" onClick={() => setExpandedPhase(expandedPhase === p ? null : p)}><div><h4 className="font-bold text-slate-700">{p}</h4><p className="text-xs text-slate-500">{getPhaseDates(lastCycleStart, start, end)}</p></div><button className="p-2 bg-white rounded-full text-brand-primary shadow-sm">{expandedPhase === p ? <ChevronUp size={16} /> : <BookOpen size={16} />}</button></div>{expandedPhase === p && <div className="p-4 pt-0 text-sm border-t border-rose-100/50"><p className="mb-3 italic text-brand-primary/80 font-medium">"{PHASE_INFO[p].desc}"</p><div className="grid grid-cols-2 gap-4"><div className="bg-white p-3 rounded-xl border border-white shadow-sm"><span className="text-green-600 font-bold text-xs uppercase block mb-1">Do</span><ul className="space-y-1 text-xs text-slate-600">{PHASE_INFO[p].do.map(i => <li key={i}>• {i}</li>)}</ul></div><div className="bg-white p-3 rounded-xl border border-white shadow-sm"><span className="text-red-500 font-bold text-xs uppercase block mb-1">Don't</span><ul className="space-y-1 text-xs text-slate-600">{PHASE_INFO[p].dont.map(i => <li key={i}>• {i}</li>)}</ul></div></div></div>}</div> })}</div>}
            {(activeModal === 'log' || activeModal === 'prediction') && <div>
              {activeModal === 'prediction' && <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl mb-6 flex gap-3"><Info className="w-5 text-brand-primary" /><p className="text-xs text-slate-600">Next period predicted in <span className="font-bold text-brand-primary">28 days</span>.</p></div>}
              {activeModal === 'log' && <div className="flex p-1 bg-slate-100 rounded-xl mb-6"><button onClick={() => setEditingMode('start')} className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${editingMode === 'start' ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-400'}`}>Start</button><button onClick={() => endDate && setEditingMode('end')} className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${editingMode === 'end' ? 'bg-white text-brand-primary shadow-sm' : 'text-slate-400'} ${!endDate && 'opacity-50'}`}>End</button></div>}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 mb-6 shadow-sm"><div className="flex justify-between items-center mb-4"><button onClick={() => viewMonth === 0 ? (setViewMonth(11), setViewYear(viewYear - 1)) : setViewMonth(viewMonth - 1)}><ChevronLeft size={18} className="text-slate-400" /></button><span className="font-bold text-sm text-slate-700">{months[viewMonth]} {viewYear}</span><button onClick={() => viewMonth === 11 ? (setViewMonth(0), setViewYear(viewYear + 1)) : setViewMonth(viewMonth + 1)}><ChevronRight size={18} className="text-slate-400" /></button></div>{renderCalendar(activeModal)}</div>
              {activeModal === 'log' && <><div className="mb-6"><label className="text-xs font-bold uppercase mb-2 block text-slate-400">Did it end?</label><div className="flex gap-2"><button onClick={() => { if (!endDate) { setEndDate(new Date()); setEditingMode('end') } else { setEndDate(null); setEditingMode('start') } }} className={`flex-1 py-3 text-sm rounded-xl border font-bold ${!endDate ? 'bg-brand-primary text-white border-brand-primary shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}>Not yet</button><button onClick={() => { if (endDate) { setEndDate(null); setEditingMode('start') } else { setEndDate(new Date()); setEditingMode('end') } }} className={`flex-1 py-3 text-sm rounded-xl border font-bold ${endDate ? 'bg-brand-primary text-white border-brand-primary shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}>Yes, ended</button></div></div><button onClick={handleSave} disabled={loading} className={`w-full py-4 rounded-2xl font-bold text-lg ${button3D}`}>{loading ? <Loader2 className="animate-spin mx-auto" /> : "Save Cycle"}</button></>}
            </div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;