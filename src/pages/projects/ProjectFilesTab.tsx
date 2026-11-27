import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileText, Plus, Upload, X } from 'lucide-react';
import { api } from '../../services/api';
import { downloadFile } from '../../utils/fileDownload';
import type { ProjectFile } from '../../types';
import { responseList } from './projectDetailsModel';
import { getRecentProjectFiles, validateProjectFile } from './projectWorkspaceModel';

interface ProjectFilesTabProps {
  projectId: number | string;
}

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error && reason.message.trim() ? reason.message : fallback;
}

function fileDate(file: ProjectFile): string {
  if (!file.created_at) return '—';
  const date = new Date(file.created_at);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString() : file.created_at;
}

function fileSize(file: ProjectFile): string {
  if (file.file_size_formatted) return file.file_size_formatted;
  if (typeof file.file_size !== 'number' || !Number.isFinite(file.file_size)) return '—';
  if (file.file_size < 1024) return `${file.file_size} B`;
  if (file.file_size < 1024 * 1024) return `${(file.file_size / 1024).toFixed(1)} KB`;
  return `${(file.file_size / (1024 * 1024)).toFixed(1)} MB`;
}

export const ProjectFilesTab: React.FC<ProjectFilesTabProps> = ({ projectId }) => {
  const [files, setFiles] = useState<ProjectFile[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const requestId = useRef(0);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const loadFiles = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    setFiles(null);
    try {
      const response = await api.getFiles({ project_id: projectId });
      if (currentRequest !== requestId.current) return;
      const fileList = responseList<ProjectFile>(response?.data) ?? responseList<ProjectFile>(response);
      if (fileList === null || !fileList.every(file => file && typeof file.id === 'number' && typeof file.name === 'string')) {
        setLoadError('Project files are unavailable.');
        return;
      }
      setFiles(fileList);
    } catch (reason: unknown) {
      if (currentRequest === requestId.current) {
        setLoadError(requestError(reason, 'Failed to load project files.'));
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadFiles();
    return () => {
      requestId.current += 1;
    };
  }, [loadFiles]);

  const handleFileSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validationError = validateProjectFile(file);
    if (validationError) {
      setSelectedFile(null);
      setUploadError(validationError);
      event.target.value = '';
      return;
    }
    setSelectedFile(file);
    setUploadError(null);
  };

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFile) return;
    const validationError = validateProjectFile(selectedFile);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('project_id', String(projectId));
    setUploading(true);
    setUploadError(null);
    try {
      await api.uploadFile(formData);
      setSelectedFile(null);
      setUploadDialogOpen(false);
      if (fileInput.current) fileInput.current.value = '';
      await loadFiles();
    } catch (reason: unknown) {
      setUploadError(requestError(reason, 'Failed to upload file.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    setDownloadError(null);
    try {
      await downloadFile(file.id, file.file_name || file.name || 'download');
    } catch (reason: unknown) {
      setDownloadError(requestError(reason, 'Failed to download file.'));
    } finally {
      setDownloadingFileId(null);
    }
  };

  const renderFile = (file: ProjectFile) => (
    <article key={file.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <FileText size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-900">{file.file_name || file.name}</h3>
          <p className="mt-1 text-xs text-slate-500">
            {file.uploaded_by?.name || '—'} <span aria-hidden="true">·</span> {fileDate(file)} <span aria-hidden="true">·</span> {fileSize(file)}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void handleDownload(file)}
        disabled={downloadingFileId === file.id}
        aria-label={`Download ${file.file_name || file.name}`}
        className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
      >
        <Download size={14} aria-hidden="true" />
        {downloadingFileId === file.id ? 'Downloading...' : 'Download'}
      </button>
    </article>
  );

  return (
    <div className="space-y-7">
      {downloadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {downloadError}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Project files</h2>
          <p className="mt-1 text-sm text-slate-500">Files shared with this project.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setUploadDialogOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Upload size={15} aria-hidden="true" />
          Upload file
        </button>
      </div>

      {loadError ? (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <p role="alert">{loadError}</p>
          <button type="button" onClick={() => void loadFiles()} className="self-start font-semibold underline sm:self-auto">
            Retry
          </button>
        </div>
      ) : loading && files === null ? (
        <p role="status" className="py-8 text-center text-sm text-slate-500">Loading project files...</p>
      ) : files ? (
        <>
          <section aria-labelledby="recent-project-files-title" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="recent-project-files-title" className="text-sm font-semibold text-slate-900">Recent Files</h2>
              <span className="text-xs text-slate-500">{getRecentProjectFiles(files).length} recent</span>
            </div>
            {getRecentProjectFiles(files).length === 0 ? (
              <p role="status" className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No recent files for this project.
              </p>
            ) : (
              <div className="space-y-2">{getRecentProjectFiles(files).map(renderFile)}</div>
            )}
          </section>
          <section aria-labelledby="all-project-files-title" className="space-y-3">
            <h2 id="all-project-files-title" className="text-sm font-semibold text-slate-900">All Files</h2>
            {files.length === 0 ? (
              <p role="status" className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No files uploaded to this project yet.
              </p>
            ) : (
              <div className="space-y-2">{files.map(renderFile)}</div>
            )}
          </section>
        </>
      ) : (
        <p role="status" className="py-8 text-center text-sm text-slate-500">No project files are available.</p>
      )}

      {uploadDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-project-file-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="upload-project-file-title" className="text-base font-semibold text-slate-900">Upload project file</h2>
              <button
                type="button"
                aria-label="Close upload dialog"
                onClick={() => setUploadDialogOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label htmlFor="project-file-input" className="mb-1 block text-xs font-semibold text-slate-700">
                  File <span className="font-normal text-slate-500">(PDF, DOC, DOCX, PNG, JPG, JPEG; max 25 MB)</span>
                </label>
                <input
                  ref={fileInput}
                  id="project-file-input"
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileSelection}
                  className="block w-full rounded-xl border border-slate-300 p-2 text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700"
                />
              </div>
              {selectedFile && (
                <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  Selected: <span className="font-semibold">{selectedFile.name}</span> ({fileSize({
                    id: 0,
                    name: selectedFile.name,
                    mime_type: selectedFile.type,
                    file_size: selectedFile.size,
                  })})
                </p>
              )}
              {uploadError && <p role="alert" className="text-sm text-rose-600">{uploadError}</p>}
              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={16} aria-hidden="true" />
                {uploading ? 'Uploading...' : 'Upload file'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
