import React, { useCallback, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Search,
  Download,
  Upload,
  ChevronRight,
  X,
  FileText,
} from 'lucide-react';
import { api } from '../../services/api';
import type { Project, ProjectFile } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { filterProjectFiles } from './fileModel';
import { downloadFile } from '../../utils/fileDownload';

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const FilesPage: React.FC = () => {
  const { toast } = useToast();
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProjectId, setUploadProjectId] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<number | string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadErrors([]);
    const [fileResult, projectResult] = await Promise.allSettled([
      api.getFiles({ per_page: 100 }),
      api.getProjects({ per_page: 50 }),
    ]);

    const errors: string[] = [];
    if (fileResult.status === 'fulfilled') {
      const data = fileResult.value?.data;
      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setFiles(list);
    } else {
      setFiles([]);
      errors.push(requestError(fileResult.reason, 'Failed to load files.'));
    }

    if (projectResult.status === 'fulfilled') {
      const data = projectResult.value?.data;
      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setProjects(list);
    } else {
      setProjects([]);
      errors.push(requestError(projectResult.reason, 'Failed to load projects.'));
    }

    setLoadErrors(errors);
    errors.forEach(message => toast(message, 'error'));
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uploadFile || !uploadProjectId || uploading) return;

    setUploading(true);
    setUploadError(null);
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('project_id', uploadProjectId);

    try {
      await api.uploadFile(formData);
      toast('File uploaded successfully.', 'success');
      setUploadModalOpen(false);
      setUploadFile(null);
      setUploadProjectId('');
      void loadData();
    } catch (err: unknown) {
      const message = requestError(err, 'Failed to upload file.');
      setUploadError(message);
      toast(message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file && file.size > 25 * 1024 * 1024) {
      setUploadFile(null);
      setUploadError('Files must be 25 MB or smaller.');
      return;
    }
    setUploadError(null);
    setUploadFile(file);
  };

  const handleFileDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    try {
      await downloadFile(file.id, file.file_name || file.name || 'download');
    } catch (error: unknown) {
      toast(requestError(error, 'Failed to download file.'), 'error');
    } finally {
      setDownloadingFileId(null);
    }
  };

  const visibleFiles = filterProjectFiles(
    files,
    search,
    selectedProjectId ? Number(selectedProjectId) : undefined,
  );
  const recentFiles = visibleFiles.slice(0, 3);

  return (
    <div className="space-y-6 pb-12 font-sans">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <NavLink to="/dashboard" className="hover:text-black">Dashboard</NavLink>
        <ChevronRight size={13} className="text-slate-400" />
        <span className="text-slate-900 font-semibold">Files</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Files</h1>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative w-56 sm:w-64">
            <span className="sr-only">Search files</span>
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search files"
              value={search}
              onChange={event => setSearch(event.target.value)}
              className="w-full bg-white border border-slate-300 rounded-full py-1.5 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </label>

          <label>
            <span className="sr-only">Filter files by project</span>
            <select
              value={selectedProjectId}
              onChange={event => setSelectedProjectId(event.target.value)}
              className="px-4 py-1.5 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <option value="">All Projects</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.title || project.name}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {loadErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadErrors.join(' ')}
          <button type="button" onClick={() => void loadData()} className="ml-2 font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-8">
        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Files</h2>
          {loading ? (
            <p className="text-sm text-slate-500">Loading files...</p>
          ) : recentFiles.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentFiles.map(file => (
                <FileCard
                  key={`recent-${file.id}`}
                  file={file}
                  downloading={downloadingFileId === file.id}
                  onDownload={() => void handleFileDownload(file)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {loadErrors.length ? 'Recent files are unavailable.' : 'No recent files match these filters.'}
            </p>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">All Files</h2>
            <button
              type="button"
              onClick={() => {
                setUploadError(null);
                setUploadModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs shadow-md shadow-[#0062FF]/20 transition-all"
            >
              <Upload size={14} />
              <span>Upload File</span>
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500">Loading files...</p>
          ) : visibleFiles.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleFiles.map(file => (
                <FileCard
                  key={file.id}
                  file={file}
                  downloading={downloadingFileId === file.id}
                  onDownload={() => void handleFileDownload(file)}
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {loadErrors.length ? 'Files are unavailable.' : 'No files match these filters.'}
            </p>
          )}
        </section>
      </div>

      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h2 className="font-bold text-base text-slate-900">Upload Project File</h2>
              <button
                type="button"
                aria-label="Close upload dialog"
                onClick={() => setUploadModalOpen(false)}
                className="text-slate-400 hover:text-black"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label htmlFor="upload-project" className="text-xs font-bold text-slate-700 block mb-1">Project</label>
                <select
                  id="upload-project"
                  value={uploadProjectId}
                  onChange={event => setUploadProjectId(event.target.value)}
                  required
                  disabled={projects.length === 0}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none disabled:bg-slate-100"
                >
                  <option value="">Select a project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.title || project.name}</option>
                  ))}
                </select>
                {projects.length === 0 && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Projects are unavailable. A project is required to upload a file.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="upload-file" className="text-xs font-bold text-slate-700 block mb-1">File</label>
                <input
                  id="upload-file"
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileSelection}
                  required
                  className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold"
                />
                <p className="text-[11px] text-slate-400 mt-1">PDF, DOC, DOCX, PNG, or JPG up to 25 MB.</p>
                {uploadFile && <p className="text-[11px] text-slate-600 mt-1">{uploadFile.name}</p>}
              </div>

              {uploadError && <p role="alert" className="text-xs text-rose-600">{uploadError}</p>}

              <button
                type="submit"
                disabled={uploading || projects.length === 0 || !uploadFile}
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const FileCard: React.FC<{ file: ProjectFile; downloading: boolean; onDownload: () => void }> = ({ file, downloading, onDownload }) => (
  <div className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
        <FileText size={20} />
      </div>
      <div className="min-w-0">
        <h3 className="font-bold text-xs text-slate-900 truncate">{file.file_name || file.name}</h3>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {file.uploaded_by?.name || '—'} • {file.project?.name || '—'}
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5">{file.file_size_formatted || 'Size unavailable'}</p>
      </div>
    </div>

    <button
      type="button"
      onClick={onDownload}
      disabled={downloading}
      aria-label={`Download ${file.file_name || file.name}`}
      className="p-2 text-slate-400 hover:text-black transition-colors disabled:opacity-50"
    >
      <Download size={16} />
    </button>
  </div>
);
