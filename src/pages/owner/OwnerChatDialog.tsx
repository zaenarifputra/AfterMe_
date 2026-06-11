import React from 'react';
import { Users, XCircle, Send } from 'lucide-react';
import type { Message } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerChatDialogProps {
  chatWith: { userId: string; userName: string } | null;
  setChatWith: React.Dispatch<React.SetStateAction<{ userId: string; userName: string } | null>>;
  messages: Message[];
  messageDraft: string;
  setMessageDraft: (v: string) => void;
  handleSendMessage: () => Promise<void>;
}

export function OwnerChatDialog({
  chatWith,
  setChatWith,
  messages,
  messageDraft,
  setMessageDraft,
  handleSendMessage
}: OwnerChatDialogProps) {
  if (!chatWith) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 dark:bg-[#131314]/90 backdrop-blur-sm p-4 sm:items-center animate-in fade-in-30 duration-200">
      <div className="w-full max-w-md bg-white dark:bg-[#1E1F20]/95 backdrop-blur-md rounded-[28px] border border-slate-200 dark:border-[#303134] shadow-2xl p-6 space-y-4 animate-in slide-in-from-bottom-6 duration-300">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#303134] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 dark:text-[#A8C7FA]">
              <Users size={18} />
            </div>
            <div>
              <h4 className="font-extrabold text-[16px] text-slate-950 dark:text-white leading-tight">{chatWith.userName}</h4>
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-0.5">Active Chat Thread</p>
            </div>
          </div>
          <button
            onClick={() => setChatWith(null)}
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-[#282A2C] dark:hover:bg-[#383A3C] flex items-center justify-center text-slate-400 dark:text-slate-500 transition-colors"
          >
            <XCircle size={18} />
          </button>
        </div>

        <div className="max-h-[240px] overflow-y-auto space-y-3 py-2 px-1 scrollbar-thin flex flex-col no-scrollbar">
          {messages
            .filter(m => m.userId === chatWith.userId)
            .slice(-6)
            .map(m => {
              const isBusiness = m.sender === 'business';
              return (
                <div key={m.id} className={cn("flex", isBusiness ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    "px-4 py-2.5 rounded-2xl max-w-[80%] text-[13px] leading-relaxed shadow-sm font-medium",
                    isBusiness
                      ? 'bg-blue-500 text-white rounded-tr-none font-bold'
                      : 'bg-slate-100 dark:bg-[#282A2C] text-slate-900 dark:text-[#E3E3E3] border border-slate-200/50 dark:border-[#303134] rounded-tl-none font-semibold'
                  )}>
                    {m.text}
                  </div>
                </div>
              );
            })}
        </div>

        <div className="relative pt-2">
          <textarea
            value={messageDraft}
            onChange={(e) => setMessageDraft(e.target.value)}
            placeholder="Type your message..."
            className="w-full p-4 pr-12 bg-slate-50 dark:bg-[#131314]/80 text-slate-900 dark:text-[#E3E3E3] rounded-2xl text-[14px] font-semibold border border-slate-200 dark:border-[#303134] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none min-h-[85px]"
          />
          <button
            onClick={handleSendMessage}
            disabled={!messageDraft.trim()}
            className="absolute bottom-6 right-3.5 w-8 h-8 bg-blue-500 text-white dark:bg-[#A8C7FA] dark:text-slate-950 rounded-full flex items-center justify-center shadow-lg disabled:opacity-40 transition-all active:scale-95 cursor-pointer"
          >
            <Send size={14} className="ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
