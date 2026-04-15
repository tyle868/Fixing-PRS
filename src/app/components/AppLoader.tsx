import React from 'react';

interface AppLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AppLoader({ size = 'sm', className = '' }: AppLoaderProps) {
  const sizeClass = size === 'lg' ? 'loader-lg' : size === 'md' ? 'loader-md' : 'loader-sm';
  return <span className={`loader ${sizeClass} ${className}`.trim()} aria-label="Loading" role="status" />;
}

