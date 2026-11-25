import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Sparkles,
  Check,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../services/api';
import { AISettingItem } from '../../types';
import { useToast } from '../../components/ui/Toast';

export const AISettingsPage: React.FC = () => {
  const { success, error } = useToast();
  const [settings, setSettings] = useState<AISettingItem[]>([]);
  const [temperature, setTemperature] = useState<number>(0.7);
  const [model, setModel] = useState<string>('gemini-1.5-flash');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    api.getAISettings()
      .then(res => {
        if (res?.data) {
          const list: AISettingItem[] = Array.isArray(res.data) ? res.data : [];
          setSettings(list);

          const temp = list.find(s => s.key === 'ai_temperature');
          if (temp) setTemperature(Number(temp.value));

          const m = list.find(s => s.key === 'ai_model');
          if (m && m.value) setModel(String(m.value));
        }
      })
      .catch(err => error(err.message || 'Failed to load AI settings'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.updateAISettings([
        { key: 'ai_model', value: model },
        { key: 'ai_temperature', value: String(temperature) },
      ]);
      success('AI Engine configuration updated successfully!');
    } catch (err: any) {
      error(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-7 h-7 text-brand-600" />
          <span>System & Automation Configuration</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Workspace processing parameters, automated meeting analysis, and platform engine settings
        </p>
      </div>

      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand-600" /> Processing Engine & Model Tier
          </h3>
          <p className="text-xs text-slate-400 mb-4">Select the primary engine tier for workspace analytics and meeting transcription summaries.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${model === 'gemini-1.5-flash' ? 'border-brand-600 bg-brand-50/40 dark:bg-brand-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
              <input
                type="radio"
                name="ai_model"
                checked={model === 'gemini-1.5-flash'}
                onChange={() => setModel('gemini-1.5-flash')}
                className="hidden"
              />
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-900 dark:text-white">Gemini 1.5 Flash</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Fast & Low Latency</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Recommended for real-time meeting transcripts and instant task audits.</p>
            </label>

            <label className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${model === 'gemini-1.5-pro' ? 'border-brand-600 bg-brand-50/40 dark:bg-brand-950/20' : 'border-slate-200 dark:border-slate-800'}`}>
              <input
                type="radio"
                name="ai_model"
                checked={model === 'gemini-1.5-pro'}
                onChange={() => setModel('gemini-1.5-pro')}
                className="hidden"
              />
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-slate-900 dark:text-white">Gemini 1.5 Pro</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-800">Complex Reasoning</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Deep analysis and enterprise-grade cross-project synthesis.</p>
            </label>
          </div>
        </div>

        {/* Temperature Slider */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Creativity Temperature ({temperature})
            </label>
            <span className="text-xs text-brand-600 font-bold">
              {temperature < 0.4 ? 'Deterministic & Precise' : temperature < 0.8 ? 'Balanced (Recommended)' : 'Highly Creative'}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={temperature}
            onChange={e => setTemperature(parseFloat(e.target.value))}
            className="w-full accent-brand-600 cursor-pointer"
          />
        </div>

        {/* System Settings List */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Active Settings Flags</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {settings.map(s => (
              <div key={s.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white font-mono">{s.key}</p>
                  <p className="text-[11px] text-slate-400">{s.description}</p>
                </div>
                <span className="font-semibold text-slate-600 dark:text-slate-300 max-w-xs truncate">
                  {typeof s.value === 'object' ? JSON.stringify(s.value) : String(s.value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
