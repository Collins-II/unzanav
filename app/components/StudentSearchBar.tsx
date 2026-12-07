'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface StudentSearchBarProps {
  onSearch?: (query: string, filters: SearchFilters) => Promise<void>;
  isLoading?: boolean;
  suggestedSkills?: string[];
  debounceDelay?: number;
}

interface SearchFilters {
  skills: string[];
  academicStanding: string;
  programme: string;
}

const academicStandings = ['All', 'First Class', 'Second Class Upper', 'Second Class Lower', 'Pass'];
const programmes = ['All', 'Computer Science', 'Information Technology', 'Software Engineering', 'Data Science'];

const StudentSearchBar = React.memo<StudentSearchBarProps>(({
  onSearch,
  isLoading = false,
  suggestedSkills = ['Python', 'React', 'Web Design', 'UI/UX', 'Java', 'DevOps'],
  debounceDelay = 300
}) => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({
    skills: [],
    academicStanding: 'All',
    programme: 'All'
  });
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);

    const timer = setTimeout(() => {
      onSearch?.(query, filters);
    }, debounceDelay);

    setDebounceTimer(timer);

    return () => clearTimeout(timer);
  }, [query, filters, onSearch, debounceDelay]);

  const handleRemoveSkill = useCallback((skill: string) => {
    setFilters(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  }, []);

  const handleAddSkill = useCallback((skill: string) => {
    setFilters(prev => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills : [...prev.skills, skill]
    }));
  }, []);

  const handleClearFilters = useCallback(() => {
    setQuery('');
    setFilters({
      skills: [],
      academicStanding: 'All',
      programme: 'All'
    });
  }, []);

  const hasActiveFilters = query || filters.skills.length > 0 || filters.academicStanding !== 'All' || filters.programme !== 'All';

  return (
    <div className="space-y-4 p-4 bg-white rounded-lg border border-gray-200">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students by name, skills..."
            disabled={isLoading}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-50"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-2 rounded-lg transition-colors ${
            showFilters
              ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
              : 'bg-gray-100 text-gray-700 border border-gray-300'
          }`}
        >
          Filters
        </button>
      </div>

      {showFilters && (
        <div className="p-4 border border-gray-200 rounded-lg bg-gray-50 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">
              Academic Standing
            </label>
            <select
              value={filters.academicStanding}
              onChange={(e) => setFilters(prev => ({ ...prev, academicStanding: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {academicStandings.map(standing => (
                <option key={standing} value={standing}>{standing}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">
              Programme
            </label>
            <select
              value={filters.programme}
              onChange={(e) => setFilters(prev => ({ ...prev, programme: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {programmes.map(prog => (
                <option key={prog} value={prog}>{prog}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 block mb-3">
              Skills
            </label>
            <div className="flex flex-wrap gap-2">
              {suggestedSkills.map(skill => (
                <button
                  key={skill}
                  onClick={() => handleAddSkill(skill)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    filters.skills.includes(skill)
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {filters.skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.skills.map(skill => (
            <div
              key={skill}
              className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm"
            >
              <span>{skill}</span>
              <button
                onClick={() => handleRemoveSkill(skill)}
                className="hover:text-emerald-900"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {hasActiveFilters && (
        <button
          onClick={handleClearFilters}
          className="text-sm text-gray-600 hover:text-gray-900 font-medium"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
});

StudentSearchBar.displayName = 'StudentSearchBar';
export default StudentSearchBar;
