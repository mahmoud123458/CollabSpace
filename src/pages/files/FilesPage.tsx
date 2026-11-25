import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  Download,
  Upload,
  ChevronRight,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../components/ui/Toast';

const PDFRedIcon = () => (
  <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm">
    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9.5 8.5h-2v3h-1.5v-7h3.5c1.1 0 2 .9 2 2s-.9 2-2 2zm5 3.5h-3.5v-7h3.5c1.1 0 2 .9 2 2v3c0 1.1-.9 2-2 2zm4-5.5h-2v1.5h1.5V12H16.5v2.5H15v-7h3.5v1.5z" />
    </svg>
  </div>
);

export const FilesPage: React.FC = () => {
  const { toast } = useToast();

  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.getFiles({ per_page: 30 })
      .then(res => {
        if (res?.data) {
          const list = Array.isArray(res.data) ? res.data : res.data.data || [];
          setFiles(list);
        }
      })
      .catch(() => {
        // Fallback matching Figma
        setFiles(Array(9).fill({
          id: 1,
          name: 'Design mockups',
          uploader: 'By Ahmed Hassan',
          size_readable: '6.4 MB',
          created_at: '1h ago',
        }));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = (fileName: string) => {
    toast(`Downloading ${fileName}...`, 'info');
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── Breadcrumbs ─── */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <NavLink to="/dashboard" className="hover:text-black">Dashboard</NavLink>
        <ChevronRight size={13} className="text-slate-400" />
        <span className="text-slate-900 font-semibold">Files</span>
      </div>

      {/* ─── Top Header: Title + Controls ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Files
        </h1>

        <div className="flex items-center gap-3">
          {/* Search Pill */}
          <div className="relative w-56 sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search a File"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-full py-1.5 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Project Filter */}
          <button className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            <span>All Projects</span>
            <ChevronDown size={13} className="text-slate-400" />
          </button>
        </div>
      </div>

      {/* ─── Main White Container Card Matching Figma ─── */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-8">
        
        {/* SECTION 1: Recent Files */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            Recent Files
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((_, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PDFRedIcon />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">Design mockups</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">By Ahmed Hassan</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">6.4 MB • 1h ago</p>
                  </div>
                </div>

                <button
                  onClick={() => handleDownload('Design mockups.pdf')}
                  className="p-2 text-slate-400 hover:text-black transition-colors"
                >
                  <Download size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 2: All Files */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              All Files
            </h2>
            <button
              onClick={() => setUploadModalOpen(true)}
              className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs shadow-md shadow-[#0062FF]/20 transition-all"
            >
              <span>Upload File</span>
              <span className="text-sm">+</span>
            </button>
          </div>

          {/* 3x3 Grid of File Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((_, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PDFRedIcon />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">Design mockups</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">By Ahmed Hassan</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">6.4 MB • 1h ago</p>
                  </div>
                </div>

                <button
                  onClick={() => handleDownload('Design mockups.pdf')}
                  className="p-2 text-slate-400 hover:text-black transition-colors"
                >
                  <Download size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ─── Upload File Modal ─── */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Upload Project File</h3>
              <button onClick={() => setUploadModalOpen(false)} className="text-slate-400 hover:text-black">
                <X size={18} />
              </button>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-[#0062FF] transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-xs font-bold text-slate-700">Click to upload or drag & drop</p>
              <p className="text-[11px] text-slate-400 mt-1">PDF, DOCX, PNG, JPG up to 25MB</p>
            </div>

            <button
              onClick={() => {
                toast('File uploaded successfully! 📄', 'success');
                setUploadModalOpen(false);
              }}
              className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              Upload
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
