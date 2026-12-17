interface WaveformBarsProps {
  levels: number[];
  maxHeight?: number;
  barWidth?: number;
  gap?: number;
  activeColor?: string;
}

export function WaveformBars({
  levels,
  maxHeight = 28,
  barWidth = 3,
  gap = 3,
  activeColor = '#10B981',
}: WaveformBarsProps) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
        height: maxHeight,
      }}
      aria-hidden="true"
    >
      {levels.map((lvl, idx) => {
        const height = Math.max(4, Math.round(lvl * maxHeight));
        return (
          <span
            key={idx}
            style={{
              width: barWidth,
              height,
              borderRadius: 99,
              backgroundColor: activeColor,
              transition: 'height 0.08s ease',
              opacity: 0.7 + lvl * 0.3,
            }}
          />
        );
      })}
    </div>
  );
}
