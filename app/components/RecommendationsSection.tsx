import React, { useState } from 'react';
import PropTypes from 'prop-types';

interface Recommendation {
  id: string;
  recommenderId: string;
  recommenderName: string;
  recommenderImage?: string;
  content: string;
  dateReceived: string;
  relationship: 'classmate' | 'senior' | 'junior' | 'mentor' | 'peer';
}

interface RecommendationsSectionProps {
  recommendations: Recommendation[];
  studentName: string;
  isOwnProfile?: boolean;
  onRequestRecommendation?: () => void;
  isLoading?: boolean;
}

const relationshipLabels: Record<string, string> = {
  classmate: '👥 Classmate',
  senior: '🎓 Senior',
  junior: '📚 Junior',
  mentor: '👨‍🏫 Mentor',
  peer: '🤝 Peer',
};

const relationshipColors: Record<string, string> = {
  classmate: 'bg-emerald-100 text-emerald-800',
  senior: 'bg-emerald-100 text-emerald-800',
  junior: 'bg-green-100 text-green-800',
  mentor: 'bg-orange-100 text-orange-800',
  peer: 'bg-emerald-100 text-emerald-800',
};

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  recommendations,
  studentName,
  isOwnProfile = false,
  onRequestRecommendation,
  isLoading = false,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          <div className="h-20 bg-gray-300 rounded w-full" />
          <div className="h-20 bg-gray-300 rounded w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          Recommendations ({recommendations.length})
        </h2>
        {isOwnProfile && onRequestRecommendation && (
          <button
            onClick={onRequestRecommendation}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
          >
            + Request
          </button>
        )}
      </div>

      {recommendations.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-gray-600 font-medium mb-2">No recommendations yet</p>
          <p className="text-sm text-gray-500 mb-4">
            {isOwnProfile
              ? `Recommendations from peers and colleagues will appear here. Build your network to get started!`
              : `${studentName} hasn't received any recommendations yet.`}
          </p>
          {isOwnProfile && onRequestRecommendation && (
            <button
              onClick={onRequestRecommendation}
              className="inline-block mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
            >
              Request a Recommendation
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-start gap-4 mb-3">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-full flex items-center justify-center">
                    {rec.recommenderImage ? (
                      <img
                        src={rec.recommenderImage}
                        alt={rec.recommenderName}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <span className="text-white font-bold">
                        {rec.recommenderName.charAt(0)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{rec.recommenderName}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                            relationshipColors[rec.relationship]
                          }`}
                        >
                          {relationshipLabels[rec.relationship]}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(rec.dateReceived).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
                      className="text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {expandedId === rec.id ? '▼' : '▶'}
                    </button>
                  </div>
                </div>
              </div>

              {expandedId === rec.id && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-gray-700 leading-relaxed text-sm">
                    {rec.content}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm">
                      👍 Agree
                    </button>
                    <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm">
                      ✉️ Message
                    </button>
                    {!isOwnProfile && (
                      <button className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm">
                        👤 View Profile
                      </button>
                    )}
                  </div>
                </div>
              )}

              {expandedId !== rec.id && (
                <p className="text-gray-600 text-sm line-clamp-2">
                  {rec.content}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="mt-6 p-4 bg-gradient-to-r from-emerald-50 to-emerald-50 rounded-lg border border-emerald-200">
          <div className="flex items-start gap-3">
            <span className="text-2xl">⭐</span>
            <div>
              <p className="font-semibold text-gray-900">Build Your Reputation</p>
              <p className="text-sm text-gray-700 mt-1">
                Strong recommendations boost your profile credibility and help you stand out to academic and professional opportunities.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

RecommendationsSection.propTypes = {
  recommendations: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      recommenderId: PropTypes.string.isRequired,
      recommenderName: PropTypes.string.isRequired,
      recommenderImage: PropTypes.string,
      content: PropTypes.string.isRequired,
      dateReceived: PropTypes.string.isRequired,
      relationship: PropTypes.oneOf(['classmate', 'senior', 'junior', 'mentor', 'peer']).isRequired,
    })
  ).isRequired,
  studentName: PropTypes.string.isRequired,
  isOwnProfile: PropTypes.bool,
  onRequestRecommendation: PropTypes.func,
  isLoading: PropTypes.bool,
};
