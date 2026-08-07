import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Store, ChevronLeft, Search, Plus, Trash2 } from 'lucide-react';
import type { Business } from '../types';
import { cn } from '../lib/utils';
import { useI18n } from '../lib/useI18n';

interface MessagesPageProps {
  onSelectBusiness: (business: Business) => void;
  initialChatId?: string | null;
}

export function MessagesPage({ onSelectBusiness, initialChatId }: MessagesPageProps) {
  const { messages, businesses, sendMessage, ensureChatWelcome, deleteChatThread } = useApp();
  const { tr } = useI18n();
  const [selectedChat, setSelectedChat] = useState<string | null>(initialChatId || null);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const activeMessages = messages
    .filter(m => m.businessId === selectedChat)
    .sort((a, b) => a.createdAt - b.createdAt);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, selectedChat]);

  const handleSend = async () => {
    if (!inputText.trim() || !selectedChat || isSending) return;
    const text = inputText.trim();
    setInputText('');
    setIsSending(true);
    try {
      await sendMessage(selectedChat, text);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleStartNewChat = async (businessId: string) => {
    try {
      await ensureChatWelcome(businessId);
      setSelectedChat(businessId);
      setSearchQuery('');
    } catch (err) {
      console.error('Failed to start new chat:', err);
    }
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteThread = () => {
    if (!selectedChat) return;
    setShowDeleteConfirm(true);
  };

  const confirmDeleteThread = async () => {
    if (!selectedChat) return;
    setShowDeleteConfirm(false);
    try {
      await deleteChatThread(selectedChat);
      setSelectedChat(null);
    } catch (err) {
      console.error('Failed to delete chat thread:', err);
    }
  };

  // Group messages by businessId
  const chatList = businesses.filter(b => messages.some(m => m.businessId === b.id));
  
  // Merchants that don't have messages yet
  const otherMerchants = businesses.filter(b => !messages.some(m => m.businessId === b.id));

  // Filtered active conversations
  const filteredActive = chatList.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filtered other merchants to start a new chat
  const filteredOther = otherMerchants.filter(b => 
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full max-w-[1200px] mx-auto h-[calc(100vh-100px)] md:h-[calc(100vh-100px)] lg:h-[calc(100vh-90px)] flex bg-white dark:bg-[#1E1F20] border-t border-b md:border border-gray-100 dark:border-[#444746] md:rounded-2xl overflow-hidden shadow-sm transition-all">
      {/* Left Sidebar */}
      <div className={cn(
        "w-full md:w-[320px] border-r border-gray-100 dark:border-[#444746] flex flex-col h-full bg-white dark:bg-[#131314] shrink-0",
        selectedChat ? "hidden md:flex" : "flex"
      )}>
        <div className="p-4 border-b border-gray-100 dark:border-[#444746] shrink-0 space-y-3">
          <h2 className="text-[20px] font-black dark:text-[#E3E3E3]">{tr('messages.title')}</h2>
          
          {/* Search bar inside Sidebar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={14} className="text-gray-400" />
            </div>
            <input 
              type="text" 
              placeholder={tr('messages.searchChatsPlaceholder')} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-100 dark:border-[#444746] bg-slate-50 dark:bg-[#1E1F20] dark:text-[#E3E3E3] rounded-full text-xs placeholder-gray-400 dark:placeholder-[#C4C7C5] focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50 dark:divide-[#444746]/20">
          {/* Active Conversations Section */}
          {filteredActive.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-1 text-[11px] font-bold text-gray-400 dark:text-[#C4C7C5] uppercase tracking-wider">{tr('messages.activeConversations')}</p>
              {filteredActive.map(biz => {
                const bizMessages = messages.filter(m => m.businessId === biz.id).sort((a,b) => b.createdAt - a.createdAt);
                const lastMessage = bizMessages[0];
                const timeStr = lastMessage ? new Date(lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                return (
                  <div 
                    key={biz.id}
                    onClick={() => setSelectedChat(biz.id)}
                    className={cn(
                      "p-3.5 mx-2 my-1 rounded-xl flex gap-3 cursor-pointer transition-all border-b border-transparent",
                      selectedChat === biz.id 
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold shadow-sm' 
                        : 'hover:bg-slate-50 dark:hover:bg-[#1E1F20]/50 text-slate-800 dark:text-[#E3E3E3]'
                    )}
                  >
                    <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-100 dark:border-[#444746]">
                      <img src={biz.imageUrl} alt={biz.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-0.5">
                        <h3 className="font-bold text-sm truncate pr-2">{biz.name}</h3>
                        {timeStr && <span className="text-[10px] text-gray-400 dark:text-[#C4C7C5] shrink-0 mt-0.5">{timeStr}</span>}
                      </div>
                      <p className="text-xs text-gray-400 dark:text-[#C4C7C5] truncate font-medium">
                        {lastMessage ? lastMessage.text : tr('messages.selectToView')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Start New Chat Section */}
          {filteredOther.length > 0 && (
            <div className="py-2">
              <p className="px-4 py-1 text-[11px] font-bold text-gray-400 dark:text-[#C4C7C5] uppercase tracking-wider">{tr('messages.startNewChat')}</p>
              {filteredOther.map(biz => (
                <div 
                  key={biz.id}
                  onClick={() => handleStartNewChat(biz.id)}
                  className="p-3.5 mx-2 my-1 rounded-xl flex gap-3 cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-[#1E1F20]/50 text-slate-800 dark:text-[#E3E3E3]"
                >
                  <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-100 dark:border-[#444746] opacity-75">
                    <img src={biz.imageUrl} alt={biz.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm truncate dark:text-[#E3E3E3]">{biz.name}</h3>
                      <p className="text-[11px] text-gray-400 dark:text-[#C4C7C5] font-medium truncate">{biz.category}</p>
                    </div>
                    <Plus size={16} className="text-blue-500 dark:text-blue-400" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredActive.length === 0 && filteredOther.length === 0 && (
            <div className="p-8 text-center text-gray-400 dark:text-[#C4C7C5] text-xs font-semibold">
              {tr('messages.noMatchSearch', { q: searchQuery })}
            </div>
          )}
        </div>
      </div>

      {/* Right Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col bg-gray-50/30 dark:bg-[#1E1F20]/50 h-full",
        !selectedChat ? "hidden md:flex" : "flex"
      )}>
        {!selectedChat ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <Store size={48} className="text-gray-200 dark:text-[#444746] mb-4" />
            <p className="text-[15px] font-medium text-gray-500 dark:text-[#C4C7C5]">{tr('messages.selectConversation')}</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col h-full min-h-0">
            {/* Header */}
            <div className="p-4 border-b border-gray-100 dark:border-[#444746] bg-white dark:bg-[#131314] flex items-center justify-between shadow-sm z-10 shrink-0">
              <div className="flex items-center gap-2">
                {/* Back button (Mobile only) */}
                <button 
                  onClick={() => setSelectedChat(null)}
                  className="md:hidden p-1 text-gray-500 hover:text-black dark:text-[#C4C7C5] dark:hover:text-white cursor-pointer"
                >
                  <ChevronLeft size={22} />
                </button>
                <h3 className="font-black text-[16px] dark:text-[#E3E3E3]">{businesses.find(b => b.id === selectedChat)?.name}</h3>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    const biz = businesses.find(b => b.id === selectedChat);
                    if (biz) onSelectBusiness(biz);
                  }}
                  className="text-sm font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  {tr('messages.viewBusiness')}
                </button>
                <button 
                  onClick={handleDeleteThread}
                  className="p-2 text-red-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-full transition-colors cursor-pointer"
                  title="Hapus Chat"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            
            {/* Messages Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 min-h-0">
              {activeMessages.map(msg => (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[70%] p-3 rounded-2xl text-[14px] leading-relaxed ${
                    msg.sender === 'user' 
                      ? 'bg-blue-600 dark:bg-blue-500 text-white rounded-tr-sm shadow-sm font-medium' 
                      : 'bg-white dark:bg-[#282A2C] border border-gray-200 dark:border-[#444746] text-gray-800 dark:text-[#E3E3E3] rounded-tl-sm shadow-sm font-medium'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white dark:bg-[#131314] border-t border-gray-100 dark:border-[#444746] shrink-0">
              <div className="flex gap-2 bg-gray-50 dark:bg-[#1E1F20] p-1.5 rounded-full border border-gray-200 dark:border-[#444746] focus-within:border-blue-400 dark:focus-within:border-[#A8C7FA] focus-within:ring-1 focus-within:ring-blue-400 transition-all">
                <input 
                  type="text" 
                  placeholder={tr('messages.placeholder')} 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleSend();
                    }
                  }}
                  disabled={isSending}
                  className="flex-1 bg-transparent px-4 text-sm focus:outline-none dark:text-[#E3E3E3] dark:placeholder-[#C4C7C5] disabled:opacity-50"
                />
                <button 
                  onClick={handleSend}
                  disabled={!inputText.trim() || isSending}
                  className="bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {isSending ? (
                    <span className="w-3.5 h-3.5 border-2 border-white dark:border-[#131314] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Chat Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1E1F20] border border-gray-100 dark:border-[#444746] rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-in scale-in-95 duration-200 text-slate-800 dark:text-[#E3E3E3]">
            <h3 className="text-[18px] font-black text-slate-900 dark:text-white mb-2">{tr('messages.deleteChatTitle')}</h3>
            <p className="text-sm text-slate-500 dark:text-[#C4C7C5] leading-relaxed mb-6 font-medium">
              {tr('messages.deleteChatDesc')}
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#444746]/70 text-slate-800 dark:text-[#E3E3E3] font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
              >
                {tr('messages.deleteCancel')}
              </button>
              <button 
                onClick={confirmDeleteThread}
                className="flex-grow py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer"
              >
                {tr('messages.deleteConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
