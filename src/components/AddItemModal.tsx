/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Category, Item } from "../types";
import { X, Plus, Sparkles, FolderPlus } from "lucide-react";

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (itemData: {
    name: string;
    price_rm: number;
    cool_off_days: number;
    category_id: string;
  }) => Promise<void>;
  categories: Category[];
  onCreateCategory: (name: string) => Promise<Category | null>;
  editingItem?: Item; // If editing is active
}

export default function AddItemModal({
  isOpen,
  onClose,
  onSave,
  categories,
  onCreateCategory,
  editingItem,
}: AddItemModalProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("21"); // default 21 days
  const [categoryId, setCategoryId] = useState("cat-general");
  const [isAddingNewCat, setIsAddingNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync inputs on open or editingItem change
  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setPrice(editingItem.price_rm.toString());
      setDuration(editingItem.cool_off_days.toString());
      setCategoryId(editingItem.category_id);
    } else {
      setName("");
      setPrice("");
      setDuration("21");
      setCategoryId("cat-general");
    }
    setIsAddingNewCat(false);
    setNewCatName("");
    setError("");
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Item name is required.");
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError("Please enter a valid price greater than RM0.");
      return;
    }

    const durationNum = parseInt(duration, 10);
    if (isNaN(durationNum) || durationNum <= 0) {
      setError("Cool-off duration must be at least 1 day.");
      return;
    }

    if (editingItem && durationNum < editingItem.cool_off_days) {
      setError(`Once a cool-off period is set, you can only extend it! You cannot reduce it lower than the original ${editingItem.cool_off_days} days.`);
      return;
    }

    setIsSubmitting(true);
    try {
      let finalCategoryId = categoryId;
      if (categoryId === "__add_new__") {
        if (!newCatName.trim()) {
          setError("Please enter a name for the new category.");
          setIsSubmitting(false);
          return;
        }
        const created = await onCreateCategory(newCatName);
        if (created) {
          finalCategoryId = created.id;
        } else {
          setError("Failed to create category or it already exists.");
          setIsSubmitting(false);
          return;
        }
      }

      await onSave({
        name: name.trim(),
        price_rm: priceNum,
        cool_off_days: durationNum,
        category_id: finalCategoryId,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setCategoryId(val);
    if (val === "__add_new__") {
      setIsAddingNewCat(true);
    } else {
      setIsAddingNewCat(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-[360px] bg-[#FFFDF2] rounded-[40px] overflow-hidden shadow-[10px_10px_0px_0px_rgba(28,25,23,1)] border-3 border-stone-850 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-250 z-10">
        {/* Header */}
        <div className="p-5 border-b-3 border-stone-850 flex items-center justify-between bg-[#FFFCE3] select-none">
          <h2 className="text-xs font-black text-stone-800 flex items-center gap-2 uppercase tracking-wider">
            <Sparkles className="w-4.5 h-4.5 text-amber-500 fill-amber-500/20 stroke-[2.5]" />
            {editingItem ? "Refine Impulse" : "Pause & Reflect"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-stone-200/40 text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 flex-1 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-xs font-black border-2 border-stone-800">
              {error}
            </div>
          )}

          {/* Name Field */}
          <div className="space-y-1">
            <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider pl-1">
              Item Name <span className="text-rose-500 font-black">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Mechanical Keyboard"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-stone-800 text-xs font-semibold focus:outline-hidden"
            />
          </div>

          {/* Price Field */}
          <div className="space-y-1">
            <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider pl-1">
              Price (RM) <span className="text-rose-500 font-black">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-3 text-stone-400 text-xs font-black">
                RM
              </span>
              <input
                type="number"
                step="0.01"
                placeholder="450.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-stone-800 text-xs font-semibold focus:outline-hidden"
              />
            </div>
          </div>

          {/* Cool off days */}
          <div className="space-y-1">
            <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider pl-1">
              Cool-off Period (Days)
            </label>
            <input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Default 21 days"
              className="w-full px-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-stone-800 text-xs font-semibold focus:outline-hidden"
            />
          </div>

          {/* Category Dropdown */}
          <div className="space-y-1">
            <label className="block text-[10px] font-black text-stone-500 uppercase tracking-wider pl-1">
              Category <span className="text-rose-500 font-black">*</span>
            </label>
            <select
              value={categoryId}
              onChange={handleDropdownChange}
              className="w-full px-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-stone-800 text-xs font-black focus:outline-hidden cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
              <option value="__add_new__" className="font-black text-amber-800">
                + Create New Category...
              </option>
            </select>
          </div>

          {/* Inline New Category Creation */}
          {isAddingNewCat && (
            <div className="p-4 bg-[#FFF9E6] border-2 border-stone-800 rounded-2xl space-y-3 animate-in slide-in-from-top-3 duration-200">
              <label className="block text-[10px] font-black text-[#8C6239] uppercase tracking-wider flex items-center gap-1 leading-none">
                <FolderPlus className="w-4 h-4" /> New Category Name
              </label>
              <input
                type="text"
                placeholder="e.g. Subscriptions, Outfits"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-full px-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-xs text-stone-850 font-bold focus:outline-hidden"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingNewCat(false);
                    setCategoryId("cat-general");
                  }}
                  className="px-4 py-2 text-xs font-black text-stone-600 bg-[#FFFDF2] border-2 border-stone-800 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer mr-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 border-2 border-stone-800 rounded-2xl text-xs font-black text-stone-605 bg-[#FFFDF2] hover:bg-[#FFFCE3] active:scale-95 transition-all cursor-pointer uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3.5 bg-stone-50 hover:bg-stone-900 border-2 border-stone-900 text-stone-900 hover:text-white rounded-2xl text-xs font-black active:scale-95 transition-all cursor-pointer uppercase tracking-wider disabled:opacity-50 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)]"
            >
              {isSubmitting ? "Saving..." : editingItem ? "Apply Changes" : "Log Impulse"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
