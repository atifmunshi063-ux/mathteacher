/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * MEC Infinity Lab - Lightweight Animated SVG/CSS Mathematical Backdrop
 * Used as high-performance baseline and CSS fallback when WebGL is unavailable or reduced motion is enabled.
 */

import React from 'react';
import './InfinityBackdrop.css';

const formulas = [
  { text: 'eⁱπ + 1 = 0', x: '12%', y: '24%', delay: '0s' },
  { text: '∫₋∞^∞ e⁻ˣ² dx = √π', x: '72%', y: '18%', delay: '1.5s' },
  { text: '∑ 1/n² = π²/6', x: '15%', y: '72%', delay: '2.5s' },
  { text: 'a² + b² = c²', x: '78%', y: '75%', delay: '0.8s' },
  { text: '∇ × B = μ₀J', x: '48%', y: '12%', delay: '3.0s' },
  { text: 'E = mc²', x: '82%', y: '42%', delay: '2.0s' },
];

export const InfinityBackdrop: React.FC = () => {
  return (
    <div className="infinity-scene" aria-hidden="true">
      <div className="infinity-grid" />
      <div className="infinity-orbit infinity-orbit-one" />
      <div className="infinity-orbit infinity-orbit-two" />

      <div className="infinity-symbol">
        <svg viewBox="0 0 500 250" fill="none">
          <defs>
            <linearGradient id="infinityGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff0b0" />
              <stop offset="45%" stopColor="#d8a638" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <filter id="infinityGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          {/* Glowing Aura Path */}
          <path
            d="M250 125 C190 25 95 25 55 90
               C5 165 115 235 190 165
               L310 85 C385 15 495 85 445 160
               C405 225 310 225 250 125"
            stroke="url(#infinityGold)"
            strokeWidth="14"
            strokeLinecap="round"
            filter="url(#infinityGlow)"
            opacity="0.75"
          />

          {/* Sharp Core Track */}
          <path
            d="M250 125 C190 25 95 25 55 90
               C5 165 115 235 190 165
               L310 85 C385 15 495 85 445 160
               C405 225 310 225 250 125"
            stroke="url(#infinityGold)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {formulas.map((formula) => (
        <span
          key={formula.text}
          className="floating-formula"
          style={{
            left: formula.x,
            top: formula.y,
            animationDelay: formula.delay,
          }}
        >
          {formula.text}
        </span>
      ))}

      <div className="infinity-vignette" />
    </div>
  );
};

export default InfinityBackdrop;
