import React from 'react';
import './VioletWave.css';

const VioletWave = () => {
  return (
    <div className="violet-wave-wrapper" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className="violet-wave-svg">
        <defs>
          <linearGradient id="violet-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#c21b8c" />   {/* Vibrant Pink/Magenta */}
            <stop offset="45%" stopColor="#4f1d7d" />  {/* Deep Violet Purple */}
            <stop offset="100%" stopColor="#081b36" /> {/* Dark Space Blue */}
          </linearGradient>
        </defs>

        {/* Outer light wave layer (gray/white) */}
        <path 
          fill="#e2e8f0" 
          d="M0,0 L1440,0 L1440,900 C1100,500 900,-50 700,250 C500,550 250,200 0,600 Z"
        />
        
        {/* Inner light wave layer (blueish gray) */}
        <path 
          fill="#cbd5e1" 
          d="M0,0 L1440,0 L1440,900 C1150,550 950,-30 700,200 C450,430 200,150 0,550 Z"
        />

        {/* Main gradient wave */}
        <path 
          fill="url(#violet-gradient)" 
          d="M0,0 L1440,0 L1440,900 C1200,600 1000,0 700,150 C400,300 200,100 0,500 Z"
        />
        
        {/* Wavy color patches on the right edge mimicking the mockup */}
        <path 
          fill="url(#light-patch-1)" opacity="0.4"
          d="M1440,50 C1200,150 1350,400 1200,600 C1050,800 1300,850 1440,900 Z"
        />
        <path 
          fill="url(#light-patch-2)" opacity="0.6"
          d="M1440,200 C1280,280 1400,450 1250,580 C1120,700 1350,780 1440,820 Z"
        />

        <defs>
          <linearGradient id="light-patch-1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" /> {/* Indigo */}
            <stop offset="100%" stopColor="#3b82f6" /> {/* Blue */}
          </linearGradient>
          <linearGradient id="light-patch-2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" /> {/* Cyan/Teal blending */}
            <stop offset="100%" stopColor="#0ea5e9" /> {/* Light blue */}
          </linearGradient>
        </defs>

      </svg>
    </div>
  );
};

export default VioletWave;
