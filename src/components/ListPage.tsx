/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Category, Item } from "../types";
import { ArrowLeft, Clock, Edit3, Trash2, ShieldAlert, Heart, Calendar, Plus, Save, Settings, AlertTriangle, Smile } from "lucide-react";

interface ListPageProps {
  items: Item[];
  categories: Category[];
  onCreateCategory: (name: string) => Promise<Category | null>;
  onRenameCategory: (id: string, name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
  onEditItemClick: (item: Item) => void;
  onAdmitEarly: (itemId: string) => Promise<void>;
  onNoLongerInterested: (itemId: string) => Promise<void>;
  onBackToHome: () => void;
}

export default function ListPage({
  items,
  categories,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onEditItemClick,
  onAdmitEarly,
  onNoLongerInterested,
  onBackToHome,
}: ListPageProps) {
  const [activeCatId, setActiveCatId] = useState("cat-general");
  const [isManagingCats, setIsManagingCats] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [catError, setCatError] = useState("");
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    confirmColor: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // Only show pending items on list page (as ready items are shown under Review on Home page)
  const pendingItems = items.filter((item) => {
    const isPastDeadline = new Date(item.deadline).getTime() <= Date.now();
    return item.status === "pending" && !isPastDeadline;
  });

  // Filter based on active category
  const filteredItems = pendingItems.filter((i) => i.category_id === activeCatId);

  // Helper: sort items by days remaining (soonest deadline first)
  const sortedItems = [...filteredItems].sort((a, b) => {
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });

  // Calculate remaining time string
  const getRemainingTimeString = (deadlineStr: string) => {
    const remMs = new Date(deadlineStr).getTime() - Date.now();
    if (remMs <= 0) return "Ready for review!";
    const totalSecs = Math.floor(remMs / 1000);
    const totalMins = Math.floor(totalSecs / 60);
    const totalHours = Math.floor(totalMins / 60);
    const totalDays = Math.floor(totalHours / 24);

    if (totalDays > 0) {
      return `${totalDays} ${totalDays === 1 ? "day" : "days"} remaining`;
    }
    if (totalHours > 0) {
      return `${totalHours} hrs remaining`;
    }
    return `${totalMins} mins remaining`;
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError("");
    if (!newCatName.trim()) return;

    try {
      const created = await onCreateCategory(newCatName);
      if (created) {
        setNewCatName("");
        setActiveCatId(created.id);
      } else {
        setCatError("Category already exists.");
      }
    } catch (err) {
      setCatError("Failed to create category");
    }
  };

  const handleStartRename = (cat: Category) => {
    setEditingCatId(cat.id);
    setEditingCatName(cat.name);
  };

  const handleSaveRename = async (id: string) => {
    if (!editingCatName.trim()) return;
    try {
      await onRenameCategory(id, editingCatName.trim());
      setEditingCatId(null);
    } catch (err) {
      setCatError("Rename failed.");
    }
  };

  const handleDeleteCat = (id: string) => {
    setConfirmDialog({
      title: "Delete Category?",
      message: "Are you sure you want to delete this category? Any items inside will be shifted to General.",
      confirmText: "Delete",
      cancelText: "Cancel",
      confirmColor: "bg-rose-600 hover:bg-rose-700 focus:ring-rose-500",
      onConfirm: async () => {
        try {
          await onDeleteCategory(id);
          setActiveCatId("cat-general");
        } catch (err) {
          setCatError("Failed to delete.");
        }
      }
    });
  };

  return (
    <div id="list-page-screen" className="flex flex-col h-full bg-[#FFFDF2] relative animate-in fade-in duration-200 select-none pb-4">
      {/* Header */}
      <div className="px-6 py-4.5 border-b-3 border-stone-855 flex items-center justify-between bg-[#FFFCE3] text-stone-855 shrink-0">
        <button
          onClick={onBackToHome}
          className="p-1.5 hover:bg-stone-100 rounded-full text-stone-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[3]" />
        </button>
        <span className="text-sm font-black text-stone-855 tracking-wider uppercase">
          Waiting Vault
        </span>
        <div className="w-8 h-8" /> {/* Spacer */}
      </div>

      {/* Main Body Grid */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Vertical Categories Sidebar */}
        <div className="w-24 border-r-3 border-stone-855 bg-[#FFFCE3]/80 flex flex-col justify-between overflow-y-auto shrink-0 select-none">
          <div className="space-y-2 py-4 px-2 flex-1">
            <span className="block px-1 mb-2.5 text-[9px] font-black text-stone-500 uppercase tracking-widest text-center">
              Folders
            </span>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCatId(cat.id)}
                className={`w-full py-3 px-2 rounded-2xl text-center flex flex-col items-center justify-center transition-all cursor-[pointer] ${
                  activeCatId === cat.id
                    ? "bg-[#FFFAD0] border-3 border-stone-850 text-stone-850 font-black shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
                    : "text-stone-605 font-bold text-xs hover:bg-[#FFFDF6]"
                }`}
              >
                <span className="text-[10px] break-all leading-tight max-w-[70px] px-1 font-extrabold uppercase tracking-wide">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>

          {/* Quick config folder button */}
          <div className="p-2 border-t-3 border-stone-855 bg-[#FFFCE3]">
            <button
              onClick={() => setIsManagingCats(!isManagingCats)}
              className="w-full py-2 bg-[#FFFDF6] border-2 border-stone-800 text-stone-700 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer shadow-2xs"
            >
              <Settings className="w-3 h-3 text-stone-600" />
              Manage
            </button>
          </div>
        </div>

        {/* Right Content Side */}
        <div className="flex-1 flex flex-col bg-[#FFFDF2] overflow-y-auto p-4">
          {/* Top Banner Alert (Wait period info with warning style) */}
          <div className="p-3.5 bg-[#FFFCE3] rounded-24px border-3 border-stone-855 flex items-center gap-3 mb-4 shrink-0 shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-[10px] leading-relaxed text-stone-700 font-bold">
              Items here are locked in their <strong className="text-stone-900 font-extrabold underline">cool-off phase</strong>. Keep holding on!
            </div>
          </div>

          {/* Error messages */}
          {catError && (
            <div className="p-2.5 bg-rose-50 border-2 border-stone-800 text-rose-800 text-[10px] font-bold rounded-xl mb-3 flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" /> {catError}
            </div>
          )}

          {/* Folders Management Pop-over style details if activated */}
          {isManagingCats && (
            <div className="mb-4 p-4.5 bg-[#FFF9E6] rounded-3xl border-3 border-stone-850 space-y-3 animate-in fade-in duration-200 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)]">
              <div className="flex justify-between items-center pb-2 border-b-2 border-stone-800">
                <span className="text-[10px] font-black text-stone-800 uppercase tracking-wider">
                  Edit Folders
                </span>
                <button
                  onClick={() => setIsManagingCats(false)}
                  className="text-[10px] text-stone-500 font-black uppercase tracking-wider underline"
                >
                  Hide
                </button>
              </div>

              {/* Add category inline */}
              <form onSubmit={handleCreateCategory} className="space-y-2">
                <input
                  type="text"
                  placeholder="New folder..."
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-4 py-3 bg-white border-2 border-stone-800 rounded-2xl text-stone-800 text-xs font-semibold focus:outline-hidden"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#FAD02C] text-stone-850 hover:bg-yellow-400 border-2 border-stone-800 rounded-xl text-xs font-black uppercase tracking-wide transition-all cursor-pointer shadow-2xs"
                  >
                    Create
                  </button>
                </div>
              </form>

              {/* List of manageable folders */}
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {categories.map((cat) => {
                  const isGen = cat.id === "cat-general";
                  const isEditing = editingCatId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="p-1.5 bg-white border-2 border-stone-800 rounded-xl flex items-center justify-between gap-1"
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="flex-1 px-2 py-0.5 border border-amber-300 rounded text-xs"
                        />
                      ) : (
                        <span className="text-xs font-bold text-stone-700 px-1 truncate">
                          {cat.name} {isGen && <span className="text-[10px] text-stone-400 font-normal">(Default)</span>}
                        </span>
                      )}

                      <div className="flex gap-1">
                        {!isGen && (
                          <>
                            {isEditing ? (
                              <button
                                onClick={() => handleSaveRename(cat.id)}
                                className="p-1 text-green-600 hover:bg-stone-50 rounded"
                              >
                                <Save className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleStartRename(cat)}
                                className="p-1 text-stone-500 hover:bg-stone-50 rounded"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteCat(cat.id)}
                              className="p-1 text-rose-500 hover:bg-stone-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pending items listing */}
          <div className="flex-1 space-y-4">
            {sortedItems.length === 0 ? (
              <div className="py-12 px-6 bg-[#FFFDF6] border-3 border-dashed border-stone-300 rounded-[24px] text-center space-y-2">
                <Calendar className="w-8 h-8 text-stone-400 mx-auto" strokeWidth={2.5} />
                <p className="text-xs font-black text-stone-605 uppercase">
                  No Pending Items
                </p>
              </div>
            ) : (
              sortedItems.map((item) => {
                const daysLeft = Math.ceil(
                  (new Date(item.deadline).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
                );

                return (
                  <div
                    key={item.id}
                    className="p-5 bg-[#FFFCE3] rounded-3xl border-3 border-stone-855 shadow-[4px_4px_0px_0px_rgba(28,25,23,0.95)] flex flex-col space-y-3.5 relative overflow-hidden active:translate-y-[1px] transition-all duration-150"
                  >
                    {/* Top strip */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h3 className="text-xs font-black text-stone-850 break-normal leading-tight">
                          {item.name}
                        </h3>
                        <div className="text-sm font-black text-stone-850 mt-1.5">
                          RM {item.price_rm.toFixed(2)}
                        </div>
                      </div>

                      {/* Cool off countdown sticker */}
                      <span className="px-2.5 py-1 bg-[#FFFAAF] border-2 border-stone-800 text-stone-850 text-[9px] font-black rounded-full flex items-center gap-1 shrink-0 uppercase tracking-wide shadow-2xs">
                        <Clock className="w-3 h-3 text-stone-800 stroke-[3]" />
                        {getRemainingTimeString(item.deadline)}
                      </span>
                    </div>

                    {/* Progress Bar visual indicator of waiting days remaining */}
                    <div className="w-full bg-stone-200/60 border-2 border-stone-800 rounded-full h-3.5 overflow-hidden p-0.5">
                      <div
                        className="bg-[#FAD02C] h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              5,
                              (item.cool_off_days - daysLeft) / item.cool_off_days * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    {/* Action buttons inside item card */}
                    <div className="pt-2 flex flex-col gap-2">
                      <div className="flex gap-2">
                        {/* Modify/Edit button */}
                        <button
                          onClick={() => onEditItemClick(item)}
                          className="flex-1 px-3 py-2 bg-white border-2 border-stone-800 text-stone-700 rounded-xl text-xs font-black flex items-center justify-center gap-1 hover:bg-stone-50 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-stone-500 stroke-[2.5]" />
                          Modify
                        </button>

                        {/* No Longer Interested Button */}
                        <button
                          onClick={() => {
                            setConfirmDialog({
                              title: "No Longer Interested?",
                              message: `Are you sure you are no longer interested in "${item.name}"? If confirmed, you will drop this item. This awards you the full purchase price of ${Math.round(item.price_rm)} coins and Raffi nuzzles warmly!`,
                              confirmText: "Drop Item",
                              cancelText: "Keep Waiting",
                              confirmColor: "bg-emerald-600 hover:bg-emerald-700",
                              onConfirm: async () => {
                                await onNoLongerInterested(item.id);
                              }
                            });
                          }}
                          className="flex-1 px-3 py-2 border-2 border-emerald-700 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                        >
                          <Smile className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" />
                          No Interest
                        </button>
                      </div>

                      {/* Admit Buy Early Button */}
                      <button
                        onClick={() => {
                          setConfirmDialog({
                            title: "Admitted Buying Early?",
                            message: `Admit purchase already? If you did buy "${item.name}" before the deadline, log it honestly. This awards ZERO coins, and Raffi gets chilly and starts shivering cold.`,
                            confirmText: "Admit Buy",
                            cancelText: "Back",
                            confirmColor: "bg-[#1F2937] hover:bg-slate-800",
                            onConfirm: async () => {
                              await onAdmitEarly(item.id);
                            }
                          });
                        }}
                        className="w-full px-3 py-2 bg-stone-800 text-white rounded-xl text-xs font-black border-2 border-stone-850 flex items-center justify-center gap-1 hover:bg-stone-900 active:scale-95 transition-all cursor-pointer shadow-2xs"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-slate-100" />
                        Bought Early
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Custom Confirmation Modal */}
      {confirmDialog && (
        <div id="custom-confirm-modal" className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-[100] animate-in fade-in duration-200">
          <div className="bg-white rounded-[32px] border-3 border-stone-850 max-w-sm w-full p-6 shadow-[6px_6px_0px_0px_rgba(28,25,23,1)] flex flex-col items-center text-center gap-4 animate-in zoom-in-95 duration-200 select-none">
            <div className="w-12 h-12 bg-[#FFFCE3] rounded-full flex items-center justify-center text-stone-750 mb-1 border-2 border-stone-800">
              <AlertTriangle className="w-5 h-5 text-stone-800" />
            </div>
            <h3 className="text-sm font-black text-stone-850 tracking-wide uppercase leading-tight">
              {confirmDialog.title}
            </h3>
            <p className="text-xs font-semibold text-stone-605 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="grid grid-cols-2 gap-3 w-full mt-2">
              <button
                id="btn-confirm-cancel"
                onClick={() => setConfirmDialog(null)}
                className="w-full bg-[#FFFDF6] border-2 border-stone-800 text-stone-600 py-3 rounded-2xl font-black text-xs hover:bg-[#FFFCE3] transition-all cursor-pointer active:scale-97"
              >
                {confirmDialog.cancelText}
              </button>
              <button
                id="btn-confirm-ok"
                onClick={async () => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await action();
                }}
                className={`w-full text-white py-3 rounded-2xl font-black border-2 border-stone-850 text-xs transition-colors cursor-pointer active:scale-97 shadow-2xs ${confirmDialog.confirmColor}`}
              >
                {confirmDialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
