import { useState } from "react";
import { formatNumber } from "../../services/analyticsDateUtils";

const COLORS = [
  "var(--hms-chart)",
  "var(--hms-chart-2)",
  "var(--hms-chart-3)",
  "var(--hms-chart-4)",
  "var(--hms-chart-5)",
  "var(--hms-chart-6)",
];

export function ChartCard({ title, description, action, children, className = "" }) {
  return (
    <section className={`analytics-card analytics-chart-card ${className}`}>
      <header className="analytics-card-heading">
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function ChartEmptyState({ children = "No data is available for this selection." }) {
  return <div className="analytics-chart-empty">{children}</div>;
}

function AccessibleMark({ label, children, onClick, onFocus, onBlur, onMouseEnter, onMouseLeave }) {
  return (
    <g
      role={onClick ? "button" : onFocus ? "img" : undefined}
      tabIndex={onClick || onFocus ? 0 : -1}
      aria-label={label}
      onClick={onClick}
      onKeyDown={onClick ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      } : undefined}
      onFocus={onFocus}
      onBlur={onBlur}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={onClick ? "analytics-chart-clickable" : ""}
    >
      <title>{label}</title>
      {children}
    </g>
  );
}

export function BarChart({ data, labelKey = "name", valueKey = "value", onSelect, selectedId, unit = "", formatValue = formatNumber }) {
  const [active, setActive] = useState(null);
  if (!data.length) return <ChartEmptyState />;

  const width = 760;
  const left = 164;
  const right = 52;
  const top = 12;
  const rowHeight = 34;
  const height = Math.max(180, top + data.length * rowHeight + 26);
  const plotWidth = width - left - right;
  const max = Math.max(1, ...data.map((item) => Number(item[valueKey] ?? 0)));
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="analytics-chart-wrap">
      <svg className="analytics-svg analytics-bar-svg" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Horizontal bar chart">
        {ticks.map((fraction) => {
          const x = left + plotWidth * fraction;
          return (
            <g key={fraction}>
              <line className="analytics-grid-line" x1={x} y1={top} x2={x} y2={height - 18} />
              <text className="analytics-axis-text" x={x} y={height - 2} textAnchor="middle">{formatNumber(max * fraction)}</text>
            </g>
          );
        })}
        {data.map((item, index) => {
          const y = top + index * rowHeight + 6;
          const value = Number(item[valueKey] ?? 0);
          const barWidth = plotWidth * value / max;
          const label = `${item[labelKey]} · ${formatValue(value)}${unit ? ` ${unit}` : ""}`;
          const selected = selectedId && (item.id === selectedId || item.departmentId === selectedId);
          return (
            <g key={`${item.id ?? item[labelKey]}`} className="analytics-bar-row">
              <text className="analytics-category-text" x={left - 12} y={y + 13} textAnchor="end">{item[labelKey]}</text>
              <AccessibleMark
                label={label}
                onClick={onSelect ? () => onSelect(item.id ?? item.departmentId) : undefined}
                onFocus={() => setActive(label)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(label)}
                onMouseLeave={() => setActive(null)}
              >
                <rect
                  x={left}
                  y={y}
                  width={Math.max(1, barWidth)}
                  height={20}
                  rx={6}
                  fill={selected ? "var(--hms-chart-2)" : COLORS[index % COLORS.length]}
                  className="analytics-bar-rect"
                />
                <text className="analytics-value-text" x={Math.min(width - 4, left + barWidth + 8)} y={y + 14}>
                  {formatValue(value)}
                </text>
              </AccessibleMark>
            </g>
          );
        })}
      </svg>
      <div className="analytics-chart-tooltip" aria-live="polite">{active ?? "Hover or focus a bar for details."}</div>
    </div>
  );
}

export function LineChart({ data, series, xKey = "label", xAxisLabel = "Date", yAxisLabel = "Count", formatValue = formatNumber }) {
  const [active, setActive] = useState(null);
  if (!data.length) return <ChartEmptyState />;

  const width = 760;
  const height = 280;
  const left = 58;
  const right = 18;
  const top = 18;
  const bottom = 52;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const max = Math.max(1, ...data.flatMap((item) => series.map(({ key }) => Number(item[key] ?? 0))));
  const pointX = (index) => left + (data.length === 1 ? plotWidth / 2 : index * plotWidth / (data.length - 1));
  const pointY = (value) => top + plotHeight - (Number(value) / max) * plotHeight;
  const labelIndexes = new Set(data.map((_, index) => index).filter((index) => (
    index === 0 || index === data.length - 1 || index % Math.max(1, Math.ceil(data.length / 6)) === 0
  )));

  return (
    <div className="analytics-chart-wrap">
      <svg className="analytics-svg analytics-line-svg" viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`${yAxisLabel} by ${xAxisLabel}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = top + plotHeight * fraction;
          return (
            <g key={fraction}>
              <line className="analytics-grid-line" x1={left} y1={y} x2={width - right} y2={y} />
              <text className="analytics-axis-text" x={left - 8} y={y + 4} textAnchor="end">{formatValue(max * (1 - fraction))}</text>
            </g>
          );
        })}
        {series.map((item, seriesIndex) => {
          const points = data.map((point, index) => `${pointX(index)},${pointY(point[item.key])}`).join(" ");
          return (
            <polyline
              key={item.key}
              className="analytics-line-path"
              points={points}
              stroke={item.color ?? COLORS[seriesIndex % COLORS.length]}
            />
          );
        })}
        {data.map((point, index) => (
          <g key={point.key ?? point[xKey]}>
            {series.map((item, seriesIndex) => {
              const value = Number(point[item.key] ?? 0);
              const label = `${point[xKey]} · ${item.label}: ${formatValue(value)}`;
              return (
                <AccessibleMark
                  key={`${point.key ?? point[xKey]}-${item.key}`}
                  label={label}
                  onFocus={() => setActive(label)}
                  onBlur={() => setActive(null)}
                  onMouseEnter={() => setActive(label)}
                  onMouseLeave={() => setActive(null)}
                >
                  <circle
                    cx={pointX(index)}
                    cy={pointY(value)}
                    r={active === label ? 6 : 3.5}
                    fill={item.color ?? COLORS[seriesIndex % COLORS.length]}
                    className="analytics-line-point"
                  />
                </AccessibleMark>
              );
            })}
            {labelIndexes.has(index) && (
              <text className="analytics-axis-text" x={pointX(index)} y={height - 30} textAnchor="middle">
                {point[xKey]}
              </text>
            )}
          </g>
        ))}
        <text className="analytics-axis-caption" x={left + plotWidth / 2} y={height - 4} textAnchor="middle">{xAxisLabel}</text>
      </svg>
      <div className="analytics-chart-legend">
        {series.map((item, index) => (
          <span key={item.key}><i style={{ background: item.color ?? COLORS[index % COLORS.length] }} />{item.label}</span>
        ))}
      </div>
      <div className="analytics-chart-tooltip" aria-live="polite">{active ?? "Hover or focus a point for details."}</div>
    </div>
  );
}

function slicePath(cx, cy, radius, start, end, innerRadius = 0) {
  const polar = (r, angle) => [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  const [x1, y1] = polar(radius, start);
  const [x2, y2] = polar(radius, end);
  const largeArc = end - start > Math.PI ? 1 : 0;
  if (innerRadius === 0) {
    return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  }
  const [ix2, iy2] = polar(innerRadius, end);
  const [ix1, iy1] = polar(innerRadius, start);
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1} Z`;
}

function SegmentedChart({ data, labelKey, valueKey, innerRadius = 0 }) {
  const [active, setActive] = useState(null);
  const total = data.reduce((sum, item) => sum + Number(item[valueKey] ?? 0), 0);
  if (!data.length || !total) return <ChartEmptyState />;
  const radius = 94;
  const center = 112;

  return (
    <div className="analytics-donut-layout">
      <div className="analytics-donut-wrap">
        <svg className="analytics-donut-svg" viewBox="0 0 224 224" role="group" aria-label="Distribution chart">
          {data.map((item, index) => {
            const value = Number(item[valueKey] ?? 0);
            const start = -Math.PI / 2 + data.slice(0, index).reduce((sum, entry) => (
              sum + Number(entry[valueKey] ?? 0) / total * Math.PI * 2
            ), 0);
            const end = start + value / total * Math.PI * 2;
            const label = `${item[labelKey]} · ${formatNumber(value)} (${((value / total) * 100).toFixed(1)}%)`;
            return (
              <AccessibleMark
                key={item.id ?? item[labelKey]}
                label={label}
                onFocus={() => setActive(label)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(label)}
                onMouseLeave={() => setActive(null)}
              >
                <path
                  d={slicePath(center, center, radius, start, end, innerRadius)}
                  fill={COLORS[index % COLORS.length]}
                  className="analytics-pie-slice"
                />
              </AccessibleMark>
            );
          })}
          {innerRadius > 0 && (
            <g className="analytics-donut-total">
              <text x={center} y={center - 3} textAnchor="middle">{formatNumber(total)}</text>
              <text x={center} y={center + 18} textAnchor="middle">Total</text>
            </g>
          )}
        </svg>
      </div>
      <div className="analytics-donut-details">
        <div className="analytics-chart-tooltip" aria-live="polite">{active ?? `${formatNumber(total)} total`}</div>
        <div className="analytics-chart-legend analytics-chart-legend-stacked">
          {data.map((item, index) => (
            <span key={item.id ?? item[labelKey]}>
              <i style={{ background: COLORS[index % COLORS.length] }} />
              <b>{item[labelKey]}</b>
              <small>{formatNumber(item[valueKey])}</small>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DonutChart({ data, labelKey = "name", valueKey = "value" }) {
  return <SegmentedChart data={data} labelKey={labelKey} valueKey={valueKey} innerRadius={58} />;
}

export function PieChart({ data, labelKey = "name", valueKey = "value" }) {
  return <SegmentedChart data={data} labelKey={labelKey} valueKey={valueKey} />;
}
