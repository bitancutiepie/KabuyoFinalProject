import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, formatPeso } from '../../services/api';
import { AnalyticsChart } from '../../components/admin/AnalyticsChart';
import {
  DownloadSimple,
  SteeringWheel,
  HandCoins,
  ChatCircle,
  Star,
  CircleNotch,
} from '@phosphor-icons/react';

export const AdminDashboardPage: React.FC = () => {
  const { data: summary, isLoading } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api.admin.summary(),
  });

  const kpis = summary?.kpis || {
    listed: 0,
    available: 0,
    activeHolds: 0,
    depositsHeld: 0,
    depositsHeldLabel: '',
    completedSales: 0,
    revenue: 0,
    revenueLabel: '',
    newTestDrives: 0,
    pendingConsignments: 0,
    newInquiries: 0,
    pendingReviews: 0,
  };

  const waitingCount =
    (kpis.newTestDrives || 0) +
    (kpis.pendingConsignments || 0) +
    (kpis.newInquiries || 0) +
    (kpis.pendingReviews || 0);

  const todoItems = [
    {
      to: '/admin/test-drives',
      count: kpis.newTestDrives || 0,
      label: 'test drive requests waiting for a yes',
      icon: <SteeringWheel size={16} />,
    },
    {
      to: '/admin/consignments',
      count: kpis.pendingConsignments || 0,
      label: 'cars offered to us, not looked at yet',
      icon: <HandCoins size={16} />,
    },
    {
      to: '/admin/messages',
      count: kpis.newInquiries || 0,
      label: 'messages with no reply',
      icon: <ChatCircle size={16} />,
    },
    {
      to: '/admin/reviews',
      count: kpis.pendingReviews || 0,
      label: 'reviews to check',
      icon: <Star size={16} />,
    },
  ].filter((item) => item.count > 0);

  const handleExport = async () => {
    try {
      const res = await api.cars.list({ limit: 100 });
      const cars = res.items || [];
      const header = ['Stock', 'Car', 'Brand', 'Model', 'Year', 'Price', 'Gearbox', 'Fuel', 'Mileage', 'Status'];
      const lines = [header.join(',')].concat(
        cars.map((car) =>
          [
            car.stock_no || '',
            car.title || `${car.model_year} ${car.brand} ${car.model}`,
            car.brand || '',
            car.model || '',
            car.model_year || '',
            car.price || 0,
            car.transmission || '',
            car.fuel_type || '',
            car.mileage_km || '',
            car.status || '',
          ]
            .map((cell) => '"' + String(cell ?? '').replace(/"/g, '""') + '"')
            .join(',')
        )
      );

      const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `kabuyo-cars-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Failed to export cars:', err);
    }
  };

  const monthName = (m: string) => {
    const [year, mon] = String(m).split('-');
    if (!year || !mon) return m;
    return new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit' }).format(
      new Date(Number(year), Number(mon) - 1, 1)
    );
  };

  const salesDataList = summary?.charts?.sales || [];
  const salesLabels = salesDataList.length
    ? salesDataList.map((row) => monthName(row.month))
    : ['No sales yet'];
  const salesData = salesDataList.length
    ? salesDataList.map((row) => Number(row.revenue) || 0)
    : [0];

  const funnelSteps = summary?.charts?.funnel?.steps || [];
  const funnelLabels = funnelSteps.length
    ? funnelSteps.map((step) => step.label)
    : ['Listed', 'Held', 'Sold'];
  const funnelData = funnelSteps.length
    ? funnelSteps.map((step) => Number(step.value) || 0)
    : [0, 0, 0];

  if (isLoading) {
    return (
      <div className="adm-loading" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <CircleNotch size={18} className="animate-spin" />
        Loading dashboard overview&hellip;
      </div>
    );
  }

  return (
    <section className="adm-view" data-view-panel="overview">
      <header className="view-head">
        <div className="view-head-text">
          <h1>Overview</h1>
          <p>What needs you today, and how the lot is doing.</p>
        </div>
        <div className="view-actions">
          <button type="button" className="btn-soft" onClick={handleExport}>
            <DownloadSimple size={16} />
            Download car list
          </button>
        </div>
      </header>

      {/* Key Numbers / KPI Row */}
      <section className="kpi-row" id="ov-kpis" aria-label="Key numbers">
        <article className="kpi">
          <span className="label">Cars listed</span>
          <span className="value">{kpis.listed ?? 0}</span>
          <span className="hint">{kpis.available ?? 0} ready to sell</span>
        </article>

        <article className="kpi">
          <span className="label">Cars on hold</span>
          <span className="value">{kpis.activeHolds ?? 0}</span>
          <span className="hint">
            {kpis.depositsHeldLabel || formatPeso(kpis.depositsHeld || 0)} in deposits
          </span>
        </article>

        <article className="kpi">
          <span className="label">Sales</span>
          <span className="value">{kpis.completedSales ?? 0}</span>
          <span className="hint">
            {kpis.revenueLabel || formatPeso(kpis.revenue || 0)} collected
          </span>
        </article>

        <article className="kpi">
          <span className="label">Waiting on you</span>
          <span className="value">{waitingCount}</span>
          <span className="hint">Bookings, sellers, messages and reviews</span>
        </article>
      </section>

      {/* Interactive Activity / Waiting on you Card */}
      <section className="todo-card">
        <header>
          <h2>Waiting on you</h2>
          <span>Click a line to open it</span>
        </header>
        <div className="todo-list" id="ov-todo">
          {todoItems.length === 0 ? (
            <div className="todo-row is-clear">Nothing is waiting. Everything is up to date.</div>
          ) : (
            todoItems.map((item, idx) => (
              <Link key={idx} to={item.to} className="todo-row">
                <strong>{item.count}</strong>
                <span>{item.label}</span>
                <span className="hint">Open</span>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Analytics Charts Grid */}
      <section className="chart-grid">
        <article className="chart-card">
          <header>
            <h2>Sales by month</h2>
            <span>Money from finished deals</span>
          </header>
          <div className="canvas-wrap">
            <AnalyticsChart
              type="line"
              labels={salesLabels}
              data={salesData}
              label="Revenue"
              formatValue={(val) => formatPeso(val)}
            />
          </div>
        </article>

        <article className="chart-card">
          <header>
            <h2>Where people drop off</h2>
            <span>From listing to sale</span>
          </header>
          <div className="canvas-wrap">
            <AnalyticsChart
              type="bar"
              labels={funnelLabels}
              data={funnelData}
              label="Cars"
            />
          </div>
        </article>
      </section>
    </section>
  );
};

