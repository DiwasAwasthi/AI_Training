import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Folder,
  Package,
  Plus,
  Calendar,
  Loader2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { getInventories, createInventory } from '../api';
import type { Inventory } from '../types';

export default function Inventories() {
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const loadInventories = async () => {
      setLoading(true);
      setError('');
      try {
        const result = await getInventories();
        setInventories(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load inventories.');
      } finally {
        setLoading(false);
      }
    };

    loadInventories();
  }, []);

  const openModal = () => {
    setName('');
    setDescription('');
    setSubmitError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError('');

    if (!name.trim()) {
      setSubmitError('Inventory name is required.');
      return;
    }

    setSubmitLoading(true);
    try {
      const created = await createInventory(name.trim(), description.trim() || undefined);
      setInventories(prev => [created, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create inventory.');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-white text-2xl font-bold tracking-tight">Inventories</h2>
          <p className="text-slate-400 text-sm mt-1">Manage your storage locations and warehouses.</p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors duration-150 shadow-lg shadow-blue-600/20"
        >
          <Plus size={16} />
          New Inventory
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="animate-spin h-8 w-8 text-slate-400" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 mb-6 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" />
          {error}
        </div>
      ) : inventories.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-12 text-center">
          <Archive size={36} className="mx-auto text-slate-500 mb-4" />
          <h3 className="text-white text-lg font-semibold">No inventories yet</h3>
          <p className="text-slate-400 mt-2">Create your first inventory to start tracking categories and items.</p>
          <button
            onClick={openModal}
            className="mt-6 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors duration-150"
          >
            <Plus size={16} />
            Add Inventory
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {inventories.map(inv => (
            <Link
              key={inv.id}
              to={`/inventories/${inv.id}`}
              className="group bg-slate-900 border border-slate-800 hover:border-blue-600/40 rounded-xl p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-black/30 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-600/15 border border-blue-600/25 flex-shrink-0">
                  <Archive size={20} className="text-blue-400" />
                </div>
                <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded-md font-medium">
                  Active
                </span>
              </div>

              <div>
                <h3 className="text-white font-semibold text-base group-hover:text-blue-300 transition-colors duration-150">
                  {inv.name}
                </h3>
                <p className="text-slate-400 text-sm mt-1 line-clamp-2">{inv.description}</p>
              </div>

              <div className="flex items-center gap-4 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                  <Folder size={13} className="text-slate-500" />
                  <span>{inv.category_count} categories</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                  <Package size={13} className="text-slate-500" />
                  <span>{inv.item_count} items</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400 text-xs ml-auto">
                  <Calendar size={13} className="text-slate-500" />
                  <span>{inv.created_at}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-black/40">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-white text-xl font-semibold">Create inventory</h3>
                <p className="text-slate-500 text-sm mt-1">Add a new location for categories and inventory items.</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {submitError && (
              <div className="mb-4 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-300 border border-red-500/20">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-1.5">Inventory name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Warehouse A"
                  className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 text-sm font-medium mb-1.5">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Optional inventory description"
                  className="w-full min-h-[100px] resize-none rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-3">
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-600/50"
                >
                  {submitLoading ? 'Creating...' : 'Create inventory'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
