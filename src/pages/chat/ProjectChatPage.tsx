import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import type { Project, ProjectFile, ProjectMessage } from '../../types';
import { downloadFile } from '../../utils/fileDownload';
import {
  getSentMessageEffects,
  toProjectChannels,
  unwrapApiItem,
  unwrapApiList,
  type ProjectChannel,
} from './projectChatModel';

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function getMessageTime(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const ProjectChatPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectChannel[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [projectsError, setProjectsError] = useState('');
  const [messagesError, setMessagesError] = useState('');
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const requestId = useRef(0);
  const selectedProjectIdRef = useRef<number | null>(null);
  const inputMessageRef = useRef('');
  const conversationRef = useRef<HTMLDivElement>(null);
  selectedProjectIdRef.current = selectedProjectId;
  inputMessageRef.current = inputMessage;

  const loadProjects = useCallback(async () => {
    setProjectsLoading(true);
    try {
      const response = await api.getProjects({ per_page: 100 });
      const channels = toProjectChannels(unwrapApiList<Project>(response));
      setProjects(channels);
      setProjectsError('');
      setSelectedProjectId(current => current !== null && channels.some(channel => channel.projectId === current)
        ? current
        : channels[0]?.projectId ?? null);
    } catch (requestError: unknown) {
      const message = getErrorMessage(requestError, 'Failed to load project chats.');
      setProjectsError(message);
      setProjects([]);
      setSelectedProjectId(null);
      toast(message, 'error');
    } finally {
      setProjectsLoading(false);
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
        if (requestId.current !== currentRequestId || selectedProjectIdRef.current !== selectedProjectId) return;
        setMessages(unwrapApiList<ProjectMessage>(response));
      })
      .catch((requestError: unknown) => {
        if (requestId.current !== currentRequestId || selectedProjectIdRef.current !== selectedProjectId) return;
        const message = getErrorMessage(requestError, 'Failed to load messages.');
        setMessagesError(message);
        toast(message, 'error');
      })
      .finally(() => {
        if (requestId.current === currentRequestId && selectedProjectIdRef.current === selectedProjectId) {
          setMessagesLoading(false);
        }
      });

    return () => {
      if (requestId.current === currentRequestId) requestId.current++;
    };
  }, [selectedProjectId, toast]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
  }, [messages, messagesLoading]);

  const selectedProject = projects.find(channel => channel.projectId === selectedProjectId) ?? null;

  const handleSend = async (event: React.FormEvent<HTMLFormElement>) => {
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
    } catch (requestError: unknown) {
      toast(getErrorMessage(requestError, 'Failed to send message.'), 'error');
    } finally {
      setSending(false);
    }
  };

  const handleFileDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    try {
      await downloadFile(file.id, file.file_name || file.name || 'download');
    } catch (requestError: unknown) {
      toast(getErrorMessage(requestError, 'Failed to download attachment.'), 'error');
    } finally {
      setDownloadingFileId(null);
    }
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-180px)] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Chats</h1>
          <p className="text-sm text-slate-500">Project conversations</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <span>Project</span>
          <select
            aria-label="Select project chat"
            value={selectedProjectId ?? ''}
            onChange={event => setSelectedProjectId(Number(event.target.value))}
            disabled={projectsLoading || projects.length === 0}
            className="max-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          >
            {projects.map(project => (
              <option key={project.projectId} value={project.projectId}>{project.name}</option>
            ))}
          </select>
        </label>
      </header>

      <div
        ref={conversationRef}
        role="log"
        aria-label="Project conversation"
        aria-live="polite"
        aria-busy={messagesLoading || sending}
        className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/60 px-4 py-6 sm:px-8 sm:py-8"
      >
        {projectsLoading && <p className="py-12 text-center text-sm text-slate-500" role="status">Loading project chats...</p>}
        {projectsError && <p className="py-12 text-center text-sm text-rose-600" role="alert">{projectsError}</p>}
        {!projectsLoading && !projectsError && projects.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-500">No projects available.</p>
        )}
        {selectedProject && messagesLoading && (
          <p className="py-12 text-center text-sm text-slate-500" role="status">Loading messages...</p>
        )}
        {selectedProject && messagesError && (
          <p className="py-12 text-center text-sm text-rose-600" role="alert">{messagesError}</p>
        )}
        {selectedProject && !messagesLoading && !messagesError && messages.length === 0 && (
          <p className="py-12 text-center text-sm text-slate-500">No messages in this project yet.</p>
        )}
        {messages.map(message => {
          const isMe = message.user_id === user?.id;
          const senderName = isMe ? user?.name || 'You' : message.user?.name || 'Project member';
          const avatarUrl = isMe ? user?.avatar_url : message.user?.avatar_url;
          const messageTime = getMessageTime(message.created_at);

          return (
            <div key={message.id} className={`flex items-end gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-xs font-semibold text-blue-600">
                {avatarUrl
                  ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  : senderName.trim().charAt(0).toUpperCase()}
              </span>
              <div className={`flex max-w-[85%] flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-slate-500">
                  <span className="font-semibold">{senderName}</span>
                  {messageTime && <time dateTime={message.created_at}>{messageTime}</time>}
                </div>
                <div className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                  isMe
                    ? 'rounded-br-md bg-blue-600 text-white'
                    : 'rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm'
                }`}>
                  {message.message}
                  {message.file_attachment && (
                    <button
                      type="button"
                      onClick={() => void handleFileDownload(message.file_attachment!)}
                      disabled={downloadingFileId === message.file_attachment.id}
                      className={`mt-3 flex max-w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                        isMe
                          ? 'border-white/30 bg-white/10 hover:bg-white/20'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <FileText size={15} aria-hidden="true" />
                      <span className="min-w-0 truncate">
                        {downloadingFileId === message.file_attachment.id
                          ? 'Downloading...'
                          : message.file_attachment.file_name || message.file_attachment.name}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {sending && <p className="text-center text-xs text-slate-500" role="status">Sending message...</p>}
      </div>

      <div className="border-t border-slate-100 bg-white px-4 py-4 sm:px-7 sm:py-5">
        <form onSubmit={handleSend} className="mx-auto flex max-w-4xl items-center gap-3">
          <label className="sr-only" htmlFor="project-chat-message">Message to project</label>
          <input
            id="project-chat-message"
            type="text"
            aria-label="Type a message"
            placeholder={selectedProject ? `Message ${selectedProject.name}...` : 'Select a project to start chatting...'}
            value={inputMessage}
            onChange={event => setInputMessage(event.target.value)}
            disabled={!selectedProject || sending}
            className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!selectedProject || sending || !inputMessage.trim()}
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
