import { useEffect, useState } from 'react';
import {
  Package,
  CheckCircle,
  AlertTriangle,
  XCircle,
  DollarSign,
  TrendingDown,
  Archive,
  Tag,
  Loader2,
} from 'lucide-react';
import { getDashboardStats, getItems } from '../api';
import type { DashboardStats, Item } from '../types';

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  border: string;
  subLabel?: string;
}

const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');

      try {
        const [dashboardStats, itemList] = await Promise.all([
          getDashboardStats(),
          getItems(),
        ]);

        setStats(dashboardStats);
        setItems(itemList);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center min-h-[320px]">
        <Loader2 className="animate-spin h-10 w-10 text-slate-400" />
      </div>
    );
  }

  const statsCards: StatCard[] = [
    {
      label: 'Total Items',
      value: stats?.total_items ?? 0,
      icon: Package,
      iconBg: 'bg-blue-600/15',
      iconColor: 'text-blue-400',
      border: 'border-blue-600/20',
    },
    {
      label: 'In Stock',
      value: stats?.in_stock ?? 0,
      icon: CheckCircle,
      iconBg: 'bg-emerald-600/15',
      iconColor: 'text-emerald-400',
      border: 'border-emerald-600/20',
      subLabel: `${stats?.total_items ? Math.round((stats.in_stock / stats.total_items) * 100) : 0}% of total`,
    },
    {
      label: 'Low Stock',
      value: stats?.low_stock ?? 0,
      icon: AlertTriangle,
      iconBg: 'bg-amber-500/15',
      iconColor: 'text-amber-400',
      border: 'border-amber-500/20',
      subLabel: 'Needs reorder',
    },
    {
      label: 'Out of Stock',
      value: stats?.out_of_stock ?? 0,
      icon: XCircle,
      iconBg: 'bg-red-600/15',
      iconColor: 'text-red-400',
      border: 'border-red-600/20',
      subLabel: 'Urgent action needed',
    },
    {
      label: 'Total Value',
      value: fmt(stats?.total_value ?? 0),
      icon: DollarSign,
      iconBg: 'bg-blue-600/15',
      iconColor: 'text-blue-400',
      border: 'border-blue-600/20',
      subLabel: 'Retail value',
    },
    {
      label: 'Total Cost',
      value: fmt(stats?.total_cost ?? 0),
      icon: TrendingDown,
      iconBg: 'bg-slate-600/30',
      iconColor: 'text-slate-300',
      border: 'border-slate-600/30',
      subLabel: 'Cost basis',
    },
    {
      label: 'Inventories',
      value: stats?.inventory_count ?? 0,
      icon: Archive,
      iconBg: 'bg-blue-600/15',
      iconColor: 'text-blue-400',
      border: 'border-blue-600/20',
      subLabel: 'Active locations',
    },
    {
      label: 'Categories',
      value: stats?.category_count ?? 0,
      icon: Tag,
      iconBg: 'bg-blue-600/15',
      iconColor: 'text-blue-400',
      border: 'border-blue-600/20',
      subLabel: 'Across all inventories',
    },
  ];

  return (
    <div className="p-6 lg:p-8">
      {/* Page heading */}
      <div className="mb-8">
        <h2 className="text-white text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-slate-400 text-sm mt-1">Overview of your inventory health and metrics.</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 mb-6 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Stat cards — 2 cols mobile, 4 cols desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`bg-slate-900 border ${stat.border} rounded-xl p-5 flex flex-col gap-3 hover:shadow-lg hover:shadow-black/30 transition-shadow duration-200 cursor-default`}
            >
              <div className="flex items-center justify-between">
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{stat.label}</p>
                <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${stat.iconBg}`}>
                  <Icon size={16} className={stat.iconColor} />
                </div>
              </div>
              <div>
                <p className="text-white text-2xl font-bold leading-none">{stat.value}</p>
                {stat.subLabel && (
                  <p className="text-slate-500 text-xs mt-1.5">{stat.subLabel}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent low/out-of-stock items */}
      <div className="mt-8">
        <h3 className="text-white text-base font-semibold mb-4">Attention Required</h3>
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left text-slate-400 font-medium px-5 py-3">Item</th>
                <th className="text-left text-slate-400 font-medium px-5 py-3 hidden sm:table-cell">SKU</th>
                <th className="text-right text-slate-400 font-medium px-5 py-3">Qty</th>
                <th className="text-right text-slate-400 font-medium px-5 py-3 hidden md:table-cell">Min Stock</th>
                <th className="text-center text-slate-400 font-medium px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.filter(i => i.status !== 'in-stock').slice(0, 6).map((item, idx, arr) => (
                <tr
                  key={item.id}
                  className={`${idx < arr.length - 1 ? 'border-b border-slate-800/60' : ''} hover:bg-slate-800/40 transition-colors duration-100`}
                >
                  <td className="px-5 py-3.5 text-slate-200 font-medium">{item.name}</td>
                  <td className="px-5 py-3.5 text-slate-500 font-mono text-xs hidden sm:table-cell">{item.sku}</td>
                  <td className="px-5 py-3.5 text-slate-300 text-right">{item.quantity}</td>
                  <td className="px-5 py-3.5 text-slate-500 text-right hidden md:table-cell">{item.min_stock}</td>
                  <td className="px-5 py-3.5 text-center">
                    {item.status === 'low-stock' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/25">
                        Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/15 text-red-400 border border-red-500/25">
                        Out of Stock
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
