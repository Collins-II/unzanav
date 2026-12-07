import React from 'react';
import PropTypes from 'prop-types';
import { AcademicStandingBadge, AcademicStanding } from './AcademicStandingBadge';

interface StudentProfileHeaderProps {
  profileImage?: string;
  name: string;
  headline: string;
  bio?: string;
  ca: number;
  academicStanding: AcademicStanding;
  isOwnProfile?: boolean;
  isConnected?: boolean;
  onEditProfile?: () => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  isLoading?: boolean;
}

export const StudentProfileHeader: React.FC<StudentProfileHeaderProps> = ({
  profileImage,
  name,
  headline,
  bio,
  ca,
  academicStanding,
  isOwnProfile = false,
  isConnected = false,
  onEditProfile,
  onConnect,
  onDisconnect,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg p-8 animate-pulse">
        <div className="flex items-start gap-6">
          <div className="w-32 h-32 bg-gray-300 rounded-full" />
          <div className="flex-1">
            <div className="h-8 bg-gray-300 rounded w-1/2 mb-3" />
            <div className="h-5 bg-gray-300 rounded w-1/3 mb-4" />
            <div className="h-4 bg-gray-300 rounded w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg shadow-lg overflow-hidden">
      <div className="p-8">
        <div className="flex items-start gap-6">
          <div className="flex-shrink-0">
            <div className="w-32 h-32 bg-gradient-to-br from-emerald-300 to-emerald-400 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-white text-5xl font-bold">
                  {name.charAt(0)}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 text-white">
            <h1 className="text-4xl font-bold mb-2">{name}</h1>
            <p className="text-lg text-emerald-100 mb-4">{headline}</p>

            {bio && (
              <p className="text-emerald-50 mb-4 max-w-2xl leading-relaxed">
                {bio}
              </p>
            )}

            <div className="flex items-center gap-6 mb-6">
              <div className="bg-white bg-opacity-20 px-4 py-2 rounded-lg">
                <AcademicStandingBadge ca={ca} standing={academicStanding} showDetails={false} />
              </div>
            </div>

            <div className="flex gap-3">
              {isOwnProfile && onEditProfile && (
                <button
                  onClick={onEditProfile}
                  className="bg-white text-emerald-600 hover:bg-emerald-50 font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
                >
                  ✎ Edit Profile
                </button>
              )}

              {!isOwnProfile && (
                <>
                  {isConnected ? (
                    <button
                      onClick={onDisconnect}
                      className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={onConnect}
                      className="bg-white text-emerald-600 hover:bg-emerald-50 font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
                    >
                      + Connect
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-emerald-600 bg-opacity-50 px-8 py-4 flex gap-8">
        <div className="text-center">
          <div className="text-white text-sm opacity-80">Profile Completion</div>
          <div className="text-white text-xl font-bold">85%</div>
        </div>
        <div className="text-center border-l border-emerald-400">
          <div className="text-white text-sm opacity-80 pl-8">Member Since</div>
          <div className="text-white text-xl font-bold pl-8">2024</div>
        </div>
      </div>
    </div>
  );
};

StudentProfileHeader.propTypes = {
  profileImage: PropTypes.string,
  name: PropTypes.string.isRequired,
  headline: PropTypes.string.isRequired,
  bio: PropTypes.string,
  ca: PropTypes.number.isRequired,
  academicStanding: PropTypes.oneOf(Object.values(AcademicStanding)).isRequired,
  isOwnProfile: PropTypes.bool,
  isConnected: PropTypes.bool,
  onEditProfile: PropTypes.func,
  onConnect: PropTypes.func,
  onDisconnect: PropTypes.func,
  isLoading: PropTypes.bool,
};
