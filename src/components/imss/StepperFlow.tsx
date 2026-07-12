import React from 'react';
import { Check, Circle, CircleAlert as AlertCircle } from 'lucide-react';

export interface StepDefinition {
  label: string;
  description?: string;
  status: 'completed' | 'current' | 'pending' | 'error';
}

interface StepperFlowProps {
  steps: StepDefinition[];
}

const StepperFlow: React.FC<StepperFlowProps> = ({ steps }) => {
  return (
    <div className="flex items-center w-full overflow-x-auto pb-2">
      {steps.map((step, idx) => (
        <React.Fragment key={idx}>
          <div className="flex flex-col items-center min-w-[80px]">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                step.status === 'completed'
                  ? 'bg-green-100 border-green-500 text-green-600'
                  : step.status === 'current'
                  ? 'bg-cyan-100 border-cyan-500 text-cyan-600'
                  : step.status === 'error'
                  ? 'bg-red-100 border-red-500 text-red-600'
                  : 'bg-gray-50 border-gray-300 text-gray-400'
              }`}
            >
              {step.status === 'completed' ? (
                <Check className="w-4 h-4" />
              ) : step.status === 'error' ? (
                <AlertCircle className="w-4 h-4" />
              ) : (
                <Circle className="w-3 h-3" />
              )}
            </div>
            <span
              className={`text-xs mt-1.5 text-center leading-tight max-w-[90px] ${
                step.status === 'current' ? 'font-semibold text-cyan-700' :
                step.status === 'completed' ? 'text-green-700' : 'text-gray-500'
              }`}
            >
              {step.label}
            </span>
            {step.description && (
              <span className="text-[10px] text-gray-400 text-center max-w-[90px] mt-0.5">{step.description}</span>
            )}
          </div>
          {idx < steps.length - 1 && (
            <div
              className={`flex-1 h-0.5 min-w-[20px] mx-1 ${
                step.status === 'completed' ? 'bg-green-400' : 'bg-gray-200'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default StepperFlow;
