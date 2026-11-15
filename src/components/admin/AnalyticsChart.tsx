import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface AnalyticsChartProps {
  type?: 'line' | 'bar';
  title?: string;
  labels: string[];
  data: number[];
  label?: string;
  formatValue?: (val: number) => string;
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = ({
  type = 'line',
  title,
  labels,
  data,
  label = 'Value',
  formatValue,
}) => {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data,
        borderColor: '#ffffff',
        backgroundColor: (context: any) => {
          if (type === 'bar') {
            return 'rgba(255, 255, 255, 0.65)';
          }
          const ctx = context.chart?.ctx;
          if (!ctx) return 'rgba(255, 255, 255, 0.1)';
          const gradient = ctx.createLinearGradient(0, 0, 0, 240);
          gradient.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
          gradient.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
          return gradient;
        },
        borderRadius: type === 'bar' ? 4 : 0,
        fill: true,
        tension: 0.35,
        borderWidth: type === 'bar' ? 1 : 2,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#ffffff',
        pointRadius: 3,
        pointHoverRadius: 5,
      },
    ],
  };

  const options: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(14, 16, 20, 0.95)',
        titleColor: '#ffffff',
        titleFont: { size: 12, weight: '600' },
        bodyColor: '#b6bdc4',
        bodyFont: { size: 11 },
        borderColor: 'rgba(255, 255, 255, 0.18)',
        borderWidth: 1,
        padding: 10,
        boxPadding: 4,
        cornerRadius: 8,
        callbacks: formatValue
          ? {
              label: (context: any) => ` ${label}: ${formatValue(context.parsed.y ?? context.raw)}`,
            }
          : undefined,
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
        },
        ticks: {
          color: '#7b828a',
          font: { size: 10 },
        },
        border: { display: false },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
        },
        ticks: {
          color: '#7b828a',
          font: { size: 10 },
          callback: formatValue
            ? (value: any) => (value >= 1000000 ? `₱${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `₱${(value / 1000).toFixed(0)}k` : value)
            : undefined,
        },
        border: { display: false },
      },
    },
  };

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '220px' }}>
      {type === 'line' ? <Line data={chartData} options={options} /> : <Bar data={chartData} options={options} />}
    </div>
  );
};
