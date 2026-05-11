import React from 'react';
import { Search, Calendar, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface FilterBarProps {
  filterText: string;
  setFilterText: (text: string) => void;
  filterStartDate: string;
  setFilterStartDate: (date: string) => void;
  filterEndDate: string;
  setFilterEndDate: (date: string) => void;
}

export function FilterBar({
  filterText,
  setFilterText,
  filterStartDate,
  setFilterStartDate,
  filterEndDate,
  setFilterEndDate,
}: FilterBarProps) {
  return (
    <div className="bg-white border-b border-stone-200 px-6 py-2.5 flex items-center gap-8 shadow-sm z-40">
      {/* Search */}
      <div className="flex items-center gap-4">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-500 shrink-0">Resource Lookup</span>
        <div className="relative group w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 group-focus-within:text-indigo-600 transition-colors" />
          <input 
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search projects or tasks..."
            className="w-full bg-stone-50/80 border border-stone-200 rounded-xl pl-11 pr-11 py-1.5 text-xs font-bold placeholder:text-stone-300 focus:outline-none focus:ring-4 focus:ring-indigo-600/5 focus:border-indigo-600 transition-all text-stone-900"
          />
          {filterText && (
            <button 
              onClick={() => setFilterText('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 hover:bg-stone-200 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-stone-500" />
            </button>
          )}
        </div>
      </div>

      <div className="h-6 w-px bg-stone-200" />

      {/* Date Range */}
      <div className="flex items-center gap-4">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-500 shrink-0">Timeline Range</span>
        <div className="flex items-center bg-stone-50/80 border border-stone-200 rounded-xl p-1 gap-1">
          <div className="relative">
            <span className="absolute -top-6 left-0 text-[8px] font-black uppercase tracking-widest text-stone-400">Start Date</span>
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
            <input 
              type="date"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="bg-white border-none rounded-lg pl-9 pr-3 py-1 text-xs font-bold text-stone-900 focus:ring-2 focus:ring-indigo-600/20 outline-none transition-all w-36"
            />
          </div>
          <div className="w-4 h-px bg-stone-300" />
          <div className="relative">
            <span className="absolute -top-6 left-0 text-[8px] font-black uppercase tracking-widest text-stone-400">End Date</span>
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
            <input 
              type="date"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="bg-white border-none rounded-lg pl-9 pr-3 py-1 text-xs font-bold text-stone-900 focus:ring-2 focus:ring-indigo-600/20 outline-none transition-all w-36"
            />
          </div>
          {(filterStartDate || filterEndDate) && (
            <button 
              onClick={() => { setFilterStartDate(''); setFilterEndDate(''); }}
              className="p-1.5 hover:bg-stone-200 rounded-lg text-stone-400 hover:text-stone-950 transition-colors ml-1"
              title="Reset Timeline"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
