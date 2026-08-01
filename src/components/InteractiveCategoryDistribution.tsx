import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as ChartTooltip,
  Legend,
  Sector,
} from 'recharts';
import { Layout } from 'lucide-react';

interface CategoryData {
  name: string;
  value: number;
  color: string;
}

interface InteractiveCategoryDistributionProps {
  data: Record<string, number> | CategoryData[];
  onSelectCategory?: (category: string | null) => void;
  selectedCategory?: string | null;
  title?: string;
}

const DEFAULT_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6', '#06b6d4'];

const renderActiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;

  return (
    <g>
      <text x={cx} y={cy - 8} dy={8} textAnchor="middle" className="text-sm font-bold text-zinc-100">
        {payload.name}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" className="text-xs font-mono text-zinc-500">
        {value} projects ({(percent * 100).toFixed(0)}%)
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 8}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 10}
        outerRadius={outerRadius + 14}
        fill={fill}
      />
    </g>
  );
};

export default function InteractiveCategoryDistribution({
  data,
  onSelectCategory,
  selectedCategory,
  title = 'Project Category Distribution',
}: InteractiveCategoryDistributionProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const formattedData: CategoryData[] = useMemo(() => {
    if (Array.isArray(data)) return data;
    return Object.entries(data)
      .map(([name, value], idx) => ({
        name,
        value,
        color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      }))
      .filter((d) => d.value > 0);
  }, [data]);

  const handlePieClick = (entry: CategoryData) => {
    const next = selectedCategory === entry.name ? null : entry.name;
    if (onSelectCategory) onSelectCategory(next);
  };

  return (
    <div className="glass-panel p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layout className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
        </div>
        {selectedCategory && (
          <button
            onClick={() => onSelectCategory && onSelectCategory(null)}
            className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono transition"
          >
            Clear Filter
          </button>
        )}
      </div>

      <div className="flex-1 min-h-[260px] flex items-center justify-center relative">
        {formattedData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                data={formattedData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onClick={(_, index) => handlePieClick(formattedData[index])}
                className="cursor-pointer"
              >
                {formattedData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke={selectedCategory === entry.name ? '#ffffff' : 'transparent'}
                    strokeWidth={selectedCategory === entry.name ? 2 : 0}
                    className="transition-all duration-200"
                  />
                ))}
              </Pie>
              <ChartTooltip
                contentStyle={{
                  background: 'rgba(10, 10, 15, 0.95)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                  color: '#f4f4f5',
                }}
                itemStyle={{ color: '#e4e4e7', fontSize: '12px' }}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="circle"
                formatter={(value: string, entry: any) => (
                  <span
                    onClick={() => handlePieClick({ name: value, value: entry.payload.value, color: entry.color })}
                    className={`text-xs font-medium cursor-pointer transition ${
                      selectedCategory === value
                        ? 'text-indigo-400 font-bold underline'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {value} ({entry.payload.value})
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-xs text-zinc-500 italic">No category metrics available</div>
        )}
      </div>
    </div>
  );
}
