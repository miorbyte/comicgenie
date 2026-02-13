
import React, { useState, useEffect } from 'react';
import { Comic, GenerationStatus, GenerationProgress } from './types';
import { generateComicPlan, generatePanelImage, generateWorldReference } from './services/geminiService';
import PanelComponent from './components/PanelComponent';

const STYLE_PRESETS = [
  "Modern Marvel/DC",
  "Classic Silver Age",
  "Manga / Anime",
  "Cyberpunk Noir",
  "Gritty Sin City Style",
  "Watercolor Fantasy",
  "1950s Saturday Morning Cartoon",
  "Dark Horror Sketch"
];

interface User {
  name: string;
  email: string;
  photo: string;
}

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('genie_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [idea, setIdea] = useState("");
  const [pageCount, setPageCount] = useState(1);
  const [panelsPerPage, setPanelsPerPage] = useState(4);
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0]);
  const [comic, setComic] = useState<Comic | null>(null);
  const [credits, setCredits] = useState<number>(() => {
    const saved = localStorage.getItem('genie_credits');
    return saved ? parseInt(saved) : 100;
  });
  const [isBuying, setIsBuying] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const [progress, setProgress] = useState<GenerationProgress>({
    status: GenerationStatus.IDLE,
    currentStep: "",
    percent: 0,
    totalImages: 0,
    completedImages: 0
  });

  useEffect(() => {
    localStorage.setItem('genie_credits', credits.toString());
  }, [credits]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('genie_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('genie_user');
    }
  }, [user]);

  const calculateCost = (pages: number) => {
    return Math.ceil(pages / 3) * 100;
  };

  const handleLogin = () => {
    setIsLoggingIn(true);
    setTimeout(() => {
      const mockUser: User = {
        name: "Creative Hero",
        email: "hero@gmail.com",
        photo: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"
      };
      setUser(mockUser);
      setIsLoggingIn(false);
    }, 1200);
  };

  const handleLogout = () => {
    setUser(null);
    handleReset();
  };

  const buyCredits = () => {
    setIsBuying(true);
    setTimeout(() => {
      setCredits(prev => prev + 100);
      setIsBuying(false);
      alert("Success! 100 credits added to your account via Google Pay.");
    }, 1500);
  };

  const handleGenerate = async () => {
    const cost = calculateCost(pageCount);
    if (credits < cost) {
      alert(`Insufficient credits! You need ${cost} credits for ${pageCount} pages.`);
      return;
    }

    try {
      setProgress({
        status: GenerationStatus.PLANNING,
        currentStep: "Plotting world & character DNA...",
        percent: 5,
        totalImages: 0,
        completedImages: 0
      });

      const plan = await generateComicPlan(idea, pageCount, selectedStyle, panelsPerPage);
      setComic(plan);

      setProgress(prev => ({
        ...prev,
        status: GenerationStatus.CHAR_GEN,
        currentStep: "Forging World Identity & Cast...",
        percent: 15
      }));
      
      const worldRef = await generateWorldReference(plan.worldRefPrompt || idea, selectedStyle);
      const updatedComic = { ...plan, worldRefUrl: worldRef };
      setComic({ ...updatedComic });

      const allPanels = plan.pages.flatMap(p => p.panels);
      const total = allPanels.length;

      setProgress(prev => ({
        ...prev,
        status: GenerationStatus.GENERATING_IMAGES,
        currentStep: "Applying consistency across panels...",
        totalImages: total,
        percent: 25
      }));

      let completed = 0;
      for (let pIdx = 0; pIdx < updatedComic.pages.length; pIdx++) {
        for (let panIdx = 0; panIdx < updatedComic.pages[pIdx].panels.length; panIdx++) {
          const panel = updatedComic.pages[pIdx].panels[panIdx];
          try {
            const imageUrl = await generatePanelImage(panel, updatedComic, worldRef);
            updatedComic.pages[pIdx].panels[panIdx].imageUrl = imageUrl;
            setComic({ ...updatedComic });
            
            completed++;
            const newPercent = 25 + Math.floor((completed / total) * 75);
            setProgress(prev => ({
              ...prev,
              completedImages: completed,
              percent: newPercent,
              currentStep: `Rendering Panel ${completed} of ${total} (${panel.locationName})...`
            }));
          } catch (err) {
            updatedComic.pages[pIdx].panels[panIdx].imageUrl = 'ERROR'; 
            setComic({ ...updatedComic });
          }
        }
      }

      setCredits(prev => prev - cost);
      setProgress(prev => ({
        ...prev,
        status: GenerationStatus.COMPLETED,
        currentStep: "Story Complete!",
        percent: 100
      }));

    } catch (error: any) {
      setProgress(prev => ({
        ...prev,
        status: GenerationStatus.ERROR,
        currentStep: error?.message || "Generation error. Please check your prompt."
      }));
    }
  };

  const handleReset = () => {
    setComic(null);
    setProgress({
      status: GenerationStatus.IDLE,
      currentStep: "",
      percent: 0,
      totalImages: 0,
      completedImages: 0
    });
  };

  const currentCost = calculateCost(pageCount);

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 selection:bg-yellow-400 selection:text-black">
        <div className="max-w-md w-full space-y-12 text-center">
          <div className="relative inline-block">
            <div className="bg-yellow-400 p-6 transform -rotate-3 border-4 border-black shadow-[12px_12px_0px_rgba(255,255,255,0.1)]">
              <h1 className="comic-font text-6xl text-black leading-none">COMIC GENIE</h1>
            </div>
            <div className="absolute -top-6 -right-10 bg-white text-black p-2 border-2 border-black rotate-12 comic-font text-xl">
              AI POWERED!
            </div>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase">Unlimited Imagination Awaits</h2>
            <p className="text-slate-400 font-medium">Create pro-level comics in seconds. Start with 100 free credits upon signing in.</p>
          </div>

          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="group relative w-full flex items-center justify-center gap-4 bg-white hover:bg-slate-100 text-slate-900 px-8 py-5 rounded-3xl font-black text-xl transition-all active:scale-95 shadow-2xl disabled:opacity-50"
          >
            {isLoggingIn ? (
              <div className="w-6 h-6 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </>
            )}
          </button>
          
          <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">By signing in, you agree to our terms of service.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-yellow-400 selection:text-black font-sans">
      <header className="border-b border-white/5 p-4 flex items-center justify-between sticky top-0 bg-slate-950/90 backdrop-blur-xl z-50">
        <div className="flex items-center gap-4">
          <div className="bg-yellow-400 p-2 transform -rotate-1 border-2 border-black">
            <h1 className="comic-font text-2xl text-black leading-none">COMIC GENIE</h1>
          </div>
          <div className="hidden sm:flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/10">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Credits</div>
            <div className="text-lg font-bold text-yellow-400">{credits}</div>
            <button 
              onClick={buyCredits}
              disabled={isBuying}
              className="ml-2 bg-white text-black text-[10px] font-black px-2 py-1 rounded hover:bg-yellow-400 transition-colors uppercase"
            >
              {isBuying ? "Processing..." : "+ Get More"}
            </button>
          </div>
        </div>
        
        <div className="flex gap-4 items-center">
           {comic && (
            <button onClick={handleReset} className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
              Reset Project
            </button>
           )}
           
           <div className="group relative">
             <button className="flex items-center gap-2 p-1 rounded-full hover:bg-white/5 transition-colors">
               <img src={user.photo} className="w-10 h-10 rounded-full border-2 border-yellow-400 shadow-lg" alt={user.name} />
               <div className="hidden lg:block text-left mr-2">
                 <p className="text-[10px] font-black uppercase text-slate-500 leading-none">Logged in as</p>
                 <p className="text-xs font-bold text-white truncate max-w-[100px]">{user.name}</p>
               </div>
             </button>
             <div className="absolute right-0 top-full mt-2 w-48 bg-slate-900 border border-white/10 rounded-2xl p-2 shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all transform translate-y-2 group-hover:translate-y-0 z-50">
                <button 
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-xs font-bold text-red-400 hover:bg-red-400/10 rounded-xl transition-colors uppercase tracking-widest"
                >
                  Sign Out
                </button>
             </div>
           </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {progress.status === GenerationStatus.IDLE && !comic ? (
          <div className="max-w-2xl mx-auto space-y-12 py-12">
            <div className="text-center space-y-3">
              <h2 className="text-5xl font-black italic tracking-tighter uppercase leading-tight">Create Your Own Legend</h2>
              <p className="text-slate-500 font-medium text-lg">100 Credits = 3 Pages • Dynamic Layouts • Consistent Characters</p>
            </div>

            <div className="space-y-8 bg-slate-900 border border-white/10 p-10 rounded-[2.5rem] shadow-2xl relative">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-400">The Story Idea</label>
                <textarea 
                  className="w-full h-32 bg-black/50 border border-white/10 rounded-2xl p-4 focus:ring-2 focus:ring-yellow-400 outline-none resize-none transition-all placeholder:text-slate-700 text-lg"
                  placeholder="Tell the Genie your story concept, characters, and world..."
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Art Style</label>
                    <select 
                      className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-sm focus:border-yellow-400 outline-none transition-colors"
                      value={selectedStyle}
                      onChange={(e) => setSelectedStyle(e.target.value)}
                    >
                      {STYLE_PRESETS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Page Length ({pageCount} {pageCount === 1 ? 'Page' : 'Pages'})</label>
                    <input 
                      type="range" min="1" max="20" step="1"
                      value={pageCount}
                      onChange={(e) => setPageCount(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-600">
                      <span>1 PAGE</span>
                      <span>20 PAGES</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Panel Density ({panelsPerPage} per page)</label>
                    <input 
                      type="range" min="1" max="8" step="1"
                      value={panelsPerPage}
                      onChange={(e) => setPanelsPerPage(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-600">
                      <span>1 PANEL</span>
                      <span>8 PANELS</span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic mt-1">Denser pages create more detailed storytelling.</p>
                  </div>
                </div>
              </div>

              <div className="pt-6 space-y-4">
                <button 
                  onClick={handleGenerate}
                  disabled={!idea || credits < currentCost}
                  className="w-full py-5 bg-yellow-400 text-black comic-font text-3xl rounded-2xl hover:bg-yellow-300 transition-all border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1 disabled:grayscale disabled:opacity-50 shadow-xl"
                >
                  USE {currentCost} CREDITS & GENERATE
                </button>
                
                {credits < currentCost && (
                  <div className="bg-white p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between border-4 border-black gap-4">
                    <div className="text-center sm:text-left">
                      <p className="text-black font-black uppercase tracking-tighter">Insufficient Credits</p>
                      <p className="text-slate-600 text-xs font-bold">You need {currentCost - credits} more credits for this project.</p>
                    </div>
                    <button 
                      onClick={buyCredits}
                      className="flex items-center gap-2 bg-black text-white px-6 py-3 rounded-xl hover:bg-slate-800 transition-all active:scale-95 shadow-lg"
                    >
                      <span className="font-bold text-sm">Pay $5 via G Pay</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {progress.status !== GenerationStatus.COMPLETED && progress.status !== GenerationStatus.ERROR && (
              <div className="max-w-xl mx-auto bg-slate-900 border border-white/10 p-10 rounded-[2.5rem] space-y-8 shadow-2xl">
                 <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-yellow-400 uppercase tracking-[0.3em] mb-1">Production Stage</p>
                      <h3 className="text-2xl font-bold tracking-tight">{progress.currentStep}</h3>
                    </div>
                    <span className="text-4xl font-black italic text-yellow-400">{progress.percent}%</span>
                 </div>
                 
                 <div className="w-full h-4 bg-black rounded-full overflow-hidden p-1 border border-white/5 shadow-inner">
                    <div 
                      className="h-full bg-gradient-to-r from-yellow-500 to-yellow-300 rounded-full transition-all duration-1000 shadow-[0_0_25px_rgba(250,204,21,0.5)]" 
                      style={{ width: `${progress.percent}%` }}
                    ></div>
                 </div>
                 
                 {comic?.worldRefUrl && (
                   <div className="flex items-center gap-5 bg-white/5 p-5 rounded-[1.5rem] border border-white/5 animate-in fade-in slide-in-from-bottom-6 duration-700">
                      <div className="relative group">
                        <img src={comic.worldRefUrl} className="w-20 h-20 rounded-2xl object-cover border-2 border-yellow-400/50 shadow-2xl" alt="World Reference" />
                        <div className="absolute inset-0 border border-black/20 rounded-2xl"></div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Global Identity Set</p>
                        <p className="text-sm font-semibold text-slate-200">World DNA locked. Syncing characters and environments...</p>
                      </div>
                   </div>
                 )}
                 
                 <div className="flex justify-center">
                   <div className="flex gap-1">
                     {[...Array(3)].map((_, i) => (
                       <div key={i} className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.2}s` }}></div>
                     ))}
                   </div>
                 </div>
              </div>
            )}

            {progress.status === GenerationStatus.ERROR && (
              <div className="max-w-xl mx-auto bg-red-950/20 border-2 border-red-500/50 p-12 rounded-[2.5rem] text-center space-y-6 shadow-2xl">
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto shadow-lg">
                  <span className="text-4xl font-black">!</span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-3xl font-black text-red-500 uppercase italic tracking-tighter">Production Halt</h3>
                  <p className="text-slate-400 font-medium text-lg leading-relaxed">{progress.currentStep}</p>
                </div>
                <button onClick={handleReset} className="px-8 py-4 bg-red-500 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-xl">
                  Try a New Concept
                </button>
              </div>
            )}

            {comic && (
              <div className="space-y-24 pb-40">
                <div className="text-center space-y-6 max-w-4xl mx-auto">
                   <h1 className="comic-font text-7xl sm:text-9xl text-yellow-400 drop-shadow-[10px_10px_0px_rgba(0,0,0,1)] uppercase tracking-tighter leading-[0.9]">
                    {comic.title}
                   </h1>
                   <p className="text-slate-400 text-2xl max-w-2xl mx-auto italic font-medium leading-snug">{comic.description}</p>
                   <div className="flex justify-center gap-3 flex-wrap">
                     <span className="bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">STYLE: {comic.style}</span>
                     <span className="bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">{comic.pages.length} PAGES</span>
                     <span className="bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-400">{panelsPerPage} PANELS/PG</span>
                   </div>
                </div>

                <div className="space-y-48">
                  {comic.pages.map((page) => (
                    <section key={page.pageNumber} className="space-y-12 max-w-6xl mx-auto relative">
                      <div className="flex items-center gap-8">
                        <div className="h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent flex-grow"></div>
                        <div className="bg-yellow-400 px-6 py-2 skew-x-[-12deg] border-4 border-black shadow-[6px_6px_0px_rgba(255,255,255,0.05)]">
                          <span className="comic-font text-4xl text-black tracking-tight">PAGE {page.pageNumber}</span>
                        </div>
                        <div className="h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent flex-grow"></div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-slate-900/40 p-10 rounded-[3rem] border-2 border-white/5 backdrop-blur-sm shadow-2xl">
                        {page.panels.map((panel) => (
                          <PanelComponent key={panel.id} panel={panel} style={comic.style} />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {comic && progress.status === GenerationStatus.COMPLETED && (
        <div className="fixed bottom-12 right-12 flex flex-col gap-5 z-50">
           <button 
             onClick={() => window.print()}
             className="w-16 h-16 bg-white text-black flex items-center justify-center rounded-[1.5rem] shadow-2xl hover:scale-110 hover:-translate-y-1 transition-all active:scale-95 group"
             title="Download Comic"
           >
             <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:rotate-6 transition-transform"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
           </button>
           <button 
             onClick={handleReset}
             className="w-16 h-16 bg-yellow-400 text-black flex items-center justify-center rounded-[1.5rem] shadow-2xl hover:scale-110 hover:-translate-y-1 transition-all border-4 border-black active:scale-95 group"
             title="New Project"
           >
             <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:rotate-90 transition-transform"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
           </button>
        </div>
      )}
      
      {/* Footer Info */}
      {progress.status === GenerationStatus.IDLE && !comic && (
        <footer className="max-w-xl mx-auto pb-12 text-center space-y-4">
           <div className="h-px bg-white/5 w-24 mx-auto"></div>
           <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">Powered by Gemini 3 Pro & 2.5 Flash</p>
        </footer>
      )}
    </div>
  );
};

export default App;
