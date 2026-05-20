import React from "react";

const FACES = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

export default function DiceFace({ value = 1, rolling = false, size = 220 }) {
  const dots = FACES[value] || FACES[1];
  const cell = size / 3;
  return (
    <div
      className={`relative ${rolling ? "dice-rolling" : ""}`}
      style={{ width: size, height: size }}
      data-testid="dice-face"
    >
      <div
        className="absolute inset-0 bg-[#0d0d0d] border-2 border-[#f3f4f6]"
        style={{
          boxShadow: rolling
            ? "8px 8px 0 0 #e53935, -8px -8px 0 0 #eab308"
            : "6px 6px 0 0 #e53935",
        }}
      >
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const active = dots.some(([dr, dc]) => dr === r && dc === c);
              return (
                <div key={`${r}-${c}`} className="flex items-center justify-center">
                  {active && (
                    <div
                      className="bg-[#f3f4f6]"
                      style={{
                        width: cell * 0.32,
                        height: cell * 0.32,
                        borderRadius: 0,
                      }}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
        {/* corner labels */}
        <div className="absolute top-1 left-2 text-[10px] tracking-[0.3em] text-[#4b5563] font-mono">
          D6
        </div>
        <div className="absolute bottom-1 right-2 text-[10px] tracking-[0.3em] text-[#e53935] font-mono">
          ROLL
        </div>
      </div>
    </div>
  );
}
