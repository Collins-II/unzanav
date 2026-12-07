'use client';

import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Programme {
  id: string;
  name: string;
}

interface LeaderboardProgrammeFilterProps {
  programmes: Programme[];
  selectedProgramme: string | 'all';
  onProgrammeChange: (programmeId: string | 'all') => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export const LeaderboardProgrammeFilter: React.FC<LeaderboardProgrammeFilterProps> = ({
  programmes,
  selectedProgramme,
  onProgrammeChange,
  disabled = false,
  isLoading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const getSelectedLabel = () => {
    if (selectedProgramme === 'all') return 'All Programmes';
    return programmes.find(p => p.id === selectedProgramme)?.name || 'Select Programme';
  };

  const programmeOptions = [
    { id: 'all', name: 'All Programmes' },
    ...programmes,
  ];

  return (
    <div className="relative w-full sm:w-auto">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled || isLoading}
        className={`w-full sm:w-auto flex items-center justify-between px-4 py-2 rounded-lg border transition-all ${
          isOpen
            ? 'border-emerald-500 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800'
        } ${disabled || isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:border-gray-400 dark:hover:border-gray-500 cursor-pointer'}`}
      >
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500 dark:bg-emerald-400 opacity-75" />
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {isLoading ? 'Loading...' : getSelectedLabel()}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && !disabled && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-50 overflow-hidden">
          <div className="max-h-64 overflow-y-auto">
            {programmeOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  onProgrammeChange(option.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors ${
                  selectedProgramme === option.id
                    ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                    : 'text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <span className="text-sm font-medium">{option.name}</span>
                {selectedProgramme === option.id && (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
              </button>
            ))}
          </div>

          {/* Footer info */}
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Showing {programmes.length + 1} option{programmes.length + 1 !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      )}

      {/* Overlay to close dropdown */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
