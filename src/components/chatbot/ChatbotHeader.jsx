import { RotateCcw, X } from 'lucide-react';
import vtFavicon from '../../assets/favicon_logo.png';

/**
 * Minimal VijayanTech chatbot header matching the website's clean white/blue/slate aesthetic.
 */
export default function ChatbotHeader({ onRestart, onClose }) {
  return (
    <header className="bg-[#101828] border-b border-slate-800 px-4 py-3.5 shrink-0 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="shrink-0 w-9 h-9 rounded-lg bg-[#1E293B] border border-slate-700 flex items-center justify-center">
          <img
            src={vtFavicon}
            alt="VijayanTech"
            className="w-6 h-6 object-contain"
          />
        </div>

        <div className="min-w-0">
          <h2
            style={{ fontFamily: 'var(--font-display)' }}
            className="text-base font-semibold tracking-tight text-white truncate"
          >
            Customer Enquiry Desk
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onRestart}
          title="Restart conversation"
          aria-label="Restart conversation"
          className="p-1.5 rounded-[3px] text-slate-300 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Close chatbot"
          aria-label="Close chatbot"
          className="p-1.5 rounded-[3px] text-slate-300 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
