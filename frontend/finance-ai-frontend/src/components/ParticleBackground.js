import React, { useEffect, useState } from 'react';
import './ParticleBackground.css';

const ParticleBackground = ({ paused = false }) => {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    const generateParticles = () => {
      const newParticles = [];
      const particleCount = 200; 
      
      for (let i = 0; i < particleCount; i++) {
        // Distance from center (0 to 50% max)
        const radiusPercent = Math.sqrt(Math.random()) * 50; 
        const angle = Math.random() * 2 * Math.PI;
        
        // Cartesian coordinates where 50,50 is the center
        const leftPercent = 50 + radiusPercent * Math.cos(angle);
        const topPercent = 50 + radiusPercent * Math.sin(angle);
        
        // Keep the wave delay sweeping left to right
        const delay = (leftPercent * 0.05);
        
        // Calculate factor from 0 to 1 based on how far from center it is
        const distanceFactor = radiusPercent / 50;
        
        // Size grows as it moves away from center
        const size = 2 + (distanceFactor * 8);
        
        // Refined Color Logic to match SpendIQ theme better
        // The SpendIQ theme uses colors like #2563eb (blue), #4f46e5 (indigo), and #7c3aed (purple).
        // It also uses a lot of white background.
        // Let's create a gradient that feels native to this palette:
        
        // Center particles: very light, glowing cyan/blue (Hue ~ 210, high lightness)
        // Edge particles: deep indigo/purple (Hue ~ 250, medium lightness)
        
        const hue = 210 + (distanceFactor * 40); // 210 to 250
        const saturation = 85 + (distanceFactor * 10); // 85% to 95%
        const lightness = 75 - (distanceFactor * 15); // 75% lightness in center down to 60% at edges
        
        const color = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        
        // We can also vary the opacity slightly based on distance so the edges look softer
        const baseOpacity = 0.5 + (distanceFactor * 0.4); // 0.5 center to 0.9 edge
        
        newParticles.push({
          id: i,
          leftPercent,
          topPercent,
          delay,
          size,
          color,
          baseOpacity
        });
      }
      return newParticles;
    };
    
    setParticles(generateParticles());
  }, []);

  return (
    <div
      className="particle-container"
      aria-hidden="true"
      style={{
        opacity: paused ? 0 : 1,
        transition: 'opacity 0.8s ease',
        pointerEvents: 'none'
      }}
    >
      <div
        className="circular-wave-set"
        style={{ animationPlayState: paused ? 'paused' : 'running' }}
      >
        {particles.map((p) => (
          <div
            key={p.id}
            className="circular-particle"
            style={{
              left: `${p.leftPercent}%`,
              top: `${p.topPercent}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delay}s`,
              animationPlayState: paused ? 'paused' : 'running',
              backgroundColor: p.color,
              opacity: p.baseOpacity,
              boxShadow: `0 2px 10px ${p.color}80, 0 0 4px ${p.color}60`,
              '--base-opacity': p.baseOpacity,
              '--peak-opacity': p.baseOpacity >= 0.8 ? 1 : p.baseOpacity + 0.2
            }}
          ></div>
        ))}
      </div>
    </div>
  );
};

export default ParticleBackground;
