import React, { useState } from 'react';
import { Clock, Pencil, Check, X, TriangleAlert as AlertTriangle } from 'lucide-react';
import { TimeFrame, TimeFrameDisplay, formatTimeFrame, parseTimeInput, calculateTimeFrame } from '../../utils/deliveryTimeFrames';

interface DeliveryTimeFrameProps {
  index: number;
  customStart?: string | null;
  customEnd?: string | null;
  onTimeChange?: (start: string, end: string) => void;
}

const DeliveryTimeFrame: React.FC<DeliveryTimeFrameProps> = ({
  index,
  customStart,
  customEnd,
  onTimeChange,
}) => {
  const [editing, setEditing] = useState(false);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const defaultFrame = calculateTimeFrame(index);
  const activeFrame: TimeFrame = {
    start: customStart || defaultFrame.start,
    end: customEnd || defaultFrame.end,
  };
  const display: TimeFrameDisplay = formatTimeFrame(activeFrame);
  const isCustom = !!(customStart || customEnd);

  const handleEditClick = () => {
    setEditStart(activeFrame.start);
    setEditEnd(activeFrame.end);
    setEditing(true);
  };

  const handleConfirm = () => {
    const parsedStart = parseTimeInput(editStart);
    const parsedEnd = parseTimeInput(editEnd);
    if (parsedStart && parsedEnd && onTimeChange) {
      onTimeChange(parsedStart, parsedEnd);
    }
    setEditing(false);
  };

  const handleCancel = () => {
    setEditing(false);
  };

  const handleReset = () => {
    if (onTimeChange) {
      onTimeChange(defaultFrame.start, defaultFrame.end);
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
        <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <input
          type="time"
          value={editStart}
          onChange={(e) => setEditStart(e.target.value)}
          className="w-[80px] text-sm border border-amber-300 rounded px-1.5 py-1 bg-white focus:ring-1 focus:ring-amber-400 outline-none"
        />
        <span className="text-sm text-amber-600">-</span>
        <input
          type="time"
          value={editEnd}
          onChange={(e) => setEditEnd(e.target.value)}
          className="w-[80px] text-sm border border-amber-300 rounded px-1.5 py-1 bg-white focus:ring-1 focus:ring-amber-400 outline-none"
        />
        <button
          onClick={handleConfirm}
          className="p-1 text-green-600 hover:text-green-700 hover:bg-green-50 rounded transition-colors"
          title="Confirmar"
        >
          <Check className="w-4 h-4" />
        </button>
        <button
          onClick={handleCancel}
          className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
          title="Cancelar"
        >
          <X className="w-4 h-4" />
        </button>
        {isCustom && (
          <button
            onClick={handleReset}
            className="text-xs text-amber-600 hover:text-amber-700 underline"
            title="Restablecer al horario automático"
          >
            Auto
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 border transition-colors ${
        display.isLate
          ? 'bg-red-50 border-red-200 text-red-700'
          : isCustom
            ? 'bg-amber-50 border-amber-200 text-amber-700'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
      }`}
    >
      <Clock className="w-4 h-4 flex-shrink-0" />
      <span className="text-sm font-medium whitespace-nowrap">
        {display.startFormatted} - {display.endFormatted}
      </span>
      {display.isLate && (
        <AlertTriangle className="w-4 h-4 text-red-500" title="Horario tardío (después de 10:15 PM)" />
      )}
      {onTimeChange && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleEditClick();
          }}
          className="p-0.5 hover:bg-white/60 rounded transition-colors"
          title="Editar horario"
        >
          <Pencil className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

export default DeliveryTimeFrame;
