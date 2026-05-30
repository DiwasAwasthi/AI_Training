import { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ChevronRight, Loader2, AlertTriangle } from 'lucide-react';
import { getInventory, getCategories, getItems } from '../api';
import type { Inventory, Category, Item, ItemStatus } from '../types';

const STATUS_STYLES: Record<ItemStatus, string> = {
  'in-stock': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  'low-stock': 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  'out-of-stock': 'bg-red-500/15 text-red-400 border-red-500/25',
};

const STATUS_LABELS: Record<ItemStatus, string> = {
  'in-stock': 'In Stock',
  'low-stock': 'Low Stock',
  'out-of-stock': 'Out of Stock',
};

const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function CategoryDetail() {
  const { invId, catId } = useParams<{ invId: string; catId: string }>();
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!invId || !catId) return;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [inventoryResult, categoriesResult, itemsResult] = await Promise.all([
          getInventory(invId),
          getCategories(invId),
          getItems({ cat_id: catId }),
        ]);
        setInventory(inventoryResult);
        setCategories(categoriesResult);
        setItems(itemsResult);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load category items.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [invId, catId]);

  const category = categories.find(c => c.id === catId);

  if (!invId || !catId) return <Navigate to="/inventories" replace />;
  if (!loading && (!inventory || !category)) return <Navigate to="/inventories" replace />;

  return (
    <div className="p-6 lg:p-8">
      {loading ? (
        <div className="flex items-center justify-center min-h-[320px]">
          <Loader2 className="animate-spin h-10 w-10 text-slate-400" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 mb-6 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" />
          {error}
        </div>
      ) : (
        <> 
          <nav className="flex items-center gap-1.5 text-sm mb-6 flex-wrap">
            <Link to="/inventories" className="text-slate-400 hover:text-slate-200 transition-colors">
              Inventories
            </Link>
            <ChevronRight size={14} className="text-slate-600" />
            <Link to={`/inventories/${invId}`} className="text-slate-400 hover:text-slate-200 transition-colors">
              {inventory?.name}
            </Link>
            <ChevronRight size={14} className="text-slate-600" />
            <span className="text-slate-200 font-medium">{category?.name}</span>
          </nav>

          <div className="mb-8">
            <h2 className="text-white text-2xl font-bold tracking-tight">{category?.name}</h2>
            <p className="text-slate-400 text-sm mt-1">{category?.description}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[800px]">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40">
                    <th className="text-left text-slate-400 font-medium px-5 py-3.5">Name</th>
                    <th className="text-left text-slate-400 font-medium px-5 py-3.5">SKU</th>
                    <th className="text-right text-slate-400 font-medium px-5 py-3.5">Qty</th>
                    <th className="text-right text-slate-400 font-medium px-5 py-3.5">Min Stock</th>
                    <th className="text-right text-slate-400 font-medium px-5 py-3.5">Price</th>
                    <th className="text-right text-slate-400 font-medium px-5 py-3.5">Cost</th>
                    <th className="text-left text-slate-400 font-medium px-5 py-3.5">Supplier</th>
                    <th className="text-left text-slate-400 font-medium px-5 py-3.5">Unit</th>
                    <th className="text-center text-slate-400 font-medium px-5 py-3.5">Status</th>
                    <th className="text-left text-slate-400 font-medium px-5 py-3.5">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr
                      key={item.id}
                      className={`${idx < items.length - 1 ? 'border-b border-slate-800/60' : ''} hover:bg-slate-800/40 transition-colors duration-100`}
                    >
                      <td className="px-5 py-3.5 text-slate-200 font-medium">{item.name}</td>
                      <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{item.sku}</td>
                      <td className="px-5 py-3.5 text-slate-300 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-right tabular-nums">{item.min_stock}</td>
                      <td className="px-5 py-3.5 text-slate-300 text-right tabular-nums">{fmt(item.price)}</td>
                      <td className="px-5 py-3.5 text-slate-500 text-right tabular-nums">{fmt(item.cost)}</td>
                      <td className="px-5 py-3.5 text-slate-400">{item.supplier}</td>
                      <td className="px-5 py-3.5 text-slate-500">{item.unit}</td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[item.status]}`}>
                          {STATUS_LABELS[item.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{item.last_updated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
