import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { api } from '../../services/api';
import { getAIResponseText } from './aiChatModel';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
}

export const AIChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextMessageId = useRef(0);
  const conversationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, sending]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submittedPrompt = prompt.trim();
    if (!submittedPrompt || sending) return;

    setPrompt('');
    setError(null);
    setMessages(current => [
      ...current,
      { id: nextMessageId.current++, role: 'user', text: submittedPrompt },
    ]);
    setSending(true);

    try {
      const response = await api.askAI(submittedPrompt);
      const answer = getAIResponseText(response);
      if (!answer) {
        setError('The AI service did not return an answer.');
        return;
      }

      setMessages(current => [
        ...current,
        { id: nextMessageId.current++, role: 'assistant', text: answer },
      ]);
    } catch (requestError: unknown) {
      const message = requestError instanceof Error ? requestError.message.trim() : '';
      setError(message || 'Unable to reach the AI service. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-230px)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Sparkles size={21} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Ask AI</h1>
          <p className="text-sm text-slate-500">Your workspace assistant</p>
        </div>
      </header>

      <div
        ref={conversationRef}
        role="log"
        aria-label="AI conversation"
        aria-live="polite"
        aria-busy={sending}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8"
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center px-2 text-center">
            <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
              <Bot size={32} aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">How can I help you today?</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Ask a question about your workspace, projects, or tasks.
            </p>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
            {messages.map(message => (
              <div
                key={message.id}
                className={`flex items-start gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  message.role === 'user'
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-blue-50 text-blue-600'
                }`}>
                  {message.role === 'user'
                    ? <User size={17} aria-hidden="true" />
                    : <Bot size={18} aria-hidden="true" />}
                </span>
                <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === 'user'
                    ? 'rounded-tr-md bg-blue-600 text-white'
                    : 'rounded-tl-md bg-slate-50 text-slate-800'
                }`}>
                  {message.text}
                </p>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-3 text-sm text-slate-500" role="status">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <Sparkles size={17} aria-hidden="true" />
                </span>
                <span>Thinking...</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-white px-4 py-4 sm:px-7 sm:py-5">
        {error && (
          <p role="alert" className="mx-auto mb-3 max-w-3xl text-sm text-rose-600">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="mx-auto flex max-w-3xl items-center gap-3">
          <label className="sr-only" htmlFor="ai-chat-prompt">Ask a question</label>
          <input
            id="ai-chat-prompt"
            type="text"
            value={prompt}
            onChange={event => setPrompt(event.target.value)}
            placeholder="Ask anything about your workspace..."
            className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={sending || !prompt.trim()}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={17} aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
};
