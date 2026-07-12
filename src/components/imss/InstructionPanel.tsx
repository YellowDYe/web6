import React, { useState } from 'react';
import { ChevronDown, ChevronUp, BookOpen, CircleAlert as AlertCircle } from 'lucide-react';

interface InstructionPanelProps {
  title: string;
  steps: string[];
  notes?: string[];
  defaultOpen?: boolean;
}

const InstructionPanel: React.FC<InstructionPanelProps> = ({ title, steps, notes, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center space-x-3">
          <div className="bg-blue-50 p-2 rounded-lg">
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-sm font-semibold text-gray-900">{title}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="px-5 pb-5 pt-1 border-t border-gray-100">
          <ol className="space-y-2.5 mt-3">
            {steps.map((step, idx) => (
              <li key={idx} className="flex items-start space-x-3">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-sm text-gray-700 leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>

          {notes && notes.length > 0 && (
            <div className="mt-4 bg-amber-50 border border-amber-100 rounded-lg p-3 space-y-1.5">
              {notes.map((note, idx) => (
                <div key={idx} className="flex items-start space-x-2">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <span className="text-xs text-amber-800">{note}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InstructionPanel;
