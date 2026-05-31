interface SparkLineProps {
  data: number[];
  width?: number;
  height?: number;
}

export function SparkLine({ data, width = 80, height = 24 }: SparkLineProps) {
  if (!data || data.length < 2) return null;

  const max = Math.max(...data, 1);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pad = 2;

  const points = data.map((v, i) => ({
    x: pad + (i / (data.length - 1)) * (width - 2 * pad),
    y: pad + (1 - (v - min) / range) * (height - 2 * pad),
  }));

  const polyline = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const first = data[0];
  const last = data[data.length - 1];
  const trend = last > first * 1.05 ? 'up' : last < first * 0.95 ? 'down' : 'flat';
  const color = trend === 'up' ? '#ef4444' : trend === 'down' ? '#22c55e' : '#6b7280';

  const areaPath = [
    `M ${points[0].x.toFixed(1)},${(height - pad).toFixed(1)}`,
    ...points.map(p => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    `L ${points[points.length - 1].x.toFixed(1)},${(height - pad).toFixed(1)}`,
    'Z',
  ].join(' ');

  const gradId = `sg-${trend}-${width}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline
        points={polyline}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle
        cx={points[points.length - 1].x.toFixed(1)}
        cy={points[points.length - 1].y.toFixed(1)}
        r="2"
        fill={color}
      />
    </svg>
  );
}
