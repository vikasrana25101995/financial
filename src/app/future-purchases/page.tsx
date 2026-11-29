'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ShoppingBag, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  Calendar, 
  Sparkles, 
  ArrowUpRight, 
  Tag,
  Check
} from 'lucide-react';
import { 
  getFuturePurchases, 
  addFuturePurchase, 
  updateFuturePurchase, 
  deleteFuturePurchase, 
  getProfile 
} from '@/lib/db-actions';
import { toast } from 'sonner';

export default function FuturePurchasesPage() {
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState('INR');
  const [purchases, setPurchases] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New purchase form
  const [formData, setFormData] = useState({
    name: '',
    expected_amount: '',
    target_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'Electronics',
    priority: 'Medium',
    notes: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [profile, items] = await Promise.all([getProfile(), getFuturePurchases()]);
      setCurrency(profile?.currency || 'INR');
      setPurchases(items);
    } catch (err) {
      console.error('Failed to load future purchases', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || Number(formData.expected_amount) <= 0) {
      toast.error('Please enter a valid item name and price.');
      return;
    }

    try {
      setSubmitting(true);
      const newItem = await addFuturePurchase({
        name: formData.name.trim(),
        expected_amount: Number(formData.expected_amount),
        target_date: formData.target_date,
        category: formData.category,
        priority: formData.priority,
        notes: formData.notes
      });
      setPurchases([...purchases, newItem]);
      toast.success('Purchase added to your wishlist!');
      setIsModalOpen(false);
      setFormData({
        name: '',
        expected_amount: '',
        target_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        category: 'Electronics',
        priority: 'Medium',
        notes: ''
      });
    } catch (err: any) {
      toast.error(err.message || 'Failed to add purchase');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePurchased = async (id: string, current: boolean) => {
    try {
      const updated = await updateFuturePurchase(id, { is_purchased: !current });
      if (updated) {
        setPurchases(purchases.map(p => (p.id === id ? { ...p, is_purchased: !current } : p)));
        toast.success(current ? 'Marked as unpurchased' : 'Marked as purchased! 🎉');
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const ok = await deleteFuturePurchase(id);
      if (ok) {
        setPurchases(purchases.filter(p => p.id !== id));
        toast.success('Item deleted');
      }
    } catch {
      toast.error('Failed to delete item');
    }
  };

  const totalPlanned = purchases.filter(p => !p.is_purchased).reduce((acc, p) => acc + p.expected_amount, 0);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-1">
            <ShoppingBag className="h-4 w-4" />
            <span>Planned Purchases</span>
          </div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Future Purchases Wishlist</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track future goals and test affordability before purchasing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow-md transition-all self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" /> Add Planned Item
        </button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Total Wishlist Value</span>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {currency} {totalPlanned.toLocaleString()}
          </span>
          <span className="text-xs text-muted-foreground mt-0.5 block">{purchases.filter(p => !p.is_purchased).length} active items</span>
        </div>

        <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Completed Purchases</span>
          <span className="text-2xl font-black text-emerald-500 mt-1 block">
            {purchases.filter(p => p.is_purchased).length}
          </span>
          <span className="text-xs text-muted-foreground mt-0.5 block">Safely bought</span>
        </div>

        <div className="p-5 bg-gradient-to-br from-primary/10 to-violet-500/10 border border-primary/20 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-primary uppercase tracking-wider block">Affordability Simulator</span>
            <span className="text-sm font-semibold text-foreground mt-1 block">Test safe purchasing today</span>
          </div>
          <Link
            href="/affordability"
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1 mt-2"
          >
            Launch Affordability Checker <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Purchases Grid / List */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Items ({purchases.length})</h2>

        {purchases.length === 0 ? (
          <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3">
            <ShoppingBag className="h-12 w-12 text-muted-foreground/40 mx-auto" />
            <h3 className="font-bold text-foreground">No planned purchases yet</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Add products, travel trips, or electronics you plan to buy in the coming months.
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-primary text-primary-foreground rounded-lg shadow"
            >
              <Plus className="h-3.5 w-3.5" /> Add First Item
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {purchases.map((item) => (
              <div 
                key={item.id}
                className={`bg-card border rounded-2xl p-5 flex flex-col justify-between shadow-sm transition-all ${
                  item.is_purchased ? 'opacity-60 border-border bg-muted/20' : 'border-border hover:border-primary/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-full">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-muted-foreground hover:text-destructive p-1 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className={`text-lg font-bold mt-2.5 ${item.is_purchased ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                    {item.name}
                  </h3>

                  <div className="text-2xl font-black text-foreground mt-1">
                    {currency} {item.expected_amount.toLocaleString()}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-3">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Target Date: {item.target_date}</span>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-muted-foreground mt-2 italic line-clamp-2">
                      "{item.notes}"
                    </p>
                  )}
                </div>

                {/* Card Actions */}
                <div className="pt-4 mt-4 border-t border-border flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePurchased(item.id, item.is_purchased)}
                    className={`flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                      item.is_purchased 
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' 
                        : 'border-border hover:bg-muted text-muted-foreground'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {item.is_purchased ? 'Purchased' : 'Mark Bought'}
                  </button>

                  <Link
                    href={`/affordability`}
                    className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Check Affordability <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h2 className="text-lg font-bold">Add Planned Future Purchase</h2>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Item / Goal Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. MacBook Pro M3, Holiday Trip"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">Expected Price ({currency})</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.expected_amount}
                    onChange={(e) => setFormData({ ...formData, expected_amount: e.target.value })}
                    placeholder="1200"
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-semibold focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">Target Date</label>
                  <input
                    type="date"
                    required
                    value={formData.target_date}
                    onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                >
                  <option value="Electronics">Electronics</option>
                  <option value="Travel & Vacation">Travel & Vacation</option>
                  <option value="Home & Appliances">Home & Appliances</option>
                  <option value="Vehicles & Transport">Vehicles & Transport</option>
                  <option value="Personal / Lifestyle">Personal / Lifestyle</option>
                  <option value="General">General</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">Notes / Why do you want this?</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. For work upgrade or anniversary"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow"
                >
                  {submitting ? 'Saving...' : 'Add to Wishlist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
