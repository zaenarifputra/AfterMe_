import React, { useState } from 'react';
import { Search, Clock, MessageSquare, History, User, Heart, Building2, Sun, Moon, Wrench, Home as HomeIcon, Menu, X } from 'lucide-react';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppView; label: string; icon: React.ElementType; activeCheck: (v: AppView) => boolean; color: string; activeColor: string }[] = [
    { id: 'saas', label: t.nav.home, icon: HomeIcon, activeCheck: v => v === 'saas', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-black dark:text-[#E3E3E3]' },
    { id: 'home', label: t.topnav.facilities, icon: Building2, activeCheck: v => v === 'home' || v === 'facilities', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-black dark:text-[#E3E3E3]' },
    { id: 'queue', label: t.topnav.queue, icon: Clock, activeCheck: v => v === 'queue', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-black dark:text-[#E3E3E3]' },
    { id: 'messages', label: t.topnav.chat, icon: MessageSquare, activeCheck: v => v === 'messages', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-blue-600 dark:text-blue-400' },
    { id: 'history', label: t.topnav.history, icon: History, activeCheck: v => v === 'history', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-blue-600 dark:text-blue-400' },
    { id: 'favorites', label: t.topnav.favorites, icon: Heart, activeCheck: v => v === 'favorites', color: 'text-gray-500 dark:text-[#C4C7C5]', activeColor: 'text-red-500 dark:text-red-400' },
  ];

  const handleNavClick = (view: AppView) => {
    onSetView(view);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 w-full bg-white/85 dark:bg-[#131314]/85 backdrop-blur-md border-b border-gray-100/60 dark:border-[#444746]/60 h-14 px-4 sm:px-6 flex items-center justify-between transition-colors duration-300">
        {/* Left: Logo */}
        <div 
          className="flex items-center gap-1.5 cursor-pointer select-none shrink-0"
          onClick={() => onSetView(user ? 'home' : 'saas')}
        >
          <span className="font-black text-[20px] tracking-tight text-slate-900 dark:text-[#E3E3E3]">AfterMe</span>
          <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] self-end mb-1.5" />
        </div>

        {/* Center: Search (desktop only) */}
        <div className="hidden lg:flex flex-1 max-w-xl mx-8">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-[#444746] bg-transparent dark:text-[#E3E3E3] rounded-full text-sm placeholder-gray-400 dark:placeholder-[#C4C7C5] focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-[#A8C7FA] focus:border-black dark:focus:border-[#A8C7FA]"
              placeholder={t.home.searchPlaceholder}
              onClick={() => onSetView('search')}
              readOnly
            />
          </div>
        </div>

        {/* Right: Desktop Navigation Links */}
        <div className="hidden lg:flex items-center gap-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = item.activeCheck(activeView);
            return (
              <button 
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center gap-1.5 text-sm font-medium transition-colors px-3 py-1.5 rounded-full ${
                  isActive 
                    ? `${item.activeColor} bg-black/5 dark:bg-white/5` 
                    : `${item.color} hover:text-black dark:hover:text-[#E3E3E3]`
                }`}
              >
                <Icon size={16} className={isActive ? item.activeColor : ''} /> 
                {item.label}
              </button>
            );
          })}
          {user && (
            <button
              onClick={() => handleNavClick('owner')}
              className={`flex items-center gap-1.5 text-sm font-medium transition-colors px-3 py-1.5 rounded-full ${
                activeView === 'owner' 
                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30' 
                  : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3]'
              }`}
            >
              <Wrench size={16} className={activeView === 'owner' ? 'text-blue-600 dark:text-blue-400' : ''} /> 
              <span>{hasBusiness ? (locale === 'id' ? 'Dasbor' : 'Dashboard') : (locale === 'id' ? 'Buka Toko' : 'Open Store')}</span>
            </button>
          )}
          <div className="w-px h-6 bg-gray-200 dark:bg-[#444746] mx-1" />
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center transition-colors hover:bg-gray-200 dark:hover:bg-[#282A2C]"
          >
            {theme === 'dark' ? <Moon size={16} className="text-gray-600 dark:text-[#C4C7C5]" /> : <Sun size={16} className="text-gray-600" />}
          </button>
          <button 
            onClick={() => handleNavClick('profile')}
            className={`w-8 h-8 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center transition-colors hover:bg-gray-200 dark:hover:bg-[#282A2C] ${activeView === 'profile' ? 'ring-2 ring-black dark:ring-[#A8C7FA] ring-offset-2 dark:ring-offset-[#131314]' : ''}`}
          >
            <User size={16} className="text-gray-600 dark:text-[#C4C7C5]" />
          </button>
        </div>

        {/* Right: Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2">
          {/* Search icon button for mobile */}
          <button 
            onClick={() => onSetView('search')}
            className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center"
          >
            <Search size={16} className="text-gray-600 dark:text-[#C4C7C5]" />
          </button>
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center"
          >
            {theme === 'dark' ? <Moon size={16} className="text-gray-600 dark:text-[#C4C7C5]" /> : <Sun size={16} className="text-gray-600" />}
          </button>
          {/* Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-9 h-9 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X size={18} className="text-gray-600 dark:text-[#C4C7C5]" /> : <Menu size={18} className="text-gray-600 dark:text-[#C4C7C5]" />}
          </button>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Drawer */}
          <div className="fixed top-14 right-0 bottom-0 z-50 w-72 bg-white dark:bg-[#1E1F20] shadow-2xl border-l border-gray-100 dark:border-[#444746] lg:hidden overflow-y-auto">
            <div className="p-4 space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = item.activeCheck(activeView);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
                      isActive
                        ? 'bg-black text-white dark:bg-[#A8C7FA] dark:text-[#131314]'
                        : 'text-slate-700 dark:text-[#C4C7C5] hover:bg-slate-50 dark:hover:bg-[#282A2C]'
                    }`}
                  >
                    <Icon size={18} />
                    {item.label}
                  </button>
                );
              })}
              {user && (
                <button
                  onClick={() => handleNavClick('owner')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
                    activeView === 'owner'
                      ? 'bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-[#131314]'
                      : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20'
                  }`}
                >
                  <Wrench size={18} />
                  {hasBusiness ? (locale === 'id' ? 'Dasbor Owner' : 'Owner Dashboard') : (locale === 'id' ? 'Buka Toko' : 'Open Store')}
                </button>
              )}
              <div className="h-px bg-gray-100 dark:bg-[#444746] my-2" />
              <button
                onClick={() => handleNavClick('profile')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all text-left ${
                  activeView === 'profile'
                    ? 'bg-black text-white dark:bg-[#A8C7FA] dark:text-[#131314]'
                    : 'text-slate-700 dark:text-[#C4C7C5] hover:bg-slate-50 dark:hover:bg-[#282A2C]'
                }`}
              >
                <User size={18} />
                {t.nav.profile}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
