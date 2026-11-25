import React, { useState } from 'react';

interface MonthlyData {
  label: string;
  month: string;
  month_number: number;
  year: number;
  is_future: boolean;
  projects: number;
  created_tasks: number;
  completed_tasks: number;
}

interface YearlyChartProps {
  data: MonthlyData[];
  year: number;
}

export const YearlyChart: React.FC<YearlyChartProps> = ({ data, year }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map(d => Math.max(d.created_tasks, d.completed_tasks, 10)), 50);

  // Chart dimensions
  const chartHeight = 220;
  const paddingBottom = 30;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Workspace Activity & Task Delivery
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monthly comparison of tasks created vs. completed in {year}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-brand-500 inline-block shadow-sm"></span>
            <span className="text-slate-600 dark:text-slate-300">Created Tasks</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block shadow-sm"></span>
            <span className="text-slate-600 dark:text-slate-300">Completed Tasks</span>
          </div>
        </div>
      </div>

      {/* SVG Bar Chart */}
      <div className="relative pt-6">
        {/* Tooltip Overlay */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            className="absolute z-10 -top-2 px-3 py-2 bg-slate-900 text-white rounded-xl shadow-xl text-xs pointer-events-none transform -translate-x-1/2 transition-all border border-slate-700"
            style={{ left: `${((hoveredIdx + 0.5) / data.length) * 100}%` }}
          >
            <p className="font-bold border-b border-slate-800 pb-1 mb-1 text-center">
              {data[hoveredIdx].label}
            </p>
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-3 text-brand-300">
                <span>Created:</span>
                <span className="font-bold">{data[hoveredIdx].created_tasks}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-emerald-300">
                <span>Completed:</span>
                <span className="font-bold">{data[hoveredIdx].completed_tasks}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-slate-400">
                <span>Projects:</span>
                <span className="font-bold">{data[hoveredIdx].projects}</span>
              </div>
            </div>
          </div>
        )}

        <div className="h-56 flex items-end gap-2 sm:gap-3 px-2 border-b border-slate-200 dark:border-slate-800">
          {data.map((item, idx) => {
            const createdH = (item.created_tasks / maxVal) * (chartHeight - paddingBottom);
            const completedH = (item.completed_tasks / maxVal) * (chartHeight - paddingBottom);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={item.month}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
              >
                {/* Dual Bars */}
                <div className="w-full flex items-end justify-center gap-1 h-full pb-2">
                  {/* Created Bar */}
                  <div
                    style={{ height: `${Math.max(createdH, item.created_tasks > 0 ? 6 : 2)}px` }}
                    className={`w-1/2 max-w-[14px] rounded-t-md transition-all duration-300 ${
                      item.is_future
                        ? 'bg-brand-200/50 dark:bg-brand-950/40'
                        : isHovered
                        ? 'bg-brand-400 scale-y-105'
                        : 'bg-brand-500/90 hover:bg-brand-500'
                    }`}
                  />
                  {/* Completed Bar */}
                  <div
                    style={{ height: `${Math.max(completedH, item.completed_tasks > 0 ? 6 : 2)}px` }}
                    className={`w-1/2 max-w-[14px] rounded-t-md transition-all duration-300 ${
                      item.is_future
                        ? 'bg-emerald-200/50 dark:bg-emerald-950/40'
                        : isHovered
                        ? 'bg-emerald-400 scale-y-105'
                        : 'bg-emerald-500/90 hover:bg-emerald-500'
                    }`}
                  />
                </div>

                {/* X-axis Label */}
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isHovered
                      ? 'text-brand-600 dark:text-brand-400 font-bold'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
