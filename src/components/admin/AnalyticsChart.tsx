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
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = ({
  type = 'line',
  title,
  labels,
  data,
  label = 'Value',
}) => {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data,
        borderColor: '#8fd8ff',
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 250);
          gradient.addColorStop(0, 'rgba(143, 216, 255, 0.35)');
          gradient.addColorStop(1, 'rgba(143, 216, 255, 0.0)');
          return gradient;
        },
        fill: true,
        tension: 0.35,
        borderWidth: 2,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#8fd8ff',
        pointRadius: 4,
        pointHoverRadius: 6,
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
        backgroundColor: 'rgba(11, 12, 14, 0.9)',
        titleColor: '#ffffff',
        bodyColor: '#b6bdc4',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 1,
        padding: 10,
        boxPadding: 4,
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
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
        },
        ticks: {
          color: '#7b828a',
          font: { size: 10 },
        },
      },
    },
  };

  return (
    <div className="w-full h-64">
      {type === 'line' ? <Line data={chartData} options={options} /> : <Bar data={chartData} options={options} />}
    </div>
  );
};

