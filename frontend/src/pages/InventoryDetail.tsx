import { useEffect, useState, FormEvent } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ChevronRight,
  Package,
  Tag,
  Loader2,
  AlertTriangle,
  Plus,
  X,
} from 'lucide-react';
import { getInventory, getCategories, createCategory } from '../api';
import type { Inventory, Category } from '../types';

export default function InventoryDetail() {
  const { invId } = useParams<{ invId: string }>();
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const refreshCategories = async (inventoryId: string) => {
    const categoriesResult = await getCategories(inventoryId);
    setCategories(categoriesResult);
  };

  useEffect(() => {
    if (!invId) return;

    const loadInventory = async () => {
      setLoading(true);
      setError('');
      try {
        const [inventoryResult, categoriesResult] = await Promise.all([
          getInventory(invId),
          getCategories(invId),
        ]);
        setInventory(inventoryResult);
        setCategories(categoriesResult);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load inventory.');
      } finally {
        setLoading(false);
      }
    };

    loadInventory();
  }, [invId]);

  const handleOpenModal = () => {
    setCategoryName('');
    setCategoryDescription('');
    setSubmitError('');
    setIsModalOpen(true);
  };

  const handleCreateCategory = async (event: FormEvent) => {
    event.preventDefault();
    if (!invId) return;

    if (!categoryName.trim()) {
      setSubmitError('Category name is required.');
      return;
    }

    setSubmitLoading(true);
    setSubmitError('');
    try {
      await createCategory(invId, categoryName.trim(), categoryDescription.trim() || undefined);
      await refreshCategories(invId);
      setIsModalOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (!invId) return <Navigate to="/inventories" replace />;
  if (!loading && !inventory) return <Navigate to="/inventories" replace />;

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
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <nav className="flex items-center gap-1.5 text-sm mb-3">
                <Link to="/inventories" className="text-slate-400 hover:text-slate-200 transition-colors">
                  Inventories
                </Link>
                <ChevronRight size={14} className="text-slate-600" />
                <span className="text-slate-200 font-medium">{inventory?.name}</span>
              </nav>
              <div>
                <h2 className="text-white text-2xl font-bold tracking-tight">{inventory?.name}</h2>
                <p className="text-slate-400 text-sm mt-1">{inventory?.description}</p>
              </div>
            </div>
            <button
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              <Plus size={16} />
              New Category
            </button>
          </div>

          <h3 className="text-slate-200 text-sm font-semibold uppercase tracking-wider mb-4">
            Categories
          </h3>
          {categories.length === 0 ? (
            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-10 text-center">
              <Tag size={32} className="mx-auto text-slate-500 mb-4" />
              <h3 className="text-white text-lg font-semibold">No categories yet</h3>
              <p className="text-slate-400 mt-2">Add the first category for this inventory to start organizing your items.</p>
              <button
                onClick={handleOpenModal}
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <Plus size={16} />
                Add category
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {categories.map(cat => (
                <Link
                  key={cat.id}
                  to={`/inventories/${invId}/${cat.id}`}
                  className="group bg-slate-900 border border-slate-800 hover:border-blue-600/40 rounded-xl p-6 flex flex-col gap-4 hover:shadow-lg hover:shadow-black/30 transition-all duration-200"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-600/15 border border-blue-600/25 flex-shrink-0">
                      <Tag size={20} className="text-blue-400" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-base group-hover:text-blue-300 transition-colors duration-150">
                      {cat.name}
                    </h3>
                    <p className="text-slate-400 text-sm mt-1 line-clamp-2">{cat.description}</p>
                  </div>
                  <div className="flex items-center gap-3 pt-2 border-t border-slate-800">
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <Package size={13} className="text-slate-500" />
                      <span>{cat.item_count} items</span>
                    </div>
                    <span className="text-slate-600 text-xs ml-auto">Created {cat.created_at}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-black/40">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-white text-xl font-semibold">Create category</h3>
                <p className="text-slate-500 text-sm mt-1">Add a new category for this inventory.</p>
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

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-1.5">Category name</label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={e => setCategoryName(e.target.value)}
                  placeholder="Electronics"
                  className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-1.5">Description</label>
                <textarea
                  value={categoryDescription}
                  onChange={e => setCategoryDescription(e.target.value)}
                  placeholder="Optional category description"
                  className="w-full min-h-[100px] resize-none rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mt-3">
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-600/50"
                >
                  {submitLoading ? 'Creating...' : 'Create category'}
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
