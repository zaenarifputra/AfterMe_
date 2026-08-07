/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { TopNav } from './components/TopNav';
import { Home } from './pages/Home';
import { BusinessDetail } from './pages/BusinessDetail';
import { QueuePage } from './pages/QueuePage';
import { QueueDetail } from './pages/QueueDetail';
import { HistoryPage } from './pages/History';
import { ProfilePage } from './pages/Profile';
import { OwnerDashboard } from './pages/OwnerDashboard';
import { MessagesPage } from './pages/MessagesPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { SearchPage } from './pages/SearchPage';
import { LoginPage } from './pages/LoginPage';
import { LandingPage } from './pages/LandingPage';
import { AppView, Business, QueueItem } from './types';
import { motion, AnimatePresence } from 'motion/react';


function getTenantSlugFromLocation() {
  const host = window.location.hostname.toLowerCase();
  const pathMatch = window.location.pathname.match(/^\/t\/([a-z0-9-]+)/i);
  if (pathMatch?.[1]) return pathMatch[1].toLowerCase();

  const reservedSubdomains = new Set(['www', 'app', 'api', 'admin']);
  const knownRootDomains = [
    (import.meta.env.VITE_APP_DOMAIN as string | undefined)?.toLowerCase(),
    'app.afterme.my.id',
    'afterme.my.id',
  ].filter(Boolean) as string[];

  for (const rootDomain of knownRootDomains) {
    if (host === rootDomain) return '';
    if (host.endsWith(`.${rootDomain}`)) {
      const subdomain = host.slice(0, -(rootDomain.length + 1)).split('.')[0];
      return reservedSubdomains.has(subdomain) ? '' : subdomain;
    }
  }

  if (host.endsWith('.localhost')) {
    const subdomain = host.replace('.localhost', '');
    return reservedSubdomains.has(subdomain) ? '' : subdomain;
  }

  const parts = host.split('.');
  if (parts.length >= 3) {
    const subdomain = parts[0];
    return reservedSubdomains.has(subdomain) ? '' : subdomain;
  }

  return '';
}

// Error Boundary Component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    console.error('Error stack:', error.stack);
    console.error('Component stack:', errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#131314] text-[#E3E3E3] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#1E1F20] rounded-3xl shadow-lg p-8 text-center border border-[#444746]">
            <div className="w-16 h-16 bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">⚠️</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">Oops! Something went wrong</h2>
            <p className="text-[#C4C7C5] mb-2">
              The app encountered an error. Please refresh the page to continue.
            </p>
            {this.state.error && (
              <details className="mt-4 text-left">
                <summary className="text-sm text-[#C4C7C5] cursor-pointer hover:text-white">
                  Error details (for debugging)
                </summary>
                <pre className="mt-2 text-xs bg-[#282A2C] text-[#E3E3E3] p-3 rounded overflow-auto max-h-40 border border-[#444746]">
                  {this.state.error.message}
                  {'\n\n'}
                  {this.state.error.stack}
                </pre>
              </details>
            )}
            <button
              onClick={() => {
                // Clear potentially corrupted data
                try {
                  localStorage.removeItem('afterme_user');
                  sessionStorage.clear();
                } catch (e) {
                  console.error('Error clearing storage:', e);
                }
                window.location.reload();
              }}
              className="mt-6 bg-[#A8C7FA] text-[#000000] px-6 py-3 rounded-full font-semibold hover:bg-[#8AB4F8] transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function AppContent() {
  const { user, loading, businesses, locale } = useApp();
  const [hasShownSplash, setHasShownSplash] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [view, setViewRaw] = useState<AppView>(() => {
    // Restore view from sessionStorage on page load
    const saved = sessionStorage.getItem('afterme_view') as AppView | null;
    const validViews: AppView[] = ['home', 'facilities', 'queue', 'search', 'messages', 'history', 'favorites', 'profile', 'owner', 'saas', 'detail'];
    if (saved && validViews.includes(saved)) return saved;
    return 'saas';
  });
  const [selectedBusiness, setSelectedBusinessRaw] = useState<Business | null>(null);
  const [selectedQueue, setSelectedQueue] = useState<QueueItem | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [tenantSlug] = useState(() => getTenantSlugFromLocation());
  const isTenantStorefront = Boolean(tenantSlug);

  // Capture initial view once on mount so splash effect doesn't re-read stale sessionStorage
  const [initialView] = useState<AppView>(() => view);

  // Persist view to sessionStorage so it survives refresh
  const setView = (v: AppView) => {
    setViewRaw(v);
    sessionStorage.setItem('afterme_view', v);
  };

  // Persist selectedBusiness and restore on refresh
  const setSelectedBusiness = (biz: Business | null) => {
    setSelectedBusinessRaw(biz);
    if (biz) {
      sessionStorage.setItem('afterme_business_id', biz.id);
    } else {
      sessionStorage.removeItem('afterme_business_id');
    }
  };

  const handleSetView = (newView: AppView) => {
    const protectedViews: AppView[] = ['queue', 'messages', 'history', 'favorites', 'profile', 'owner'];
    if (!user && protectedViews.includes(newView)) {
      setShowLogin(true);
      return;
    }
    setView(newView);
    if (!isTenantStorefront) setSelectedBusiness(null);
    setSelectedQueue(null);
  };

  // Restore selectedBusiness from sessionStorage when businesses load
  useEffect(() => {
    if (businesses.length === 0 || selectedBusiness) return;
    const savedBizId = sessionStorage.getItem('afterme_business_id');
    if (savedBizId) {
      const biz = businesses.find(b => b.id === savedBizId);
      if (biz) setSelectedBusinessRaw(biz);
    }
  }, [businesses]);

  useEffect(() => {
    if (user) {
      setShowLogin(false);
      return;
    }

    setShowLogin(false);
    setHasShownSplash(false);
    if (!isTenantStorefront) {
      setSelectedBusiness(null);
      sessionStorage.removeItem('afterme_view');
      sessionStorage.removeItem('afterme_business_id');
    }
    setSelectedQueue(null);
    setActiveChatId(null);
    if (!isTenantStorefront) setView('saas');
  }, [user]);

  useEffect(() => {
    if (!tenantSlug || businesses.length === 0) return;
    const tenantBusiness = businesses.find(biz => biz.slug === tenantSlug || biz.id === tenantSlug);
    if (tenantBusiness) {
      setSelectedBusiness(tenantBusiness);
      setSelectedQueue(null);
      setView('detail');
    }
  }, [businesses, tenantSlug]);

  useEffect(() => {
    const container = document.getElementById('scroll-container');
    if (container) {
      try {
        container.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch (error) {
        // Fallback if scrollTo fails
        container.scrollTop = 0;
      }
    }
  }, [view, selectedBusiness]);

  useEffect(() => {
    if (!selectedBusiness) return;
    const freshBusiness = businesses.find(biz => biz.id === selectedBusiness.id);
    if (freshBusiness && freshBusiness !== selectedBusiness) {
      setSelectedBusiness(freshBusiness);
    }
  }, [businesses, selectedBusiness]);

  // When user successfully exists, show splash if it hasn't been shown yet
  useEffect(() => {
    if (user && !hasShownSplash) {
      // Check if splash has been shown in this session
      const splashShown = sessionStorage.getItem('splashShown');
      if (splashShown === 'true') {
        setHasShownSplash(true);
        // Restore the initial view from first render, not from sessionStorage
        // (sessionStorage may have been overwritten by setView calls)
        const restoreView = initialView !== 'saas' ? initialView : 'home';
        setViewRaw(restoreView);
        sessionStorage.setItem('afterme_view', restoreView);
        return;
      }
      
      const timer = setTimeout(() => {
        setHasShownSplash(true);
        sessionStorage.setItem('splashShown', 'true');
        // Use the initial captured view, not sessionStorage
        const restoreView = initialView !== 'saas' ? initialView : 'home';
        setViewRaw(restoreView);
        sessionStorage.setItem('afterme_view', restoreView);
      }, 6000); // 6s timeout
      return () => clearTimeout(timer);
    }
  }, [user, hasShownSplash]);

  if (loading) {
    return <div className="min-h-screen bg-white"></div>;
  }

  if (showLogin) {
    return <LoginPage onBack={() => setShowLogin(false)} />;
  }

  if (user && !hasShownSplash) {
    return (
      <div className="min-h-screen bg-[#131314] text-[#E3E3E3] font-sans flex flex-col items-center justify-center">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="text-center space-y-2">
              <motion.div 
                className="flex justify-center text-[52px] sm:text-[64px] font-black tracking-tight overflow-visible"
                animate={{
                  scale: [1, 1, 1.05, 1.02]
                }}
                transition={{
                  duration: 5.0,
                  times: [0, 0.88, 0.95, 1],
                  ease: "easeInOut"
                }}
              >
                {['A', 'f', 't', 'e', 'r', 'M'].map((letter, i) => (
                  <motion.span
                    key={i}
                    initial={{ color: "#444746" }}
                    animate={{
                      color: ["#444746", "#444746", "#E3E3E3", "#E3E3E3"]
                    }}
                    transition={{
                      duration: 5.0,
                      times: [0, 0.88, 0.95, 1],
                      ease: "easeInOut"
                    }}
                  >
                    {letter}
                  </motion.span>
                ))}
                <motion.span
                  initial={{ x: 120, opacity: 0, color: "#E3E3E3" }}
                  animate={{ 
                    opacity: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                    x: [120, 100, 80, 60, 40, 20, 0, -20, -40, -60, -80, -100, -100, -100, -100, -100, -100, -100, -100, -80, -60, -40, -20, 0, 0],
                    y: [0, -6, 0, -6, 0, -6, 0, -6, 0, -6, 0, 0, 0, -12, 0, 0, 0, 0, 0, -6, 0, -6, 0, 0, 0],
                    scaleX: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 1, 1, -1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
                  }}
                  transition={{
                    duration: 5.0,
                    times: [0, 0.03, 0.06, 0.1, 0.13, 0.17, 0.2, 0.23, 0.27, 0.3, 0.33, 0.37, 0.4, 0.45, 0.5, 0.55, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.98, 1],
                    ease: "linear"
                  }}
                  style={{ display: 'inline-block', transformOrigin: 'center' }}
                >
                  e
                </motion.span>
              </motion.div>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 5.0, duration: 0.5 }}
                className="text-[#C4C7C5] font-normal text-lg"
              >
                Wait less, do more.
              </motion.p>
            </div>
          </motion.div>
          <div className="absolute bottom-12 left-0 right-0 flex justify-center">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              className="w-6 h-6 border-[2px] border-white/10 border-t-white rounded-full"
            />
          </div>
      </div>
    );
  }

  const renderView = () => {
    if (selectedQueue) {
      return (
        <QueueDetail 
          queue={selectedQueue}
          onBack={() => setSelectedQueue(null)}
          onChat={(biz) => {
            setActiveChatId(biz.id);
            setSelectedQueue(null);
            handleSetView('messages');
          }}
        />
      );
    }

    if (selectedBusiness) {
      return (
        <BusinessDetail 
          business={selectedBusiness} 
          showBack={!isTenantStorefront}
          onBack={() => {
            setSelectedBusiness(null);
            // If current view is landing page, go to home instead
            if (view === 'saas' && user) {
              setView('home');
            }
          }}
          onJoined={() => {
            if (!user) {
              setShowLogin(true);
              return;
            }
            if (!isTenantStorefront) setSelectedBusiness(null);
            handleSetView('queue');
          }}
          onChat={() => {
            if (!user) {
              setShowLogin(true);
              return;
            }
            setActiveChatId(selectedBusiness.id);
            if (!isTenantStorefront) setSelectedBusiness(null);
            handleSetView('messages');
          }}
        />
      );
    }

    switch (view) {
      case 'home': return <Home key="home" onSelectBusiness={setSelectedBusiness} onSetView={handleSetView} />;
      case 'facilities': return <Home key="facilities" onSelectBusiness={setSelectedBusiness} onSetView={handleSetView} initialCategory="facilities" />;
      case 'queue': return (
        <QueuePage 
          onExplore={() => handleSetView('home')} 
          onSetView={handleSetView} 
          onSelectBusiness={(biz) => { setSelectedBusiness(biz); }} 
          onSelectQueue={(q) => { setSelectedQueue(q); }} 
        />
      );
      case 'search': return <SearchPage onSelectBusiness={setSelectedBusiness} />;
      case 'history': return <HistoryPage onBack={() => handleSetView('home')} />;
      case 'profile': return <ProfilePage onSwitchToOwner={() => handleSetView('owner')} />;
      case 'messages': return <MessagesPage onSelectBusiness={setSelectedBusiness} initialChatId={activeChatId} />;
      case 'favorites': return (
        <FavoritesPage 
          onSelectBusiness={(biz) => {
            setSelectedBusiness(biz);
          }} 
          onBack={() => handleSetView('home')} 
        />
      );
      case 'saas': return <LandingPage onLogin={() => setShowLogin(true)} onBack={() => handleSetView('home')} onSetView={handleSetView} />;
      case 'owner': return <OwnerDashboard onExit={() => handleSetView('home')} />;
      default: return <Home onSelectBusiness={setSelectedBusiness} onSetView={handleSetView} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen w-full bg-[#FAFAFA] dark:bg-[#131314] text-[#1D1D1F] dark:text-[#E3E3E3] font-sans overflow-hidden transition-colors duration-300">
      {!selectedBusiness && !isTenantStorefront && (
        <TopNav activeView={view} onSetView={handleSetView} />
      )}
      
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        <div id="scroll-container" className="flex-1 overflow-y-auto no-scrollbar w-full relative">
          <div className={view === 'saas' ? "w-full pt-16" : view === 'owner' ? "max-w-[1600px] mx-auto w-full px-4 sm:px-6 md:px-8 pt-24 pb-8" : isTenantStorefront ? "max-w-[1200px] mx-auto w-full px-4 sm:px-6 md:px-8 pt-10 pb-8" : "max-w-[1200px] mx-auto w-full px-4 sm:px-6 md:px-8 pt-24 pb-8"}>
          <AnimatePresence mode="wait">
            <motion.div
              key={view + (selectedBusiness?.id || '')}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
