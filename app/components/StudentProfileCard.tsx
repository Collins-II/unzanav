import React from 'react';
import PropTypes from 'prop-types';
import { AcademicStandingBadge, AcademicStanding } from './AcademicStandingBadge';

interface StudentProfileCardProps {
  studentId: string;
  name: string;
  headline: string;
  profileImage?: string;
  ca: number;
  academicStanding: AcademicStanding;
  skills: string[];
  connectionCount: number;
  endorsementsReceived: number;
  onViewProfile: (studentId: string) => void;
  onConnect: (studentId: string) => void;
  isLoading?: boolean;
}

export const StudentProfileCard: React.FC<StudentProfileCardProps> = ({
  studentId,
  name,
  headline,
  profileImage,
  ca,
  academicStanding,
  skills,
  connectionCount,
  endorsementsReceived,
  onViewProfile,
  onConnect,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 bg-gray-300 rounded-full" />
          <div className="flex-1">
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-300 rounded w-1/2 mb-3" />
            <div className="h-2 bg-gray-300 rounded w-full" />
          </div>
        </div>
      </div>
    );
  }

  const topSkills = skills.slice(0, 3);

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 p-6">
      <div className="flex items-start gap-4 mb-4">
        <div className="flex-shrink-0">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
            {profileImage ? (
              <img
                src={profileImage}
                alt={name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white text-2xl font-bold">
                {name.charAt(0)}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
          <p className="text-sm text-gray-600 mb-3">{headline}</p>
          <AcademicStandingBadge ca={ca} standing={academicStanding} showDetails={false} />
        </div>
      </div>

      {topSkills.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Top Skills</p>
          <div className="flex flex-wrap gap-2">
            {topSkills.map((skill) => (
              <span
                key={skill}
                className="inline-block bg-emerald-50 text-emerald-700 text-xs font-medium px-3 py-1 rounded-full"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4 py-3 border-t border-gray-200 mb-4">
        <div className="text-center flex-1">
          <div className="text-lg font-bold text-gray-900">{connectionCount}</div>
          <div className="text-xs text-gray-600">Connections</div>
        </div>
        <div className="text-center flex-1">
          <div className="text-lg font-bold text-gray-900">{endorsementsReceived}</div>
          <div className="text-xs text-gray-600">Endorsements</div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onViewProfile(studentId)}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
        >
          View Profile
        </button>
        <button
          onClick={() => onConnect(studentId)}
          className="flex-1 border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 font-medium py-2 px-4 rounded-lg transition-colors duration-200"
        >
          Connect
        </button>
      </div>
    </div>
  );
};

StudentProfileCard.propTypes = {
  studentId: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  headline: PropTypes.string.isRequired,
  profileImage: PropTypes.string,
  ca: PropTypes.number.isRequired,
  academicStanding: PropTypes.oneOf(Object.values(AcademicStanding)).isRequired,
  skills: PropTypes.arrayOf(PropTypes.string).isRequired,
  connectionCount: PropTypes.number.isRequired,
  endorsementsReceived: PropTypes.number.isRequired,
  onViewProfile: PropTypes.func.isRequired,
  onConnect: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
};
