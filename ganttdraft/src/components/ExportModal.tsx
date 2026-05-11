import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Table, X, DownloadCloud } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ isOpen, onClose }: ExportModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm"
          onClick={onClose}
        />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-stone-200"
        >
          <div className="p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-stone-900 tracking-tight">Export Project</h3>
                <p className="text-sm text-stone-500 mt-1">Select your preferred format.</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-stone-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-stone-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button className="flex flex-col items-center justify-center p-6 border-2 border-stone-100 rounded-2xl hover:border-stone-800 hover:bg-stone-50 transition-all group">
                <div className="w-12 h-12 bg-red-50 text-red-500 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <FileText className="w-6 h-6" />
                </div>
                <span className="font-bold text-stone-900">PDF Report</span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-stone-400 mt-1">High Res</span>
              </button>

              <button className="flex flex-col items-center justify-center p-6 border-2 border-stone-100 rounded-2xl hover:border-stone-800 hover:bg-stone-50 transition-all group">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Table className="w-6 h-6" />
                </div>
                <span className="font-bold text-stone-900">CSV Data</span>
                <span className="text-[10px] uppercase font-bold tracking-widest text-stone-400 mt-1">Spreadsheet</span>
              </button>
            </div>
          </div>

          <div className="bg-stone-50 p-6 flex justify-end gap-3 border-t border-stone-100">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-stone-500 hover:text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button className="flex items-center gap-2 bg-stone-900 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg hover:shadow-xl active:scale-95 transition-all">
              <DownloadCloud className="w-4 h-4" />
              Download
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
