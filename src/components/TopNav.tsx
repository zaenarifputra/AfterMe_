import React from 'react';
import { Search, Clock, MessageSquare, History, User, Heart, Building2, Sun, Moon, Wrench, Home as HomeIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../lib/useI18n';
import { AppView } from '../types';

interface TopNavProps {
  activeView: AppView;
  onSetView: (v: AppView) => void;
}

export function TopNav({ activeView, onSetView }: TopNavProps) {
  const { theme, setTheme, user, businesses, locale } = useApp();
  const { t } = useI18n();
  const hasBusiness = businesses.some(b => b.ownerId === user?.id);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 w-full bg-white/85 dark:bg-[#131314]/85 backdrop-blur-md border-b border-gray-100/60 dark:border-[#444746]/60 px-6 py-3 flex items-center justify-between transition-colors duration-300">
      {/* Left: Logo */}
      <div 
        className="flex items-center gap-1.5 cursor-pointer select-none"
        onClick={() => onSetView(user ? 'home' : 'saas')}
      >
        <span className="font-black text-[20px] tracking-tight text-slate-900 dark:text-[#E3E3E3]">AfterMe</span>
        <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] self-end mb-1.5" />
      </div>

      {/* Center: Search */}
      <div className="hidden md:flex flex-1 max-w-xl mx-8">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-gray-400" />
          </div>
            <input
              type="text"
              className="block w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-[#444746] bg-transparent dark:text-[#E3E3E3] rounded-full text-sm placeholder-gray-400 dark:placeholder-[#C4C7C5] focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-[#A8C7FA] focus:border-black dark:focus:border-[#A8C7FA]"
              placeholder={t.home.searchPlaceholder}
            onClick={() => onSetView('search')}
          />
        </div>
      </div>

      {/* Right: Navigation Links */}
      <div className="flex items-center gap-6">
        <button 
          onClick={() => onSetView('saas')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'saas' ? 'text-black dark:text-[#E3E3E3]' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <HomeIcon size={18} /> {t.nav.home}
        </button>
        <button 
          onClick={() => onSetView('home')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'home' || activeView === 'facilities' ? 'text-black dark:text-[#E3E3E3]' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <Building2 size={18} /> {t.topnav.facilities}
        </button>
        <button 
          onClick={() => onSetView('queue')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'queue' ? 'text-black dark:text-[#E3E3E3]' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <Clock size={18} /> {t.topnav.queue}
        </button>
        <button 
          onClick={() => onSetView('messages')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'messages' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-full' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <MessageSquare size={18} className={activeView === 'messages' ? 'text-blue-600 dark:text-blue-400' : ''} /> {t.topnav.chat}
        </button>
        <button 
          onClick={() => onSetView('history')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'history' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-full' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <History size={18} className={activeView === 'history' ? 'text-blue-600 dark:text-blue-400' : ''} /> {t.topnav.history}
        </button>
        <button 
          onClick={() => onSetView('favorites')}
          className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'favorites' ? 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-3 py-1.5 rounded-full' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
        >
          <Heart size={18} className={activeView === 'favorites' ? 'text-red-500 dark:text-red-400 fill-red-500 dark:fill-red-400' : ''} /> {t.topnav.favorites}
        </button>
        {user && (
          <button
            onClick={() => onSetView('owner')}
            className={`flex items-center gap-2 text-sm font-medium transition-colors ${activeView === 'owner' ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-full' : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'}`}
          >
            <Wrench size={18} className={activeView === 'owner' ? 'text-blue-600 dark:text-blue-400' : ''} /> 
            <span>{hasBusiness ? (locale === 'id' ? 'Dasbor Owner' : 'Owner Dashboard') : (locale === 'id' ? 'Buka Toko' : 'Open Store')}</span>
          </button>
        )}
        <div className="w-px h-6 bg-gray-200 dark:bg-[#444746] mx-1"></div>
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center transition-colors hover:bg-gray-200 dark:hover:bg-[#282A2C]"
        >
          {theme === 'dark' ? (
            <Moon size={16} className="text-gray-600 dark:text-[#C4C7C5]" />
          ) : (
            <Sun size={16} className="text-gray-600" />
          )}
        </button>
        <button 
          onClick={() => onSetView('profile')}
          className={`w-8 h-8 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center transition-colors hover:bg-gray-200 dark:hover:bg-[#282A2C] ${activeView === 'profile' ? 'ring-2 ring-black dark:ring-[#A8C7FA] ring-offset-2 dark:ring-offset-[#131314]' : ''}`}
        >
          <User size={16} className="text-gray-600 dark:text-[#C4C7C5]" />
        </button>
      </div>
    </nav>
  );
}
