import React, { useState } from 'react';
import PropTypes from 'prop-types';

interface Skill {
  id: string;
  name: string;
  endorsementCount: number;
  topEndorsers?: Array<{ name: string; image?: string }>;
}

interface SkillsSectionProps {
  skills: Skill[];
  isOwnProfile?: boolean;
  onAddSkill?: (skillName: string) => void;
  onRemoveSkill?: (skillId: string) => void;
  onEndorseSkill?: (skillId: string) => void;
  hasEndorsed?: Record<string, boolean>;
  isLoading?: boolean;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  isOwnProfile = false,
  onAddSkill,
  onRemoveSkill,
  onEndorseSkill,
  hasEndorsed = {},
  isLoading = false,
}) => {
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          <div className="h-10 bg-gray-300 rounded w-full" />
          <div className="h-10 bg-gray-300 rounded w-full" />
          <div className="h-10 bg-gray-300 rounded w-full" />
        </div>
      </div>
    );
  }

  const sortedSkills = [...skills].sort((a, b) => b.endorsementCount - a.endorsementCount);

  const handleAddSkill = () => {
    if (newSkillName.trim() && onAddSkill) {
      onAddSkill(newSkillName.trim());
      setNewSkillName('');
      setShowAddSkill(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Skills ({skills.length})</h2>
        {isOwnProfile && (
          <button
            onClick={() => setShowAddSkill(!showAddSkill)}
            className="text-emerald-600 hover:text-emerald-700 font-semibold text-sm"
          >
            {showAddSkill ? '✕ Cancel' : '+ Add Skill'}
          </button>
        )}
      </div>

      {showAddSkill && isOwnProfile && (
        <div className="mb-6 p-4 bg-emerald-50 rounded-lg flex gap-2">
          <input
            type="text"
            value={newSkillName}
            onChange={(e) => setNewSkillName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
            placeholder="Enter skill name..."
            className="flex-1 px-3 py-2 border border-emerald-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            onClick={handleAddSkill}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
          >
            Add
          </button>
        </div>
      )}

      {sortedSkills.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-600 mb-2">No skills added yet</p>
          {isOwnProfile && (
            <p className="text-sm text-gray-500">Start by adding your skills to highlight your expertise</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {sortedSkills.map((skill) => (
            <div
              key={skill.id}
              className="relative p-4 border border-gray-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50 transition-colors duration-200"
              onMouseEnter={() => setHoveredSkillId(skill.id)}
              onMouseLeave={() => setHoveredSkillId(null)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{skill.name}</h3>
                  <p className="text-sm text-gray-600">
                    {skill.endorsementCount} {skill.endorsementCount === 1 ? 'endorsement' : 'endorsements'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!isOwnProfile && onEndorseSkill && (
                    <button
                      onClick={() => onEndorseSkill(skill.id)}
                      disabled={hasEndorsed[skill.id]}
                      className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors duration-200 ${
                        hasEndorsed[skill.id]
                          ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {hasEndorsed[skill.id] ? '✓ Endorsed' : 'Endorse'}
                    </button>
                  )}

                  {isOwnProfile && onRemoveSkill && (
                    <button
                      onClick={() => onRemoveSkill(skill.id)}
                      className="text-red-600 hover:text-red-700 font-medium text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {hoveredSkillId === skill.id && skill.topEndorsers && skill.topEndorsers.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs font-semibold text-gray-600 mb-2">Top Endorsers:</p>
                  <div className="flex items-center gap-2">
                    {skill.topEndorsers.slice(0, 3).map((endorser, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <div className="w-6 h-6 bg-gradient-to-br from-emerald-400 to-emerald-400 rounded-full flex items-center justify-center text-xs text-white font-bold">
                          {endorser.name.charAt(0)}
                        </div>
                        <span className="text-xs text-gray-700">{endorser.name}</span>
                      </div>
                    ))}
                    {skill.topEndorsers.length > 3 && (
                      <span className="text-xs text-gray-600 ml-1">
                        +{skill.topEndorsers.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {skills.length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">
            <p className="font-semibold mb-2">Skill Strength</p>
            <div className="flex items-center justify-between mb-2">
              <span>Top Skill:</span>
              <span className="font-bold text-gray-900">{sortedSkills[0].name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Total Endorsements:</span>
              <span className="font-bold text-gray-900">
                {skills.reduce((sum, s) => sum + s.endorsementCount, 0)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

SkillsSection.propTypes = {
  skills: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      endorsementCount: PropTypes.number.isRequired,
      topEndorsers: PropTypes.arrayOf(
        PropTypes.shape({
          name: PropTypes.string.isRequired,
          image: PropTypes.string,
        })
      ),
    })
  ).isRequired,
  isOwnProfile: PropTypes.bool,
  onAddSkill: PropTypes.func,
  onRemoveSkill: PropTypes.func,
  onEndorseSkill: PropTypes.func,
  hasEndorsed: PropTypes.object,
  isLoading: PropTypes.bool,
};
