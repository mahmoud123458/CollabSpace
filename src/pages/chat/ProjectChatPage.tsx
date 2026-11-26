import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import type { Project, ProjectMessage } from '../../types';
import {
  filterProjectChannels,
  getSentMessageEffects,
  toProjectChannels,
  unwrapApiItem,
  unwrapApiList,
  type ProjectChannel,
} from './projectChatModel';

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export const ProjectChatPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectChannel[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [search, setSearch] = useState('');
  const [projectsError, setProjectsError] = useState('');
  const [messagesError, setMessagesError] = useState('');
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const requestId = useRef(0);
  const selectedProjectIdRef = useRef<number | null>(null);
  const inputMessageRef = useRef('');
  selectedProjectIdRef.current = selectedProjectId;
  inputMessageRef.current = inputMessage;

  const loadProjects = useCallback(async () => {
    try {
      const response = await api.getProjects({ per_page: 100 });
      const channels = toProjectChannels(unwrapApiList<Project>(response));
      setProjects(channels);
      setProjectsError('');
      setSelectedProjectId(current => current !== null && channels.some(channel => channel.projectId === current)
        ? current
        : channels[0]?.projectId ?? null);
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Failed to load projects.');
      setProjectsError(message);
      toast(message, 'error');
    }
  }, [toast]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    if (selectedProjectId === null) {
      setMessages([]);
      setMessagesError('');
      setMessagesLoading(false);
      return;
    }

    setMessages([]);
    setMessagesError('');
    setMessagesLoading(true);
    void api.getProjectMessages(selectedProjectId)
      .then(response => {
        if (requestId.current !== currentRequestId) return;
        setMessages(unwrapApiList<ProjectMessage>(response));
      })
      .catch((error: unknown) => {
        if (requestId.current !== currentRequestId) return;
        const message = getErrorMessage(error, 'Failed to load messages.');
        setMessagesError(message);
        toast(message, 'error');
      })
      .finally(() => {
        if (requestId.current === currentRequestId) setMessagesLoading(false);
      });

    return () => {
      if (requestId.current === currentRequestId) requestId.current++;
    };
  }, [selectedProjectId, toast]);

  const selectedProject = projects.find(channel => channel.projectId === selectedProjectId) ?? null;
  const filteredProjects = filterProjectChannels(projects, search);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    const submittedMessage = inputMessage.trim();
    const targetProjectId = selectedProjectId;
    if (!submittedMessage || targetProjectId === null || sending) return;

    setSending(true);
    try {
      const response = await api.sendMessage(targetProjectId, { message: submittedMessage });
      const sentMessage = unwrapApiItem<ProjectMessage>(response);
      if (!sentMessage?.id) throw new Error('The server did not return the sent message.');
      const effects = getSentMessageEffects(
        selectedProjectIdRef.current,
        targetProjectId,
        inputMessageRef.current,
        submittedMessage,
      );
      if (effects.appendToCurrentProject) setMessages(current => [...current, sentMessage]);
      if (effects.clearDraft) setInputMessage('');
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Failed to send message.');
      toast(message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex min-h-[680px] font-sans">
      <div className="w-80 sm:w-96 border-r border-slate-200/90 flex flex-col p-6 space-y-6 shrink-0">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Chats</h1>
        <div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Inbox</h3>
          <h4 className="text-sm font-bold text-slate-700">Project Chats</h4>
        </div>
        <div className="flex-1 overflow-y-auto space-y-4">
          <h3 className="text-2xl font-black text-slate-900 border-b border-slate-100 pb-2">Recent</h3>
          <input
            type="search"
            aria-label="Search project chats"
            placeholder="Search project chats..."
            value={search}
            onChange={event => setSearch(event.target.value)}
            className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {projectsError && <p role="alert" className="text-sm text-red-600">{projectsError}</p>}
          {!projectsError && projects.length === 0 && <p className="text-sm text-slate-500">No projects available.</p>}
          <div className="space-y-3">
            {filteredProjects.map(project => (
              <button
                type="button"
                key={project.id}
                onClick={() => setSelectedProjectId(project.projectId)}
                aria-pressed={selectedProjectId === project.projectId}
                className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition-all ${
                  selectedProjectId === project.projectId ? 'bg-slate-50 border border-slate-200' : 'hover:bg-slate-50/60'
                }`}
              >
                <span className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-700 shrink-0">
                  {project.avatarText || '#'}
                </span>
                <span className="font-bold text-sm text-slate-900 truncate">{project.name}</span>
              </button>
            ))}
            {!projectsError && projects.length > 0 && filteredProjects.length === 0 && (
              <p className="text-sm text-slate-500">No projects match your search.</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between bg-slate-50/30 min-w-0">
        {selectedProject ? (
          <>
            <div className="p-5 border-b border-slate-200/90 bg-white flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs text-slate-700">
                {selectedProject.avatarText || '#'}
              </span>
              <div>
                <h3 className="font-bold text-sm text-slate-900">{selectedProject.name}</h3>
                <span className="text-[11px] text-slate-400">Project channel</span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messagesLoading && <p className="text-center text-sm text-slate-500">Loading messages...</p>}
              {messagesError && <p role="alert" className="text-center text-sm text-red-600">{messagesError}</p>}
              {!messagesLoading && !messagesError && messages.length === 0 && (
                <p className="text-center text-sm text-slate-500">No messages in this project yet.</p>
              )}
              {messages.map(message => {
                const isMe = message.user_id === user?.id;
                return (
                  <div key={message.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-slate-600">{isMe ? 'You' : message.user?.name || 'Project member'}</span>
                      <span className="text-[10px] text-slate-400">
                        {message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <div className={`max-w-md p-3.5 rounded-2xl text-xs font-medium ${
                      isMe ? 'bg-[#0062FF] text-white rounded-tr-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                    }`}>
                      {message.message}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 bg-white border-t border-slate-200/90">
              <form onSubmit={handleSend} className="flex items-center gap-3">
                <input
                  type="text"
                  aria-label="Type a message"
                  placeholder="Type a message..."
                  value={inputMessage}
                  onChange={event => setInputMessage(event.target.value)}
                  disabled={sending}
                  className="flex-1 bg-[#F3F4F6] rounded-xl px-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={sending || !inputMessage.trim()}
                  className="p-2.5 bg-[#0062FF] hover:bg-[#0052D4] text-white rounded-xl shadow-md transition-all shrink-0 disabled:opacity-50"
                >
                  <Send size={15} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-xl font-bold text-slate-400">
              {projectsError ? 'Projects are unavailable' : 'Select a project to view its chat'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
