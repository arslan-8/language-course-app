import React from 'react';

export default function Loader() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div>
        <div className="custom-loader" />
        <style>{`
          .custom-loader {
            width: 50px;
            aspect-ratio: 1;
            border-radius: 50%;
            background:
              radial-gradient(farthest-side, var(--accent-color, #4f46e5) 94%, #0000) top/8px 8px no-repeat,
              conic-gradient(#0000 30%, var(--accent-color, #4f46e5));
            -webkit-mask: radial-gradient(farthest-side, #0000 calc(100% - 8px), #000 0);
            animation: lc-rot 1s infinite linear;
          }
          @keyframes lc-rot { 100% { transform: rotate(1turn) } }
        `}</style>
      </div>
    </div>
  );
}