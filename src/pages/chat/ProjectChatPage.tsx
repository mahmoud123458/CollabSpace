import React, { useState, useEffect } from 'react';
import {
  Search,
  Send,
  Paperclip,
  CheckCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';

interface ChatItem {
  id: number | string;
  type: 'channel' | 'dm';
  name: string;
  subname?: string;
  avatarText: string;
  avatarImg?: string;
  lastMessage: string;
  time: string;
}

const CHAT_LIST: ChatItem[] = [
  {
    id: 'ch-1',
    type: 'channel',
    name: 'Pet website Project',
    subname: 'Public Channel',
    avatarText: 'P',
    lastMessage: 'We need to improve performance',
    time: '5:22 pm',
  },
  {
    id: 'ch-2',
    type: 'channel',
    name: 'Pet website Project',
    subname: 'Public Channel',
    avatarText: 'P',
    lastMessage: 'We need to improve performance',
    time: '5:22 pm',
  },
  {
    id: 'dm-1',
    type: 'dm',
    name: 'Mohamed Ahmed',
    avatarText: 'M',
    lastMessage: 'Yes, we can do this and e..',
    time: '5:22 pm',
  },
  {
    id: 'dm-2',
    type: 'dm',
    name: 'Salah Ali',
    avatarText: 'S',
    lastMessage: 'Please try and do this and e..',
    time: '7:22 pm',
  },
  {
    id: 'dm-3',
    type: 'dm',
    name: 'Ramzy Khaled',
    avatarText: 'R',
    lastMessage: 'I don’t know and e..',
    time: '5:22 pm',
  },
];

export const ProjectChatPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [selectedChat, setSelectedChat] = useState<ChatItem | null>(CHAT_LIST[0]);
  const [messages, setMessages] = useState<any[]>([
    { id: 1, sender: 'Mohamed Ahmed', text: 'Hey team, welcome to the project channel!', time: '5:15 pm', isMe: false },
    { id: 2, sender: 'You', text: 'Thanks! Working on the frontend Figma layouts right now.', time: '5:20 pm', isMe: true },
    { id: 3, sender: 'Mohamed Ahmed', text: 'We need to improve performance on the dashboard chart.', time: '5:22 pm', isMe: false },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [search, setSearch] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const newMsg = {
      id: Date.now(),
      sender: user?.name || 'You',
      text: inputMessage,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true,
    };

    setMessages(prev => [...prev, newMsg]);
    setInputMessage('');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex min-h-[680px] font-sans">
      
      {/* ─── LEFT PANEL: Chats List (Matching Figma chat.png) ─── */}
      <div className="w-80 sm:w-96 border-r border-slate-200/90 flex flex-col p-6 space-y-6 shrink-0">
        
        {/* Title + Search Icon */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Chats
          </h1>
          <button className="p-1 text-slate-400 hover:text-black">
            <Search size={18} />
          </button>
        </div>

        {/* Section: inbox */}
        <div>
          <h3 className="text-base font-bold text-slate-800 mb-1">inbox</h3>
          <h4 className="text-sm font-bold text-slate-700">Project Chats</h4>
        </div>

        {/* Section: Recent */}
        <div className="flex-1 overflow-y-auto space-y-4">
          <h3 className="text-2xl font-black text-slate-900 border-b border-slate-100 pb-2">
            Recent
          </h3>

          <div className="space-y-3">
            {CHAT_LIST.map((c) => {
              const active = selectedChat?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedChat(c)}
                  className={`p-3 rounded-2xl flex items-start gap-3 cursor-pointer transition-all ${
                    active ? 'bg-slate-50 border border-slate-200' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 shrink-0">
                    {c.avatarText}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 truncate">{c.name}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{c.time}</span>
                    </div>
                    {c.subname && (
                      <span className="text-[10px] text-slate-400 block">{c.subname}</span>
                    )}
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{c.lastMessage}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* ─── RIGHT PANEL: Conversation Stream or Select Chat ─── */}
      <div className="flex-1 flex flex-col justify-between bg-slate-50/30">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-5 border-b border-slate-200/90 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
                  {selectedChat.avatarText}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{selectedChat.name}</h3>
                  <span className="text-[11px] text-slate-400">{selectedChat.subname || 'Direct Message'}</span>
                </div>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold text-slate-600">{m.sender}</span>
                    <span className="text-[10px] text-slate-400">{m.time}</span>
                  </div>
                  <div
                    className={`max-w-md p-3.5 rounded-2xl text-xs font-medium ${
                      m.isMe
                        ? 'bg-[#0062FF] text-white rounded-tr-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-4 bg-white border-t border-slate-200/90">
              <form onSubmit={handleSend} className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  className="flex-1 bg-[#F3F4F6] rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="p-2.5 bg-[#0062FF] hover:bg-[#0052D4] text-white rounded-xl shadow-md transition-all shrink-0"
                >
                  <Send size={15} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-xl font-bold text-slate-400">Select Chat</span>
          </div>
        )}
      </div>

    </div>
  );
};
