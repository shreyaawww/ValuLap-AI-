import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, Loader2, Send, Trash2, User as UserIcon } from 'lucide-react';
import {
  AssistantChatMessage,
  LaptopSpecInput,
  SavedPrediction,
} from '../../shared/types';
import { formatInr, formatStorageLabel } from '../../shared/validation';
import { getSavedPredictions } from '../lib/historyStorage';
import { AssistantGuideIllustration } from '../components/LaptopIllustration';

const SUGGESTED_QUESTIONS = [
  'Is this laptop worth its asking price?',
  'What should I check before buying a used laptop?',
  'How does laptop age affect resale value?',
  'Which specifications matter most?',
  'What should I inspect before selling my laptop?',
];

export function AssistantPage() {
  const location = useLocation();
  const routeState = location.state as {
    laptopContext?: {
      specs: LaptopSpecInput;
      estimatedPriceInr?: number;
      isDemoMode?: boolean;
    };
  } | null;

  const [savedHistory, setSavedHistory] = useState<SavedPrediction[]>([]);
  const [selectedContextId, setSelectedContextId] = useState<string>(
    routeState?.laptopContext ? 'attached' : 'none'
  );
  const [askingPriceInput, setAskingPriceInput] = useState<string>('');
  const [messages, setMessages] = useState<AssistantChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your ValuLap AI laptop buying and selling guide. Ask me about checking a seller’s asking price, comparing hardware specs, or inspecting a used laptop in India.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSavedHistory(getSavedPredictions());
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const resolveActiveContext = () => {
    const askingNum = askingPriceInput.trim() ? Number(askingPriceInput) : undefined;
    const validAsking =
      askingNum !== undefined && Number.isFinite(askingNum) && askingNum > 0
        ? askingNum
        : undefined;

    if (selectedContextId === 'attached' && routeState?.laptopContext) {
      return {
        ...routeState.laptopContext,
        askingPriceInr: validAsking,
      };
    }

    const found = savedHistory.find((item) => item.id === selectedContextId);
    if (found) {
      return {
        specs: found.specs,
        estimatedPriceInr: found.estimatedPriceInr,
        isDemoMode: found.isDemoMode,
        askingPriceInr: validAsking,
      };
    }

    return validAsking ? { askingPriceInr: validAsking } : null;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMsg: AssistantChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, content: m.content })),
          laptopContext: resolveActiveContext(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Assistant could not respond.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          createdAt: new Date().toISOString(),
          source: data.source,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Sorry, something went wrong while contacting the assistant.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Chat cleared. Ask any question about used laptop pricing, inspection checks, or hardware tradeoffs.',
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  const activeCtx = resolveActiveContext();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#38BDF8] uppercase">
          AI Buying Assistant
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
          Your Personal Laptop Buying Assistant.
        </h1>
        <p className="max-w-2xl text-sm text-[#94A3B8] sm:text-base">
          Get structured guidance on seller asking prices, specification tradeoffs, and pre-purchase
          inspections. Model estimates are analytical approximations, never physical guarantees.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Context & Guide Panel */}
        <aside className="revalue-card p-6 lg:col-span-4 space-y-6">
          <AssistantGuideIllustration />

          <div className="space-y-3 border-t border-[#24324B] pt-4">
            <label
              htmlFor="assistant-context-select"
              className="block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
            >
              Attach Laptop Context (Optional)
            </label>
            <select
              id="assistant-context-select"
              value={selectedContextId}
              onChange={(e) => setSelectedContextId(e.target.value)}
              className="w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3 py-2.5 text-xs text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="none">No specific laptop attached</option>
              {routeState?.laptopContext && (
                <option value="attached">
                  Current Prediction: {routeState.laptopContext.specs.brand}{' '}
                  {routeState.laptopContext.specs.processorSeries} (
                  {formatInr(routeState.laptopContext.estimatedPriceInr || 0)})
                </option>
              )}
              {savedHistory.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.specs.brand} {item.specs.processorSeries} · {item.specs.ramGb}GB (
                  {formatInr(item.estimatedPriceInr)})
                </option>
              ))}
            </select>

            <div>
              <label
                htmlFor="asking-price-input"
                className="mb-1 block text-xs font-medium text-[#94A3B8]"
              >
                Seller Asking Price in ₹ (Optional)
              </label>
              <input
                id="asking-price-input"
                type="number"
                min={0}
                value={askingPriceInput}
                onChange={(e) => setAskingPriceInput(e.target.value)}
                placeholder="e.g. 32000"
                className="w-full rounded-xl border border-[#24324B] bg-[#080D19] px-3 py-2 text-xs text-[#F8FAFC] font-mono-tabular focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            {activeCtx && 'specs' in activeCtx && activeCtx.specs && (
              <div className="rounded-xl border border-[#24324B] bg-[#080D19] p-3 text-xs text-[#94A3B8] space-y-1">
                <p className="font-semibold text-[#F8FAFC]">
                  {activeCtx.specs.brand} · {activeCtx.specs.processorSeries}
                </p>
                <p>
                  {activeCtx.specs.ageYears} yrs · {activeCtx.specs.ramGb}GB RAM ·{' '}
                  {formatStorageLabel(activeCtx.specs.storageGb)} {activeCtx.specs.storageType}
                </p>
                {activeCtx.estimatedPriceInr && (
                  <p className="text-[#2DD4BF] font-mono-tabular">
                    Model Estimate: {formatInr(activeCtx.estimatedPriceInr)}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-[#24324B] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Suggested Questions
            </p>
            <div className="flex flex-col gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={isSending}
                  className="text-left rounded-xl border border-[#24324B] bg-[#080D19] px-3.5 py-2.5 text-xs text-[#F8FAFC] hover:border-[#38BDF8]/60 hover:bg-[#162138] transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Chat Window */}
        <section className="revalue-card lg:col-span-8 flex flex-col h-[640px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#24324B] px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#080D19] border border-[#24324B] text-[#38BDF8]">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">ValuLap Buying Guide</h2>
                <p className="text-[11px] text-[#94A3B8]">
                  Distinguishes ML estimates from general buyer guidance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#24324B] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#38BDF8]/50 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Chat</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                      isUser
                        ? 'border-[#A78BFA]/40 bg-[#7C3AED]/20 text-[#A78BFA]'
                        : 'border-[#38BDF8]/40 bg-[#080D19] text-[#38BDF8]'
                    }`}
                  >
                    {isUser ? (
                      <UserIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-[#7C3AED]/25 border border-[#A78BFA]/35 text-[#F8FAFC]'
                        : 'bg-[#080D19] border border-[#24324B] text-[#F8FAFC]'
                    }`}
                  >
                    {msg.content}
                    {msg.source === 'fallback' && (
                      <span className="mt-2 block text-[11px] text-[#94A3B8]">
                        Rule-based guidance fallback (live Gemini API key not configured)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#38BDF8]/40 bg-[#080D19] text-[#38BDF8]">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#24324B] bg-[#080D19] px-4 py-3 text-xs text-[#94A3B8]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#38BDF8]" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="border-t border-[#24324B] bg-[#0B1120] p-4 flex items-center gap-3"
          >
            <label htmlFor="assistant-chat-input" className="sr-only">
              Type your question
            </label>
            <input
              id="assistant-chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a laptop price, inspection checklist, or specs..."
              className="flex-1 rounded-xl border border-[#24324B] bg-[#080D19] px-4 py-3 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8]/70 focus:border-[#38BDF8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="revalue-cta-gradient inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
