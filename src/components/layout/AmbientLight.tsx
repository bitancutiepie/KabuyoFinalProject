import React, { memo } from 'react';

export const AmbientLight: React.FC = memo(() => {
  return (
    <div className="lg-ambient" aria-hidden="true">
      <span className="lg-orb lg-orb--a" />
      <span className="lg-orb lg-orb--b" />
      <span className="lg-orb lg-orb--c" />
      <span className="lg-grid-lines" />
      <span className="lg-noise" />
    </div>
  );
});

AmbientLight.displayName = 'AmbientLight';
