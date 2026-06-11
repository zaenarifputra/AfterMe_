import { Home, ListOrdered, User, MessageSquare, Search } from 'lucide-react';
import { AppView } from '../types';
import { cn } from '../lib/utils';
import { useApp } from '../context/AppContext';
import { useI18n } from '../lib/useI18n';

interface NavProps {
  activeView: AppView;
  onSetView: (view: AppView) => void;
}

export function Navigation({ activeView, onSetView }: NavProps) {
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
    <div className="w-full glass-nav">
      <div className="max-w-3xl mx-auto flex items-center justify-around px-4 pb-[env(safe-area-inset-bottom,8px)] pt-2 z-50">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSetView(item.id as AppView)}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors py-1 px-3 rounded-xl",
              activeView === item.id ? "text-[#007AFF]" : "text-[#8E8E93] hover:text-[#6E6E73]"
            )}
          >
            <div className="relative">
              <item.icon size={24} strokeWidth={activeView === item.id ? 2.5 : 2} />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
