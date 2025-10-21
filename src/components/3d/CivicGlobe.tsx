import { motion } from 'framer-motion';
import React, { useMemo, useRef, useState } from 'react';

// A lightweight 3D-like rotating civic globe rendered with SVG + Framer Motion
// Markers (pothole, bin, streetlight, etc.) rotate with the globe. Hover shows a tooltip with category.
const CivicGlobe: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{ label: string; x: number; y: number } | null>(null);

  // Define markers in normalized coordinates (0..1) relative to the 400x400 viewBox
  const markers = useMemo(
    () => [
      { id: 'pothole', label: 'Pothole', x: 0.2, y: 0.55, color: '#ef4444' },
      { id: 'bin', label: 'Waste Bin', x: 0.65, y: 0.75, color: '#22c55e' },
      { id: 'lamp', label: 'Streetlight', x: 0.75, y: 0.35, color: '#f59e0b' },
      { id: 'water', label: 'Water Leakage', x: 0.45, y: 0.25, color: '#38bdf8' },
      { id: 'signal', label: 'Traffic Signal', x: 0.32, y: 0.72, color: '#a78bfa' },
    ],
    []
  );

  const showTooltip = (e: React.MouseEvent<SVGGElement>, label: string) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const targetRect = (e.currentTarget as SVGGElement).getBoundingClientRect();
    const x = targetRect.left - rect.left + targetRect.width / 2;
    const y = targetRect.top - rect.top - 8; // slightly above
    setTooltip({ label, x, y });
  };

  const hideTooltip = () => setTooltip(null);

  return (
    <div
      ref={containerRef}
      className="absolute top-1/2 -translate-y-1/2 transform pointer-events-auto z-10 right-4 sm:right-8 lg:right-16"
      style={{ width: 360, height: 360 }}
      aria-hidden={false}
    >
      <div className="relative w-full h-full">
        {/* Globe shadow/background */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-500/10 to-purple-500/10 blur-2xl" />

        <motion.svg
          width={360}
          height={360}
          viewBox="0 0 420 420"
          className="relative drop-shadow-[0_0_25px_rgba(139,92,246,0.25)]"
          initial={{ rotate: 0 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 45, ease: 'linear', repeat: Infinity }}
        >
          {/* Globe base */}
          <defs>
            <radialGradient id="glb" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.15} />
            </radialGradient>
          </defs>
          <circle cx={210} cy={210} r={170} fill="url(#glb)" stroke="#94a3b8" strokeOpacity={0.15} />

          {/* Lat/Long lines */}
          {[...Array(6)].map((_, i) => (
            <circle
              key={`lat-${i}`}
              cx={210}
              cy={210}
              r={180 - i * 24}
              fill="none"
              stroke="#94a3b8"
              strokeOpacity={0.08}
            />
          ))}
          {[...Array(12)].map((_, i) => (
            <line
              key={`lon-${i}`}
              x1={210}
              y1={30}
              x2={210}
              y2={390}
              stroke="#94a3b8"
              strokeOpacity={0.08}
              transform={`rotate(${(i * 360) / 12} 210 210)`}
            />
          ))}

          {/* Markers (rotate with globe) */}
          {markers.map((m) => {
            const x = m.x * 320 + 50; // pad to fit reduced globe size
            const y = m.y * 320 + 50;
            return (
              <g
                key={m.id}
                onMouseEnter={(e) => showTooltip(e, m.label)}
                onMouseLeave={hideTooltip}
                style={{ cursor: 'default' }}
              >
                <circle cx={x} cy={y} r={6.5} fill="#0b1020" stroke={m.color} strokeWidth={2} />
                <circle cx={x} cy={y} r={3} fill={m.color} />
                <circle cx={x} cy={y} r={12} fill={m.color} opacity={0.15} />
              </g>
            );
          })}
        </motion.svg>

        {/* Static ring highlight */}
        <div className="absolute inset-0 rounded-full ring-1 ring-white/10" />

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute px-2 py-1 text-xs rounded-md bg-black/70 text-white border border-white/10 backdrop-blur-sm"
            style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -100%)' }}
          >
            {tooltip.label}
          </div>
        )}
      </div>
    </div>
  );
};

export default CivicGlobe;
