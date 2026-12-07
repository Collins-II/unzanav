'use client';

import React from 'react';

export type LeaderboardType = 'cumulative' | 'connections' | 'endorsements';

interface LeaderboardTypeSelectorProps {
  activeType: LeaderboardType;
  onTypeChange: (type: LeaderboardType) => void;
  disabled?: boolean;
}

const typeConfig = {
  cumulative: { label: 'Cumulative Average', shortLabel: 'C.A' },
  connections: { label: 'Connections', shortLabel: 'Connections' },
  endorsements: { label: 'Endorsements', shortLabel: 'Endorsements' },
};

export const LeaderboardTypeSelector: React.FC<LeaderboardTypeSelectorProps> = ({
  activeType,
  onTypeChange,
  disabled = false,
}) => {
  const types: LeaderboardType[] = ['cumulative', 'connections', 'endorsements'];

  return (
    <div className="flex gap-2 w-full sm:w-auto">
      {types.map((type) => (
        <button
          key={type}
          onClick={() => onTypeChange(type)}
          disabled={disabled}
          className={`flex-1 sm:flex-none px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
            activeType === type
              ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-md scale-105'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <span className="hidden sm:inline">{typeConfig[type].label}</span>
          <span className="sm:hidden">{typeConfig[type].shortLabel}</span>
        </button>
      ))}

      {/* Animated indicator */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="relative h-full">
          {types.map((type, index) => (
            activeType === type && (
              <div
                key={type}
                className="absolute inset-0 rounded-lg border-2 border-emerald-500 dark:border-emerald-400"
                style={{
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                }}
              />
            )
          ))}
        </div>
      </div>
    </div>
  );
};
