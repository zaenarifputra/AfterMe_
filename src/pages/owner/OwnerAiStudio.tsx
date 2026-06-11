import React from 'react';
import { Card, Section, Button } from '../../components/ui/Base';
import { Sliders, Cpu, Bot, Sparkles, Trash2, Send } from 'lucide-react';
import type { Business } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerAiStudioProps {
  locale: 'en' | 'id';
  biz: Business;
  aiEnabled: boolean;
  setAiEnabled: (v: boolean) => void;
  aiModel: string;
  setAiModel: (v: string) => void;
  aiTemperature: number;
  setAiTemperature: (v: number) => void;
  aiSystemInstruction: string;
  setAiSystemInstruction: (v: string) => void;
  handleSaveAiConfig: () => Promise<void>;
  isSavingAi: boolean;
  aiSaveSuccess: boolean;
  showConfigPanel: boolean;
  setShowConfigPanel: (v: boolean) => void;
  sandboxMessages: { sender: 'user' | 'bot'; text: string; createdAt: number }[];
  setSandboxMessages: React.Dispatch<React.SetStateAction<{ sender: 'user' | 'bot'; text: string; createdAt: number }[]>>;
  sandboxInput: string;
  setSandboxInput: (v: string) => void;
  isTestingAi: boolean;
  handleTestSandbox: () => Promise<void>;
}

export function OwnerAiStudio({
  aiEnabled,
  setAiEnabled,
  aiModel,
  setAiModel,
  aiTemperature,
  setAiTemperature,
  aiSystemInstruction,
  setAiSystemInstruction,
  handleSaveAiConfig,
  isSavingAi,
  aiSaveSuccess,
  showConfigPanel,
  setShowConfigPanel,
  sandboxMessages,
  setSandboxMessages,
  sandboxInput,
  setSandboxInput,
  isTestingAi,
  handleTestSandbox
}: OwnerAiStudioProps) {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Header Status */}
      <Card className={cn(
        "flex items-center justify-between p-5 rounded-[28px] border transition-all duration-300 shadow-sm bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md",
        aiEnabled 
          ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400" 
          : "border-slate-200 dark:border-[#303134] text-slate-500 dark:text-slate-400"
      )}>
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center shrink-0">
            <div className={cn("w-3 h-3 rounded-full z-10", aiEnabled ? "bg-emerald-500" : "bg-slate-400")} />
            {aiEnabled && <div className="w-3 h-3 bg-emerald-500 rounded-full absolute animate-ping opacity-75" />}
          </div>
          <div className="min-w-0">
            <span className={cn("font-black text-[14px] tracking-wide", aiEnabled ? "text-emerald-800 dark:text-emerald-400" : "text-slate-700 dark:text-[#C4C7C5]")}>
              {aiEnabled ? "Gemini CS Agent Active" : "Gemini CS Agent Inactive"}
            </span>
            <p className="text-[12px] opacity-85 mt-0.5 font-semibold truncate max-w-[280px] sm:max-w-md">
              {aiEnabled ? "AI auto-responds using your custom instruction prompt persona." : "Static rules and standard replies in place."}
            </p>
          </div>
        </div>

        <button
          onClick={() => setAiEnabled(!aiEnabled)}
          className={cn(
            "w-12 h-6 rounded-full transition-all relative p-1 shrink-0 cursor-pointer shadow-inner",
            aiEnabled ? "bg-emerald-500" : "bg-slate-200 dark:bg-[#444746]"
          )}
        >
          <div className={cn(
            "w-4 h-4 bg-white dark:bg-[#131314] rounded-full transition-transform shadow-md",
            aiEnabled ? "translate-x-6" : "translate-x-0"
          )} />
        </button>
      </Card>

      {/* Config Panel */}
      <Card className="p-6 rounded-[28px] border border-slate-200/80 dark:border-[#303134] shadow-sm bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md space-y-6">
        <button
          onClick={() => setShowConfigPanel(!showConfigPanel)}
          className="flex justify-between items-center w-full text-left focus:outline-none"
        >
          <div className="flex items-center gap-2.5">
            <Sliders size={18} className="text-blue-500 dark:text-[#A8C7FA]" />
            <h4 className="font-extrabold text-[15px] uppercase tracking-wider text-slate-900 dark:text-white">Configuration Prompt & Parameters</h4>
          </div>
          <span className="text-[12px] text-blue-500 dark:text-[#A8C7FA] font-black hover:underline transition-all">
            {showConfigPanel ? "Hide Config" : "Show Config"}
          </span>
        </button>

        {showConfigPanel && (
          <div className="space-y-5 pt-2 border-t border-slate-100 dark:border-[#303134]">
            {/* Model Choice */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest flex items-center gap-1.5">
                <Cpu size={14} /> LLM Model Select
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', desc: 'Fast & Efficient' },
                  { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', desc: 'Complex reasoning' }
                ].map(model => (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setAiModel(model.id)}
                    className={cn(
                      "p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.98]",
                      aiModel === model.id
                        ? "border-blue-500 bg-blue-500/5 text-blue-600 dark:border-[#A8C7FA] dark:bg-[#A8C7FA]/5 dark:text-[#A8C7FA]"
                        : "border-slate-200 dark:border-[#303134] bg-slate-50 dark:bg-[#131314]/80 text-slate-600 dark:text-[#C4C7C5]"
                    )}
                  >
                    <p className="font-black text-[13px]">{model.label}</p>
                    <p className="text-[10px] opacity-75 mt-1 font-semibold">{model.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Temperature Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest flex items-center gap-1.5">
                  <Sliders size={14} /> Creativity Temp ({aiTemperature})
                </label>
                <span className="font-bold text-slate-400">
                  {aiTemperature <= 0.3 ? 'Deterministic' : aiTemperature >= 0.9 ? 'Creative' : 'Balanced'}
                </span>
              </div>
              <input
                type="range" min="0.0" max="1.5" step="0.1"
                value={aiTemperature}
                onChange={(e) => setAiTemperature(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-100 dark:bg-[#282A2C] rounded-lg appearance-none cursor-pointer accent-blue-500 dark:accent-[#A8C7FA]"
              />
            </div>

            {/* System Instruction */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest flex items-center gap-1.5">
                <Bot size={14} /> System Persona Prompt Instruction
              </label>
              <textarea
                rows={4}
                value={aiSystemInstruction}
                onChange={(e) => setAiSystemInstruction(e.target.value)}
                className="w-full p-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[13px] font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-y"
              />
            </div>

            <button
              onClick={handleSaveAiConfig}
              disabled={isSavingAi}
              className="w-full sm:w-auto px-6 h-12 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] font-black text-xs transition-all active:scale-[0.98] shadow-sm disabled:opacity-40"
            >
              {isSavingAi ? 'Saving...' : aiSaveSuccess ? '✓ Config Saved!' : 'Save & Publish AI Co-pilot'}
            </button>
          </div>
        )}
      </Card>

      {/* AI Sandbox */}
      <Section title="Gemini Sandbox Tester">
        <Card className="flex flex-col h-[400px] border border-slate-200/80 dark:border-[#303134] bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md overflow-hidden rounded-[28px] p-0 shadow-sm mt-3">
          <div className="flex justify-between items-center p-4 border-b border-slate-100 dark:border-[#303134] bg-slate-50 dark:bg-[#282A2C]/40 shrink-0">
            <span className="text-xs font-black text-slate-500 dark:text-[#C4C7C5] flex items-center gap-1.5">
              <Sparkles size={14} className="text-blue-500" />
              Simulated Live Chat Testing Sandbox
            </span>
            {sandboxMessages.length > 0 && (
              <button 
                onClick={() => setSandboxMessages([])} 
                className="text-xs font-black text-rose-500 flex items-center gap-1 hover:underline active:scale-95 transition-all"
              >
                <Trash2 size={12} /> Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 flex flex-col no-scrollbar bg-slate-50/50 dark:bg-[#131314]/20">
            {sandboxMessages.length === 0 ? (
              <div className="m-auto text-center max-w-[80%] space-y-2 py-8">
                <p className="text-[14px] font-black text-slate-900 dark:text-white">AI Sandbox Playground</p>
                <p className="text-[12px] text-slate-500 dark:text-[#C4C7C5] font-semibold leading-relaxed">
                  Ask questions like <em>"Layanan apa saja yang ada?"</em> or <em>"Lokasi di mana?"</em> to evaluate Gemini responses based on current shop data.
                </p>
              </div>
            ) : (
              sandboxMessages.map((msg, index) => (
                <div
                  key={index}
                  className={cn(
                    "max-w-[85%] px-4 py-2.5 text-[13px] leading-relaxed rounded-2xl shadow-sm",
                    msg.sender === 'user'
                      ? "bg-blue-500 text-white self-end rounded-br-none font-bold"
                      : "bg-white dark:bg-[#282A2C] text-slate-900 dark:text-[#E3E3E3] self-start rounded-bl-none border border-slate-100 dark:border-[#444746] font-medium"
                  )}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              ))
            )}
            {isTestingAi && (
              <div className="bg-white dark:bg-[#282A2C] text-slate-500 dark:text-[#E3E3E3] self-start rounded-2xl rounded-bl-none border border-slate-100 dark:border-[#444746] px-4 py-2.5 max-w-[85%] flex items-center gap-2 font-medium shadow-sm">
                <span className="text-[12px] text-slate-400">Gemini is responding</span>
                <span className="flex gap-0.5 pt-1.5">
                  <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-[#A8C7FA] rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-[#A8C7FA] rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-[#A8C7FA] rounded-full animate-bounce [animation-delay:0.4s]" />
                </span>
              </div>
            )}
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-[#303134] bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md flex gap-2.5 items-center">
            <input
              type="text"
              placeholder="Type test question..."
              value={sandboxInput}
              onChange={e => setSandboxInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && sandboxInput.trim() && !isTestingAi) {
                  handleTestSandbox();
                }
              }}
              disabled={isTestingAi}
              className="flex-1 bg-slate-50 dark:bg-[#131314]/80 rounded-2xl px-4 py-2.5 text-[14px] outline-none border border-slate-200 dark:border-[#303134] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-900 dark:text-white"
            />
            <button
              onClick={handleTestSandbox}
              disabled={!sandboxInput.trim() || isTestingAi}
              className="w-10 h-10 rounded-2xl bg-blue-500 hover:bg-blue-600 dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] text-white dark:text-slate-900 flex items-center justify-center shrink-0 disabled:opacity-40 disabled:hover:bg-blue-500 transition-transform active:scale-95 cursor-pointer shadow-sm"
            >
              <Send size={15} />
            </button>
          </div>
        </Card>
      </Section>
    </div>
  );
}
