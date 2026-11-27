import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Video,
  X,
  Clock,
} from 'lucide-react';
import { api } from '../../services/api';
import type { Meeting, Project } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { buildCalendarDays, parseMeetingDate } from './meetingCalendar';

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function displayTime(value?: string | null): string {
  return value ? value.slice(0, 5) : '—';
}

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const MeetingsPage: React.FC = () => {
  const { toast } = useToast();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [meetingsError, setMeetingsError] = useState<string | null>(null);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('week');
  const [anchorDate, setAnchorDate] = useState(() => new Date());

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [projectId, setProjectId] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setMeetingsError(null);
    setProjectsError(null);
    const [meetingResult, projectResult] = await Promise.allSettled([
      api.getMeetings({ per_page: 100 }),
      api.getProjects({ per_page: 50 }),
    ]);

    if (meetingResult.status === 'fulfilled') {
      const data = meetingResult.value?.data;
      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setMeetings(list);
    } else {
      setMeetings([]);
      const message = requestError(meetingResult.reason, 'Failed to load meetings.');
      setMeetingsError(message);
      toast(message, 'error');
    }

    if (projectResult.status === 'fulfilled') {
      const data = projectResult.value?.data;
      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setProjects(list);
    } else {
      setProjects([]);
      const message = requestError(projectResult.reason, 'Failed to load projects.');
      setProjectsError(message);
      toast(message, 'error');
    }

    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const shiftCalendar = (amount: -1 | 1) => {
    setAnchorDate(current => {
      if (calendarView === 'week') {
        return new Date(current.getFullYear(), current.getMonth(), current.getDate() + amount * 7);
      }

      return new Date(current.getFullYear(), current.getMonth() + amount, 1);
    });
  };

  const handleSchedule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !meetingDate || !startTime || !endTime || !projectId || scheduling) return;

    setScheduling(true);
    try {
      await api.scheduleMeeting({
        project_id: Number(projectId),
        title: title.trim(),
        meeting_date: meetingDate,
        start_time: `${startTime}:00`,
        end_time: `${endTime}:00`,
        ...(meetingLink.trim() ? { meeting_link: meetingLink.trim() } : {}),
      });
      toast('Meeting scheduled successfully.', 'success');
      setModalOpen(false);
      setTitle('');
      setMeetingDate('');
      setStartTime('');
      setEndTime('');
      setMeetingLink('');
      setProjectId('');
      void loadData();
    } catch (err: unknown) {
      toast(requestError(err, 'Failed to schedule meeting.'), 'error');
    } finally {
      setScheduling(false);
    }
  };

  const calendarDays = buildCalendarDays(anchorDate, calendarView);
  const rangeLabel = calendarView === 'month'
    ? anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : `${calendarDays[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${calendarDays[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  const todayKey = dateKey(new Date());
  const calendarDateKeys = new Set(calendarDays.map(dateKey));
  const visibleMeetings = meetings.filter(meeting => {
    const meetingDay = parseMeetingDate(meeting.meeting_date || meeting.date || '');
    return meetingDay ? calendarDateKeys.has(dateKey(meetingDay)) : false;
  });
  const loadErrors = [meetingsError, projectsError].filter((message): message is string => Boolean(message));

  return (
    <div className="space-y-5 pb-12 font-sans">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Meetings</h1>
          <p className="mt-1 text-sm text-slate-500">Schedule and review meetings across your projects.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-[#0062FF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0052D4] sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Meeting</span>
        </button>
      </div>

      {loading && <p role="status" className="text-sm text-slate-500">Loading meetings and projects...</p>}
      {loadErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadErrors.join(' ')}
          <button type="button" onClick={() => void loadData()} className="ml-2 font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Previous period" onClick={() => shiftCalendar(-1)} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-semibold text-slate-900 sm:text-base">{rangeLabel}</span>
          <button type="button" aria-label="Next period" onClick={() => shiftCalendar(1)} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
            <ChevronRight size={16} />
          </button>
        </div>
        <label className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:self-auto">
          <span>View</span>
          <select
            aria-label="Calendar view"
            value={calendarView}
            onChange={event => setCalendarView(event.target.value as 'week' | 'month')}
            className="bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#0062FF]"
          >
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </label>
      </div>

      <div aria-label="Meetings calendar" className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-7 border-b border-slate-100 text-center">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
              <div key={day} className="py-3 text-xs font-bold text-slate-500">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarDays.map(day => {
              const key = dateKey(day);
              const dayMeetings = visibleMeetings
                .filter(meeting => {
                  const meetingDay = parseMeetingDate(meeting.meeting_date || meeting.date || '');
                  return meetingDay ? dateKey(meetingDay) === key : false;
                })
                .sort((left, right) => left.start_time.localeCompare(right.start_time));
              const isCurrentMonth = day.getMonth() === anchorDate.getMonth();

              return (
                <div
                  key={key}
                  className={`min-h-32 border-b border-r border-slate-100 p-2 ${key === todayKey ? 'bg-blue-50/40' : ''}`}
                >
                  <span className={`text-xs font-semibold ${isCurrentMonth ? 'text-slate-700' : 'text-slate-300'}`}>
                    {day.getDate()}
                  </span>
                  <div className="mt-2 space-y-1.5">
                    {dayMeetings.map(meeting => (
                      <div key={meeting.id} className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
                        <button
                          type="button"
                          onClick={() => setSelectedMeeting(meeting)}
                          className="block w-full text-left text-[11px] font-bold text-slate-900 truncate"
                        >
                          {meeting.title}
                        </button>
                        <p className="text-[10px] text-slate-500">
                          {displayTime(meeting.start_time)}–{displayTime(meeting.end_time)}
                        </p>
                        {meeting.meeting_link && (
                          <a
                            href={meeting.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-semibold text-[#0062FF] hover:underline"
                          >
                            Join
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!loading && !meetingsError && visibleMeetings.length === 0 && (
        <p className="rounded-2xl border border-slate-200/80 bg-white p-5 text-center text-sm text-slate-500 shadow-sm">
          No meetings in this period.
        </p>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h2 className="font-bold text-base text-slate-900">Add New Meeting</h2>
              <button type="button" aria-label="Close scheduling dialog" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-black">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label htmlFor="meeting-project" className="text-xs font-bold text-slate-700 block mb-1">Project</label>
                <select
                  id="meeting-project"
                  value={projectId}
                  onChange={event => setProjectId(event.target.value)}
                  required
                  disabled={projects.length === 0}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none disabled:bg-slate-100"
                >
                  <option value="">Select a project</option>
                  {projects.map(project => <option key={project.id} value={project.id}>{project.title || project.name}</option>)}
                </select>
                {projects.length === 0 && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    {projectsError
                      ? 'Projects could not be loaded.'
                      : 'No projects available. A project is required to schedule a meeting.'}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="meeting-title" className="text-xs font-bold text-slate-700 block mb-1">Meeting Title</label>
                <input
                  id="meeting-title"
                  type="text"
                  placeholder="e.g. Design Review"
                  value={title}
                  onChange={event => setTitle(event.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="meeting-date" className="text-xs font-bold text-slate-700 block mb-1">Date</label>
                <input
                  id="meeting-date"
                  type="date"
                  value={meetingDate}
                  onChange={event => setMeetingDate(event.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="meeting-start-time" className="text-xs font-bold text-slate-700 block mb-1">Start Time</label>
                  <input
                    id="meeting-start-time"
                    type="time"
                    value={startTime}
                    onChange={event => setStartTime(event.target.value)}
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="meeting-end-time" className="text-xs font-bold text-slate-700 block mb-1">End Time</label>
                  <input
                    id="meeting-end-time"
                    type="time"
                    value={endTime}
                    onChange={event => setEndTime(event.target.value)}
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="meeting-link" className="text-xs font-bold text-slate-700 block mb-1">Meeting Link</label>
                <input
                  id="meeting-link"
                  type="url"
                  value={meetingLink}
                  onChange={event => setMeetingLink(event.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={scheduling || projects.length === 0}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {scheduling ? 'Scheduling...' : 'Schedule Meeting'}
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="font-bold text-base text-slate-900">{selectedMeeting.title}</h2>
              <button type="button" aria-label="Close meeting details" onClick={() => setSelectedMeeting(null)} className="text-slate-400 hover:text-black">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-slate-400" />
                <span>
                  {selectedMeeting.meeting_date || selectedMeeting.date || 'Date unavailable'} • {displayTime(selectedMeeting.start_time)}–{displayTime(selectedMeeting.end_time)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Video size={14} className="text-slate-400" />
                {selectedMeeting.meeting_link ? (
                  <a href={selectedMeeting.meeting_link} target="_blank" rel="noreferrer" className="text-[#0062FF] hover:underline">
                    Join meeting
                  </a>
                ) : (
                  <span>Meeting link unavailable</span>
                )}
              </div>
            </div>

            <button type="button" onClick={() => setSelectedMeeting(null)} className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
