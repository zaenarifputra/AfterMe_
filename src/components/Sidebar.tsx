import { Home, ListOrdered, User, MessageSquare, Search } from 'lucide-react';
import { AppView } from '../types';
import { cn } from '../lib/utils';
import { useApp } from '../context/AppContext';
import { useI18n } from '../lib/useI18n';

interface SidebarProps {
  activeView: AppView;
  onSetView: (view: AppView) => void;
}

export function Sidebar({ activeView, onSetView }: SidebarProps) {
  const { messages } = useApp();
  const { tr } = useI18n();
  const unreadCount = messages.filter(m => !m.read).length;

  const items = [
    { id: 'home',     label: tr('nav.home'),     icon: Home },
    { id: 'queue',    label: tr('nav.queue'),    icon: ListOrdered },
    { id: 'search',   label: tr('nav.search'),   icon: Search },
    { id: 'messages', label: tr('nav.messages'), icon: MessageSquare, badge: unreadCount },
    { id: 'profile',  label: tr('nav.profile'),  icon: User },
  ];

  return (
    <div className="w-64 h-full ai-nav flex flex-col p-4 shrink-0 transition-all duration-300 hidden md:flex">
      <div className="px-4 py-6 mb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#E3E3E3]">AfterMe</h1>
        <p className="text-xs text-[#A8C7FA] mt-1 font-medium tracking-wide uppercase">AI Studio Edition</p>
      </div>
      
      <div className="flex flex-col gap-2 flex-1">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSetView(item.id as AppView)}
            className={cn(
              "flex items-center gap-4 py-3 px-4 rounded-full transition-colors font-medium",
              activeView === item.id 
                ? "bg-[#A8C7FA]/10 text-[#A8C7FA]" 
                : "text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]"
            )}
          >
            <div className="relative">
              <item.icon size={20} strokeWidth={activeView === item.id ? 2.5 : 2} />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </div>
            <span className="text-sm">{item.label}</span>
          </button>
        ))}
      </div>
      
      <div className="mt-auto px-4 py-4 text-xs text-[#C4C7C5]/50">
        &copy; {new Date().getFullYear()} AfterMe
      </div>
    </div>
  );
}
