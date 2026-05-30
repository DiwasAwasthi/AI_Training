import { useEffect, useMemo, useState, FormEvent } from 'react';
import { Search, PackageSearch, Loader2, AlertTriangle, Plus, X } from 'lucide-react';
import { getItems, getInventories, getCategories, createItem } from '../api';
import type { Item, ItemStatus, Category } from '../types';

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

const STATUS_OPTIONS: ItemStatus[] = ['in-stock', 'low-stock', 'out-of-stock'];

export default function Items() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [categoryInventories, setCategoryInventories] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState('');
  const [itemQuantity, setItemQuantity] = useState(0);
  const [itemMinStock, setItemMinStock] = useState(0);
  const [itemPrice, setItemPrice] = useState(0);
  const [itemCost, setItemCost] = useState(0);
  const [itemSupplier, setItemSupplier] = useState('');
  const [itemUnit, setItemUnit] = useState('pieces');
  const [itemStatus, setItemStatus] = useState<ItemStatus>('in-stock');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const hasCategories = categories.length > 0;

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');

      try {
        const [itemsResult, inventoriesResult] = await Promise.all([
          getItems(),
          getInventories(),
        ]);

        const categoriesByInventory = await Promise.all(
          inventoriesResult.map(inv => getCategories(inv.id)),
        );

        const flatCategories: Category[] = categoriesByInventory.flat();
        const nameMap: Record<string, string> = {};
        const inventoryMap: Record<string, string> = {};

        categoriesByInventory.forEach((categoryList, index) => {
          const inventoryName = inventoriesResult[index]?.name;
          categoryList.forEach(category => {
            nameMap[category.id] = category.name;
            if (inventoryName) {
              inventoryMap[category.id] = inventoryName;
            }
          });
        });

        setItems(itemsResult);
        setCategories(flatCategories);
        setCategoryNames(nameMap);
        setCategoryInventories(inventoryMap);
        setItemCategoryId(flatCategories[0]?.id ?? '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load items.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q),
    );
  }, [items, query]);

  const getInventoryName = (catId: string) =>
    categoryInventories[catId] ?? 'Unknown inventory';

  const getCategoryName = (catId: string) =>
    categoryNames[catId] ?? catId;

  const openModal = () => {
    setSubmitError('');
    setItemName('');
    setItemSku('');
    setItemQuantity(0);
    setItemMinStock(0);
    setItemPrice(0);
    setItemCost(0);
    setItemSupplier('');
    setItemUnit('pieces');
    setItemStatus('in-stock');
    setItemCategoryId(categories[0]?.id ?? '');
    setIsModalOpen(true);
  };

  const handleCreateItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!itemName.trim()) {
      setSubmitError('Item name is required.');
      return;
    }
    if (!itemSku.trim()) {
      setSubmitError('SKU is required.');
      return;
    }
    if (!itemCategoryId) {
      setSubmitError('Select a category to save the item.');
      return;
    }

    setSubmitLoading(true);
    setSubmitError('');

    try {
      const created = await createItem({
        name: itemName.trim(),
        sku: itemSku.trim(),
        category_id: itemCategoryId,
        quantity: itemQuantity,
        min_stock: itemMinStock,
        price: itemPrice,
        cost: itemCost,
        supplier: itemSupplier.trim() || undefined,
        unit: itemUnit,
        status: itemStatus,
        image: undefined,
      });
      setItems(prev => [created, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create item.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center min-h-[320px]">
        <Loader2 className="animate-spin h-10 w-10 text-slate-400" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {error && (
        <div className="flex items-center gap-2 mb-6 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" />
          {error}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-white text-2xl font-bold tracking-tight">All Items</h2>
          <p className="text-slate-400 text-sm mt-1">
            {filtered.length} of {items.length} items across all inventories.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by name or SKU…"
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <button
            onClick={openModal}
            className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={16} />
            New Item
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-slate-800 mb-4">
            <PackageSearch size={28} className="text-slate-500" />
          </div>
          <h3 className="text-slate-200 font-semibold text-base mb-1">No items found</h3>
          <p className="text-slate-500 text-sm max-w-xs">
            No items match “{query}”. Try searching by a different name or SKU.
          </p>
          <button
            onClick={() => setQuery('')}
            className="mt-4 text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800/40">
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">Name</th>
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">SKU</th>
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">Inventory</th>
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">Category</th>
                  <th className="text-right text-slate-400 font-medium px-5 py-3.5">Qty</th>
                  <th className="text-right text-slate-400 font-medium px-5 py-3.5">Price</th>
                  <th className="text-right text-slate-400 font-medium px-5 py-3.5">Cost</th>
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">Supplier</th>
                  <th className="text-center text-slate-400 font-medium px-5 py-3.5">Status</th>
                  <th className="text-left text-slate-400 font-medium px-5 py-3.5">Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`${idx < filtered.length - 1 ? 'border-b border-slate-800/60' : ''} hover:bg-slate-800/40 transition-colors duration-100`}
                  >
                    <td className="px-5 py-3.5 text-slate-200 font-medium">{item.name}</td>
                    <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{item.sku}</td>
                    <td className="px-5 py-3.5 text-slate-400 text-xs">{getInventoryName(item.category_id)}</td>
                    <td className="px-5 py-3.5 text-slate-400 text-xs">{getCategoryName(item.category_id)}</td>
                    <td className="px-5 py-3.5 text-slate-300 text-right tabular-nums">{item.quantity}</td>
                    <td className="px-5 py-3.5 text-slate-300 text-right tabular-nums">{fmt(item.price)}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-right tabular-nums">{fmt(item.cost)}</td>
                    <td className="px-5 py-3.5 text-slate-400">{item.supplier || '—'}</td>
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
      )}

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-black/40">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-white text-xl font-semibold">Create item</h3>
                <p className="text-slate-500 text-sm mt-1">Add a new inventory item and assign it to a category.</p>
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

            {!hasCategories ? (
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center">
                <p className="text-slate-300 text-sm">You need at least one category before adding items.</p>
                <p className="text-slate-500 text-sm mt-2">Create a category in an inventory first, then come back to add items.</p>
              </div>
            ) : (
              <form onSubmit={handleCreateItem} className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Name</label>
                    <input
                      type="text"
                      value={itemName}
                      onChange={e => setItemName(e.target.value)}
                      placeholder="Product name"
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">SKU</label>
                    <input
                      type="text"
                      value={itemSku}
                      onChange={e => setItemSku(e.target.value)}
                      placeholder="SKU-001"
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Category</label>
                    <select
                      value={itemCategoryId}
                      onChange={e => setItemCategoryId(e.target.value)}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      required
                    >
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>
                          {getInventoryName(category.id)} / {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Quantity</label>
                    <input
                      type="number"
                      value={itemQuantity}
                      onChange={e => setItemQuantity(Number(e.target.value))}
                      min={0}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Minimum stock</label>
                    <input
                      type="number"
                      value={itemMinStock}
                      onChange={e => setItemMinStock(Number(e.target.value))}
                      min={0}
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Price</label>
                    <input
                      type="number"
                      value={itemPrice}
                      onChange={e => setItemPrice(Number(e.target.value))}
                      min={0}
                      step="0.01"
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Cost</label>
                    <input
                      type="number"
                      value={itemCost}
                      onChange={e => setItemCost(Number(e.target.value))}
                      min={0}
                      step="0.01"
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 text-sm font-medium mb-1.5">Supplier</label>
                    <input
                      type="text"
                      value={itemSupplier}
                      onChange={e => setItemSupplier(e.target.value)}
                      placeholder="Supplier name"
                      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 text-sm font-medium mb-1.5">Unit</label>
                      <input
                        type="text"
                        value={itemUnit}
                        onChange={e => setItemUnit(e.target.value)}
                        className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 text-sm font-medium mb-1.5">Status</label>
                      <select
                        value={itemStatus}
                        onChange={e => setItemStatus(e.target.value as ItemStatus)}
                        className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      >
                        {STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 col-span-full mt-1">
                  <button
                    type="submit"
                    disabled={submitLoading}
                    className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-600/50"
                  >
                    {submitLoading ? 'Saving...' : 'Save item'}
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
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
