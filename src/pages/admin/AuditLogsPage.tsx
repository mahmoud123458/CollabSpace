import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  Filter,
  Activity,
  Lock,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import { AuditLog } from '../../types';
import { useToast } from '../../components/ui/Toast';

export const AuditLogsPage: React.FC = () => {
  const { error } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.getAuditLogs({ per_page: 50 })
      .then(res => {
        if (res?.data) {
          setLogs(Array.isArray(res.data) ? res.data : res.data.items || res.data.data || []);
        }
      })
      .catch(err => error(err.message || 'Failed to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = logs.filter(l =>
    l.description.toLowerCase().includes(search.toLowerCase()) ||
    l.action.toLowerCase().includes(search.toLowerCase()) ||
    l.category.toLowerCase().includes(search.toLowerCase()) ||
    l.user?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-brand-600" />
          <span>Security & Compliance Audit Trail</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Immutable audit record of user logins, entity mutations, permission modifications, and IP origins
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Filter by action, user or category..."
          className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500 shadow-sm"
        />
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Event / Action</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Actor</th>
                <th className="py-3.5 px-4">IP Address</th>
                <th className="py-3.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900 dark:text-white">{log.action}</p>
                    <p className="text-[11px] text-slate-400">{log.description}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full font-bold uppercase text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {log.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-[10px] overflow-hidden">
                      {log.user?.avatar_url ? (
                        <img src={log.user.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        log.user?.name?.charAt(0) || 'U'
                      )}
                    </div>
                    <span className="text-slate-800 dark:text-slate-200">{log.user?.name || 'System / Guest'}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                    {log.ip_address || '127.0.0.1'}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 text-[11px]">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
