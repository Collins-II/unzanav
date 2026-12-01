import React, { useState } from 'react';
import PropTypes from 'prop-types';

export enum AcademicStanding {
  EXCELLENT = 'EXCELLENT',
  GOOD = 'GOOD',
  SATISFACTORY = 'SATISFACTORY',
  AT_RISK = 'AT_RISK',
  PROBATION = 'PROBATION',
}

interface AcademicStandingBadgeProps {
  ca: number;
  standing: AcademicStanding;
  showDetails?: boolean;
}

interface TooltipDetails {
  minCA: number;
  maxCA: number;
  description: string;
}

const standingConfig: Record<AcademicStanding, { color: string; bgColor: string; details: TooltipDetails }> = {
  [AcademicStanding.EXCELLENT]: {
    color: '#10b981',
    bgColor: '#ecfdf5',
    details: { minCA: 3.7, maxCA: 4.0, description: 'Outstanding academic performance' },
  },
  [AcademicStanding.GOOD]: {
    color: '#3b82f6',
    bgColor: '#eff6ff',
    details: { minCA: 3.3, maxCA: 3.69, description: 'Strong academic performance' },
  },
  [AcademicStanding.SATISFACTORY]: {
    color: '#f59e0b',
    bgColor: '#fffbeb',
    details: { minCA: 2.5, maxCA: 3.29, description: 'Acceptable academic performance' },
  },
  [AcademicStanding.AT_RISK]: {
    color: '#f97316',
    bgColor: '#fff7ed',
    details: { minCA: 1.5, maxCA: 2.49, description: 'Performance below satisfactory level' },
  },
  [AcademicStanding.PROBATION]: {
    color: '#ef4444',
    bgColor: '#fef2f2',
    details: { minCA: 0.0, maxCA: 1.49, description: 'Academic probation - intervention required' },
  },
};

export const AcademicStandingBadge: React.FC<AcademicStandingBadgeProps> = ({
  ca,
  standing,
  showDetails = true,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const config = standingConfig[standing];

  return (
    <div className="relative inline-block">
      <div
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg cursor-help"
        style={{ backgroundColor: config.bgColor }}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <span style={{ color: config.color }} className="font-semibold text-sm">
          CA: {ca.toFixed(2)}
        </span>
        <span
          style={{ color: config.color, backgroundColor: `${config.color}20` }}
          className="text-xs font-medium px-2 py-1 rounded"
        >
          {standing}
        </span>
      </div>

      {showTooltip && showDetails && (
        <div
          className="absolute z-50 bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-3 py-2 rounded-md text-xs whitespace-nowrap"
          role="tooltip"
        >
          <div className="font-semibold mb-1">{config.details.description}</div>
          <div className="text-gray-300">Range: {config.details.minCA.toFixed(2)} - {config.details.maxCA.toFixed(2)}</div>
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
};

AcademicStandingBadge.propTypes = {
  ca: PropTypes.number.isRequired,
  standing: PropTypes.oneOf(Object.values(AcademicStanding)).isRequired,
  showDetails: PropTypes.bool,
};
