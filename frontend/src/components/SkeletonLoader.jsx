import React from 'react';

export default function SkeletonLoader({ type = 'card', count = 1 }) {
  const skeletons = Array(count).fill(0).map((_, i) => (
    <div key={i} className={`skeleton skeleton-${type}`}>
      {type === 'card' && (
        <>
          <div className="skeleton-title" />
          <div className="skeleton-text" />
          <div className="skeleton-text short" />
        </>
      )}
      {type === 'list-item' && (
        <div className="skeleton-row" >
          <div className="skeleton-circle" />
          <div className="skeleton-line" />
        </div>
      )}
    </div>
  ));

  return <>{skeletons}</>;
}
