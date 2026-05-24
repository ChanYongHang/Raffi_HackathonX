/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Scarf, UserScarf } from "../types";
import { X, Check, ShoppingBag, Shirt, Sparkles, AlertTriangle } from "lucide-react";

interface GiraffeShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  coinBalance: number;
  scarves: Scarf[];
  userScarves: UserScarf[];
  onPurchaseScarf: (scarfId: string) => Promise<void>;
  onEquipScarf: (scarfId: string, is_equipped: boolean) => Promise<void>;
  shiverUntil?: string;
}

export default function GiraffeShopModal({
  isOpen,
  onClose,
  coinBalance,
  scarves,
  userScarves,
  onPurchaseScarf,
  onEquipScarf,
  shiverUntil,
}: GiraffeShopModalProps) {
  const [activeTab, setActiveTab] = useState<'shop' | 'wardrobe'>('shop');
  const [actionError, setActionError] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Local active timer to count down the shivering duration live
  const [now, setNow] = useState(Date.now());
  React.useEffect(() => {
    if (!shiverUntil) return;
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [shiverUntil]);

  const isShiveringActive = shiverUntil ? new Date(shiverUntil).getTime() > now : false;

  if (!isOpen) return null;

  // Helpers to check owner status
  const isPurchased = (scarfId: string) => {
    return userScarves.some((us) => us.scarf_id === scarfId);
  };

  const getEquippedRecord = (scarfId: string) => {
    return userScarves.find((us) => us.scarf_id === scarfId);
  };

  const handlePurchase = async (scarfId: string, cost: number) => {
    setActionError("");
    if (coinBalance < cost) {
      setActionError("You need more coins. Drop pending impulse items to earn some!");
      return;
    }

    setIsProcessing(true);
    try {
      await onPurchaseScarf(scarfId);
    } catch (err: any) {
      setActionError(err?.message || "Purchase failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleEquip = async (scarfId: string, currentEquipped: boolean) => {
    setActionError("");
    setIsProcessing(true);
    try {
      await onEquipScarf(scarfId, !currentEquipped);
    } catch (err: any) {
      setActionError(err?.message || "Failed to edit equipment slot.");
    } finally {
      setIsProcessing(false);
    }
  };

  // List of scarves owned by user
  const ownedUserScarves = userScarves.map((us) => {
    const scarf = scarves.find((s) => s.id === us.scarf_id);
    return {
      userScarf: us,
      scarf,
    };
  }).filter((item) => item.scarf !== undefined) as { userScarf: UserScarf; scarf: Scarf }[];

  // Render miniature scarf SVG for item lists
  const renderMiniScarfSvg = (scarf: Scarf) => {
    return (
      <svg viewBox="0 0 80 50" className="w-10 h-8 shrink-0" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="8" width="60" height="20" rx="6" fill={scarf.color} />
        <path d="M 50 18 Q 55 45 45 45" stroke={scarf.color} strokeWidth="10" strokeLinecap="round" fill="none" />
        {scarf.pattern === "hearts" && <circle cx="30" cy="18" r="2" fill="#fff" opacity="0.8" />}
        {scarf.pattern === "dots" && <circle cx="50" cy="18" r="1.5" fill="#bae6fd" />}
      </svg>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs" onClick={onClose} />

      {/* Modal Card */}
      <div className="relative w-full max-w-[360px] bg-[#FFFDF2] rounded-[40px] overflow-hidden shadow-[10px_10px_0px_0px_rgba(28,25,23,1)] border-3 border-stone-850 flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header with Coin Counter */}
        <div className="p-5 border-b-3 border-stone-850 bg-[#FFFCE3] select-none">
          <div className="flex justify-between items-center mb-1">
            <h2 className="text-xs font-black text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-5 h-5 text-amber-500 stroke-[2.5]" />
              Gift Shop
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-stone-200/40 text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>

          <div className="flex justify-between items-center bg-white border-2 border-stone-800 rounded-2xl px-3.5 py-2 mt-2">
            <span className="text-[10px] font-black text-stone-500 uppercase tracking-wider">Available Funds</span>
            <span className="text-xs font-black text-[#8C6239] flex items-center gap-1">
              {coinBalance} Coins
            </span>
          </div>

          {/* Tab buttons */}
          <div className="flex gap-2.5 mt-4">
            <button
              onClick={() => setActiveTab('shop')}
              className={`flex-1 py-2.5 rounded-2xl text-[10px] uppercase font-black tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'shop'
                  ? "bg-[#FFFAD0] border-3 border-stone-850 text-stone-850 font-black shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
                  : "bg-white border-2 border-stone-300 text-stone-500 hover:bg-stone-50"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-center" /> Buy Accessories
            </button>
            <button
              onClick={() => setActiveTab('wardrobe')}
              className={`flex-1 py-2.5 rounded-2xl text-[10px] uppercase font-black tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                activeTab === 'wardrobe'
                  ? "bg-[#FFFAD0] border-3 border-stone-850 text-stone-855 font-black shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
                  : "bg-white border-2 border-stone-300 text-stone-500 hover:bg-stone-50"
              }`}
            >
              <Shirt className="w-3.5 h-3.5" /> Closet ({ownedUserScarves.length})
            </button>
          </div>
        </div>

        {/* Scrollable listing */}
        <div className="p-5 flex-1 overflow-y-auto space-y-3.5 max-h-[45vh] bg-[#FFFDF2]">
          {isShiveringActive && (
            <div className="p-3 bg-sky-50 text-sky-900 rounded-2xl text-[10px] font-bold border-2 border-sky-200 flex flex-col gap-1 mx-0.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-sky-800 font-black uppercase tracking-wide">
                Raffi is shivering cold!
              </div>
              <p className="text-stone-605 font-bold leading-relaxed">
                You logged an early purchase. You can't put scarves back on for another:
              </p>
              <div className="text-sky-905 font-black tracking-wider text-xs bg-sky-100/60 px-2.5 py-1 rounded-lg w-max mt-0.5 animate-pulse">
                Cooldown: {(() => {
                  const ms = Math.max(0, new Date(shiverUntil!).getTime() - now);
                  const m = Math.floor(ms / 60000);
                  const s = Math.ceil((ms % 60000) / 1000);
                  return `${m}m ${s}s`;
                })()}
              </div>
            </div>
          )}

          {actionError && (
            <div className="p-3 bg-rose-50 text-rose-800 rounded-2xl text-[10px] font-bold flex items-center gap-1.5 border-2 border-stone-800">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
              {actionError}
            </div>
          )}

          {/* TAB 1: SHOP (Items are available to purchase) */}
          {activeTab === 'shop' && (
            <div className="space-y-3.5">
              {scarves.map((scarf) => {
                const owned = isPurchased(scarf.id);

                return (
                  <div
                    key={scarf.id}
                    className="p-3.5 bg-[#FFFCE3] border-3 border-stone-850 rounded-2xl flex items-center justify-between gap-3 shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
                  >
                    <div className="flex items-center gap-3">
                      {renderMiniScarfSvg(scarf)}
                      <div>
                        <h4 className="text-xs font-black text-stone-805 leading-tight">
                          {scarf.name}
                        </h4>
                        <span className="text-[9px] text-stone-500 font-extrabold block mt-0.5 uppercase tracking-wide">
                          Style: {scarf.pattern}
                        </span>
                      </div>
                    </div>

                    <div>
                      {owned ? (
                        <span className="px-2.5 py-1.5 bg-stone-100 text-stone-500 text-[9px] font-black uppercase tracking-wider rounded-xl border-2 border-stone-300 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-stone-500" /> Owned
                        </span>
                      ) : (
                        <button
                          disabled={isProcessing}
                          onClick={() => handlePurchase(scarf.id, scarf.coin_cost)}
                          className="px-3.5 py-1.5 bg-[#FAD02C] hover:bg-yellow-400 border-2 border-stone-850 text-stone-850 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1"
                        >
                          <span>{scarf.coin_cost}</span>
                          <span className="text-[9px] text-[#8C6239] tracking-wide uppercase font-extrabold">Coins</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: WARDROBE (Items owned - manage slots and equips) */}
          {activeTab === 'wardrobe' && (
            <div className="space-y-3.5">
              {ownedUserScarves.length === 0 ? (
                <div className="py-8 text-center space-y-2 select-none">
                  <Shirt className="w-8 h-8 text-stone-300 mx-auto stroke-[2.5]" />
                  <p className="text-xs font-black text-stone-400 uppercase">
                    Your Closet is Empty
                  </p>
                  <p className="text-[10px] text-stone-500 max-w-[190px] mx-auto leading-relaxed">
                    Choose cheaper alternatives or skip purchases to earn coins, then wrap them around Raffi here!
                  </p>
                </div>
              ) : (
                ownedUserScarves.map(({ userScarf, scarf }) => {
                  return (
                    <div
                      key={userScarf.id}
                      className={`p-3.5 border-3 rounded-2xl flex items-center justify-between gap-3 transition-colors duration-150 ${
                        userScarf.is_equipped 
                          ? "bg-[#FFF9E6] border-stone-850 shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]" 
                          : "bg-[#FFFCE3] border-stone-850 shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {renderMiniScarfSvg(scarf)}
                        <div>
                          <h4 className="text-xs font-black text-stone-850 leading-tight">
                            {scarf.name}
                          </h4>
                          <span className={`text-[9px] font-black block mt-0.5 uppercase tracking-wide ${userScarf.is_equipped ? "text-[#8C6239]" : "text-stone-400"}`}>
                            {userScarf.is_equipped
                              ? `Wearing (${userScarf.slot_position === 1 ? 'Bottom' : 'Top'})`
                              : "Not wearing"}
                          </span>
                        </div>
                      </div>

                      <button
                        disabled={isProcessing || (isShiveringActive && !userScarf.is_equipped)}
                        onClick={() => handleToggleEquip(scarf.id, userScarf.is_equipped)}
                        className={`px-3.5 py-1.5 text-[10px] uppercase font-black rounded-xl border-2 transition-all cursor-pointer duration-150 ${
                          userScarf.is_equipped
                            ? "bg-stone-700 hover:bg-stone-800 text-white border-stone-850 active:scale-95"
                            : isShiveringActive
                              ? "bg-slate-100 border-2 border-slate-250 text-slate-400 cursor-not-allowed opacity-65"
                              : "bg-[#FAD02C] text-stone-850 hover:bg-yellow-400 font-extrabold border-stone-850 shadow-2xs active:scale-95"
                        }`}
                      >
                        {userScarf.is_equipped ? "Remove" : "Wear"}
                      </button>
                    </div>
                  );
                })
              )}

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t-3 border-stone-850 bg-[#FFFCE3] text-center shrink-0">
          <button
            onClick={onClose}
            className="w-full py-3 bg-[#FFFDF2] border-3 border-stone-850 text-stone-800 hover:bg-[#FFFCE3] font-black rounded-2xl text-[10px] uppercase tracking-widest cursor-pointer transition-all active:scale-95 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
