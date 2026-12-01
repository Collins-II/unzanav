'use client';

import React, { ReactNode, forwardRef } from 'react';

type AnimationType = 'fadeIn' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight' | 'scale' | 'bounce';

interface AnimatedCardProps {
  children: ReactNode;
  animation?: AnimationType;
  delay?: number;
  duration?: number;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

const animationClasses: Record<AnimationType, string> = {
  fadeIn: 'animate-fade-in',
  slideUp: 'animate-slide-up',
  slideDown: 'animate-slide-down',
  slideLeft: 'animate-slide-left',
  slideRight: 'animate-slide-right',
  scale: 'animate-scale-in',
  bounce: 'animate-bounce-in',
};

export const AnimatedCard = forwardRef<HTMLDivElement, AnimatedCardProps>(
  (
    {
      children,
      animation = 'fadeIn',
      delay = 0,
      duration = 300,
      className = '',
      onClick,
      hover = true,
    },
    ref
  ) => {
    const baseClass = 'bg-white rounded-lg shadow';
    const hoverClass = hover
      ? 'transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer'
      : 'transition-shadow duration-300';

    const animClass = animationClasses[animation] || animationClasses.fadeIn;

    return (
      <div
        ref={ref}
        onClick={onClick}
        className={`${baseClass} ${hoverClass} ${animClass} ${className}`}
        style={{
          animationDelay: `${delay}ms`,
          animationDuration: `${duration}ms`,
        }}
      >
        {children}
      </div>
    );
  }
);

AnimatedCard.displayName = 'AnimatedCard';

interface AnimatedListProps {
  children: ReactNode[];
  animation?: AnimationType;
  staggerDelay?: number;
  itemDuration?: number;
  className?: string;
}

export function AnimatedList({
  children,
  animation = 'slideUp',
  staggerDelay = 100,
  itemDuration = 300,
  className = '',
}: AnimatedListProps) {
  return (
    <div className={className}>
      {React.Children.map(children, (child, index) => (
        <div
          key={index}
          style={{
            animationDelay: `${index * staggerDelay}ms`,
          }}
          className={`${animationClasses[animation]} animate-fade-in`}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

interface AnimatedButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export const AnimatedButton = forwardRef<
  HTMLButtonElement,
  AnimatedButtonProps
>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const variantClasses: Record<string, string> = {
      primary: 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800',
      secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 active:bg-gray-400',
      danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800',
    };

    const sizeClasses: Record<string, string> = {
      sm: 'px-3 py-1 text-sm',
      md: 'px-4 py-2 text-base',
      lg: 'px-6 py-3 text-lg',
    };

    const baseClass =
      'rounded-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95';

    return (
      <button
        ref={ref}
        disabled={loading || disabled}
        className={`${baseClass} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        <span className="flex items-center justify-center gap-2">
          {loading && (
            <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          )}
          {icon && !loading && <span>{icon}</span>}
          {children}
        </span>
      </button>
    );
  }
);

AnimatedButton.displayName = 'AnimatedButton';

interface FadeInProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
}

export function FadeIn({ children, delay = 0, duration = 300, className = '' }: FadeInProps) {
  return (
    <div
      className={`animate-fade-in ${className}`}
      style={{
        animationDelay: `${delay}ms`,
        animationDuration: `${duration}ms`,
      }}
    >
      {children}
    </div>
  );
}

interface StaggerContainerProps {
  children: ReactNode[];
  delay?: number;
  staggerDelay?: number;
  className?: string;
}

export function StaggerContainer({
  children,
  delay = 0,
  staggerDelay = 100,
  className = '',
}: StaggerContainerProps) {
  return (
    <div className={className}>
      {React.Children.map(children, (child, index) => (
        <div
          key={index}
          style={{
            animationDelay: `${delay + index * staggerDelay}ms`,
          }}
          className="animate-fade-in"
        >
          {child}
        </div>
      ))}
    </div>
  );
}
