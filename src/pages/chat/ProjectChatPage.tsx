import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Search, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import type { Project, ProjectFile, ProjectMessage } from '../../types';
import { downloadFile } from '../../utils/fileDownload';
import {
  getSentMessageEffects,
  filterProjectChannels,
  getProjectMessageAuthor,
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
  const [projectSearch, setProjectSearch] = useState('');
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
  const filteredProjects = filterProjectChannels(projects, projectSearch);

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
    <section className="mx-auto flex min-h-[calc(100dvh-180px)] w-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:flex-row">
      <aside className="flex max-h-72 w-full shrink-0 flex-col border-b border-slate-200 bg-white md:max-h-none md:w-80 md:border-b-0 md:border-r">
        <header className="px-5 pb-4 pt-5">
          <h1 className="text-xl font-bold text-slate-900">Chats</h1>
          <p className="mt-1 text-sm text-slate-500">Project conversations</p>
        </header>
        <label className="relative mx-4 mb-4 block">
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search project chats"
            placeholder="Search projects..."
            value={projectSearch}
            onChange={event => setProjectSearch(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <nav aria-label="Project chats" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {projectsLoading && (
            <p className="px-3 py-4 text-sm text-slate-500" role="status">Loading project chats...</p>
          )}
          {projectsError && <p className="px-3 py-4 text-sm text-rose-600" role="alert">{projectsError}</p>}
          {!projectsLoading && !projectsError && projects.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-500">No projects available.</p>
          )}
          {!projectsLoading && !projectsError && projects.length > 0 && filteredProjects.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-500">No projects match your search.</p>
          )}
          <ul className="space-y-1">
            {filteredProjects.map(project => (
              <li key={project.projectId}>
                <button
                  type="button"
                  aria-pressed={selectedProjectId === project.projectId}
                  onClick={() => setSelectedProjectId(project.projectId)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                    selectedProjectId === project.projectId
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    selectedProjectId === project.projectId
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {project.avatarText}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{project.name}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">Project chat</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="flex min-h-[24rem] min-w-0 flex-1 flex-col">
        <header className="flex min-h-[76px] items-center border-b border-slate-100 px-5 py-4 sm:px-7">
          {selectedProject ? (
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                {selectedProject.avatarText}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900">{selectedProject.name}</h2>
                <p className="text-xs text-slate-500">Project conversation</p>
              </div>
            </div>
          ) : (
            <div>
              <h2 className="text-base font-semibold text-slate-900">Project conversation</h2>
              <p className="text-xs text-slate-500">Select a project to view its chat</p>
            </div>
          )}
        </header>

        <div
          ref={conversationRef}
          role="log"
          aria-label="Project conversation"
          aria-live="polite"
          aria-busy={messagesLoading || sending}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-slate-50/60 px-4 py-6 sm:px-8 sm:py-8"
        >
          {selectedProject && messagesLoading && (
            <p className="py-12 text-center text-sm text-slate-500" role="status">Loading messages...</p>
          )}
          {selectedProject && messagesError && (
            <p className="py-12 text-center text-sm text-rose-600" role="alert">{messagesError}</p>
          )}
          {selectedProject && !messagesLoading && !messagesError && messages.length === 0 && (
            <p className="py-12 text-center text-sm text-slate-500">No messages in this project yet.</p>
          )}
          {!selectedProject && !projectsLoading && !projectsError && projects.length > 0 && (
            <p className="py-12 text-center text-sm text-slate-500">Select a project to view its conversation.</p>
          )}
          {messages.map(message => {
            const author = getProjectMessageAuthor(message, user);
            const messageTime = getMessageTime(message.created_at);

            return (
              <div key={message.id} className={`flex items-end gap-3 ${author.isMine ? 'flex-row-reverse' : ''}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-xs font-semibold text-blue-600">
                  {author.avatarUrl
                    ? <img src={author.avatarUrl} alt="" className="h-full w-full object-cover" />
                    : author.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className={`flex max-w-[85%] flex-col ${author.isMine ? 'items-end' : 'items-start'}`}>
                  <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-slate-500">
                    <span className="font-semibold">{author.name}</span>
                    {messageTime && <time dateTime={message.created_at}>{messageTime}</time>}
                  </div>
                  <div className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                    author.isMine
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
                          author.isMine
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
      </div>
    </section>
  );
};
