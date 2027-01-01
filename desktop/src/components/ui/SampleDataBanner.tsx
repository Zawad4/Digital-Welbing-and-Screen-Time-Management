import { Info } from 'lucide-react';

export function SampleDataBanner() {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-2.5 text-xs text-indigo-200">
      <Info className="h-4 w-4 shrink-0 text-indigo-400" />
      <span>
        <strong>Sample Data Preview:</strong> Activity metrics below are placeholder figures for
        Milestone 1 layout verification. Live collection is not yet enabled.
      </span>
    </div>
  );
}
