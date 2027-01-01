import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyActivityPoint } from '../../types';

interface ActivityChartProps {
  data: DailyActivityPoint[];
}

export function ActivityChart({ data }: ActivityChartProps) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-1 p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Weekly Screen Time</h3>
          <p className="text-xs text-zinc-500">Active vs idle hours (sample data)</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-zinc-700" />
            Idle
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#26262c" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
              axisLine={{ stroke: '#26262c' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#71717a', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit="h"
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              contentStyle={{
                backgroundColor: '#18181c',
                border: '1px solid #26262c',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f4f4f5',
              }}
            />
            <Bar dataKey="activeHours" name="Active (h)" fill="#6366f1" radius={[4, 4, 0, 0]} />
            <Bar dataKey="idleHours" name="Idle (h)" fill="#3f3f46" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
