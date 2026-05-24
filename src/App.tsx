/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import "./index.css";
import { User, Category, Item, Scarf, UserScarf, RealityCheckResponse } from "./types";
import RaffiGiraffe from "./components/RaffiGiraffe";
import ListPage from "./components/ListPage";
import AddItemModal from "./components/AddItemModal";
import GiraffeShopModal from "./components/GiraffeShopModal";
import RealityCheckScreen from "./components/RealityCheckScreen";
import DecisionScreen from "./components/DecisionScreen";
import StatisticsPage from "./components/StatisticsPage";
import { Plus, Clock, Gift, Award, AlertCircle, ShoppingCart, Sparkles, FolderHeart, ArrowRight } from "lucide-react";
import { safeFetch } from "./utils/api";
import { stripEmojis } from "./utils/text";

export default function App() {
  // Application Page State Router
  const [activePage, setActivePage] = useState<'home' | 'list' | 'reality-check' | 'decision' | 'statistics'>('home');
  
  // Data State
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [scarves, setScarves] = useState<Scarf[]>([]);
  const [userScarves, setUserScarves] = useState<UserScarf[]>([]);

  // Selected item sequence state
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [realityCheckData, setRealityCheckData] = useState<RealityCheckResponse | null>(null);

  // Modals Visibility
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | undefined>(undefined);

  // UI status elements
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  // Fetch initial parameters from full-stack server
  const loadAppState = async () => {
    try {
      // 1. Load profile data
      const userRes = await safeFetch("/api/user");
      if (userRes.ok) {
        const uJson = await userRes.json();
        setUser(uJson.user);
        setScarves(uJson.scarves);
        setUserScarves(uJson.user_scarves);
      }

      // 2. Load lists
      const itemRes = await safeFetch("/api/items");
      if (itemRes.ok) {
        const iJson = await itemRes.json();
        setItems(iJson);
      }

      // 3. Load categories
      const catRes = await safeFetch("/api/categories");
      if (catRes.ok) {
        const cJson = await catRes.json();
        setCategories(cJson);
      }
    } catch (err) {
      console.error("Failed to make app-state retrieval call", err);
    }
  };

  useEffect(() => {
    loadAppState();
    // Refresh status once every 30 seconds to update expired cool-offs
    const timer = setInterval(() => {
      loadAppState();
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Live now timestamp for calculating active timer and shivering state
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Compute items that are ready for review
  const readyItems = items.filter((item) => {
    const isPastDeadline = new Date(item.deadline).getTime() <= now;
    return item.status === "pending" && isPastDeadline;
  });

  // Check if giraffe is cold (Reacting coldly if shivering timeout is active)
  const isShivering = user?.shiver_until ? new Date(user.shiver_until).getTime() > now : false;
  const hasAdmittedRecently = isShivering;

  // Triggering in-app alerts (banner) for ready-for-review items
  const [hasAlertedReady, setHasAlertedReady] = useState(false);
  useEffect(() => {
    if (readyItems.length > 0 && !hasAlertedReady) {
      setFeedbackMsg({
        type: 'info',
        text: `Quick Alert! You have ${readyItems.length} ${readyItems.length === 1 ? 'item' : 'items'} ready to review!`,
      });
      setHasAlertedReady(true);
    } else if (readyItems.length === 0) {
      setHasAlertedReady(false);
    }
  }, [readyItems.length]);

  // Handle category creations
  const handleCreateCategory = async (name: string): Promise<Category | null> => {
    try {
      const res = await safeFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const created = await res.json();
        await loadAppState();
        return created;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  // Handle category edits
  const handleRenameCategory = async (id: string, name: string) => {
    try {
      const res = await safeFetch(`/api/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        await loadAppState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete category
  const handleDeleteCategory = async (id: string) => {
    try {
      const res = await safeFetch(`/api/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await loadAppState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Save/Create item
  const handleSaveItem = async (itemData: {
    name: string;
    price_rm: number;
    cool_off_days: number;
    category_id: string;
  }) => {
    try {
      const url = editingItem ? `/api/items/${editingItem.id}` : "/api/items";
      const method = editingItem ? "PATCH" : "POST";

      const res = await safeFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemData),
      });

      if (res.ok) {
        setFeedbackMsg({
          type: 'success',
          text: editingItem ? "Changes saved successfully!" : `"${itemData.name}" has been placed in cool-off stage.`,
        });
        setEditingItem(undefined);
        await loadAppState();
      } else {
        const err = await res.json();
        throw new Error(err?.error || "Failed to edit index.");
      }
    } catch (e: any) {
      throw e;
    }
  };

  // Admit early purchase (from pending list)
  const handleAdmitEarly = async (itemId: string) => {
    try {
      const res = await safeFetch(`/api/items/${itemId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: 'admit' }),
      });
      if (res.ok) {
        setFeedbackMsg({
          type: 'info',
          text: "Decision recorded honestly.",
        });
        await loadAppState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // No longer interested early drop
  const handleNoLongerInterested = async (itemId: string) => {
    try {
      const res = await safeFetch(`/api/items/${itemId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: 'no_longer_interested' }),
      });
      if (res.ok) {
        setFeedbackMsg({
          type: 'success',
          text: "Raffi nuzzles you warmly! 'Thank you for dropping that! I'm so proud of your conscious choice!'",
        });
        await loadAppState();
      } else {
        const err = await res.json();
        throw new Error(err?.error || "Failed to drop item.");
      }
    } catch (err: any) {
      console.error(err);
      setFeedbackMsg({
        type: 'info',
        text: err?.message || "Failed to remove item.",
      });
    }
  };

  // Purchase/Spend Coins
  const handlePurchaseScarf = async (scarfId: string) => {
    try {
      const res = await safeFetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scarf_id: scarfId }),
      });
      if (res.ok) {
        setFeedbackMsg({
          type: 'success',
          text: "Scarf purchased and default equipped onto Raffi!",
        });
        await loadAppState();
      } else {
        const data = await res.json();
        throw new Error(data.error || "Failed to make transaction.");
      }
    } catch (e: any) {
      throw e;
    }
  };

  // Equip/Unequip
  const handleEquipScarf = async (scarfId: string, is_equipped: boolean) => {
    try {
      const res = await safeFetch("/api/shop/equip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scarf_id: scarfId, is_equipped }),
      });
      if (res.ok) {
        await loadAppState();
      } else {
        const data= await res.json();
        throw new Error(data.error);
      }
    } catch (e: any) {
      throw e;
    }
  };

  // Finish Decision Process
  const handleDecisionMade = async (
    type: 'drop' | 'buy' | 'admit' | 'alternative',
    extraData?: { alternative_price: number }
  ) => {
    if (!selectedItem) return;
    try {
      const res = await safeFetch(`/api/items/${selectedItem.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          alternative_price: extraData?.alternative_price,
        }),
      });

      if (res.ok) {
        await loadAppState();
      } else {
        const err = await res.json();
        throw new Error(err?.error || "Decision processing failed.");
      }
    } catch (e: any) {
      throw e;
    }
  };

  // Map equipped scarves with full scarf properties
  const equippedScarvesList = userScarves
    .filter((us) => us.is_equipped)
    .map((us) => {
      const scarf = scarves.find((s) => s.id === us.scarf_id);
      return {
        userScarf: us,
        scarf,
      };
    })
    .filter((stack) => stack.scarf !== undefined) as { userScarf: UserScarf; scarf: Scarf }[];

  // Render Page Content conditionally
  const renderAppView = () => {
    switch (activePage) {
      case 'list':
        return (
          <ListPage
            items={items}
            categories={categories}
            onBackToHome={() => setActivePage('home')}
            onCreateCategory={handleCreateCategory}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
            onAdmitEarly={handleAdmitEarly}
            onNoLongerInterested={handleNoLongerInterested}
            onEditItemClick={(item) => {
              setEditingItem(item);
              setIsAddItemOpen(true);
            }}
          />
        );

      case 'statistics':
        return (
          <StatisticsPage
            items={items}
            onBackToHome={() => setActivePage('home')}
          />
        );

      case 'reality-check':
        if (!selectedItem) {
          setActivePage('home');
          return null;
        }
        return (
          <RealityCheckScreen
            item={selectedItem}
            onBack={() => {
              setSelectedItem(null);
              setActivePage('home');
            }}
            onProceed={(data) => {
              setRealityCheckData(data);
              setActivePage('decision');
            }}
          />
        );

      case 'decision':
        if (!selectedItem || !realityCheckData) {
          setActivePage('home');
          return null;
        }
        return (
          <DecisionScreen
            item={selectedItem}
            realityCheckData={realityCheckData}
            onBackToRealityCheck={() => {
              // Reset status and return to check
              setActivePage('reality-check');
            }}
            onBackToHome={async () => {
              await loadAppState();
              setSelectedItem(null);
              setRealityCheckData(null);
              setActivePage('home');
            }}
            onDecisionMade={async (type, extraData) => {
              await handleDecisionMade(type, extraData);
              // Decision screen component takes care of success states, but let's allow returning to home later
            }}
          />
        );

      case 'home':
      default:
        return (
          <div id="home-dashboard" className="flex flex-col h-full bg-[#FFFDF2] relative pb-8 overflow-y-auto">
            {/* Elegant Header with coin counter on top-left & brand on top-right */}
            <div className="px-6 py-4.5 flex justify-between items-center bg-[#FFFCE3] border-b-3 border-stone-850 shrink-0 select-none">
              {/* Coin Counter badge on left with gold theme */}
              <div className="bg-[#FFFDCE] border-3 border-stone-850 px-4 py-1.5 rounded-[20px] flex items-center gap-2 shadow-[2px_2px_0px_0px_rgba(28,25,23,1)] shrink-0">
                <div className="w-5 h-5 bg-[#FAD02C] border-2 border-stone-850 rounded-full flex items-center justify-center text-stone-850 font-black text-[11px]">C</div>
                <span className="font-extrabold text-stone-850 tracking-tight text-xs">
                  {user ? user.coin_balance.toLocaleString() : 0} Coins
                </span>
              </div>

              {/* Logo / Title on right */}
              <div className="flex items-center gap-2 select-none">
                <span className="font-black text-stone-850 tracking-wider text-sm font-sans uppercase">
                  RAFFI
                </span>
              </div>
            </div>

            {/* In-app Notification alerts at body level */}
            {feedbackMsg && (
              <div className="mx-6 my-3.5 p-3.5 bg-[#FFFCE3] rounded-[24px] border-3 border-stone-850 text-xs font-black text-stone-800 flex justify-between items-center shadow-[3px_3px_0px_0px_rgba(28,25,23,1)] animate-in slide-in-from-top-3 duration-200 block">
                <div className="flex items-center gap-2">
                  <span className="font-bold">Info:</span>
                  <span>{feedbackMsg.text}</span>
                </div>
                <button
                  onClick={() => setFeedbackMsg(null)}
                  className="text-[10px] text-stone-500 hover:text-stone-800 font-bold underline cursor-pointer shrink-0"
                >
                  Close
                </button>
              </div>
            )}

            {/* Raffi Portrait Display Frame with warm sky nature backdrop */}
            <div className="mx-6 my-4 select-none bg-[#EAF5F8] border-3 border-stone-850 rounded-[32px] shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] p-4 relative overflow-hidden min-h-[260px] flex flex-col items-center justify-center">
              <RaffiGiraffe
                isCold={hasAdmittedRecently}
                equippedScarves={equippedScarvesList}
              />
            </div>

            {/* Ready for review items displays as clean sticky-note style cards */}
            <div className="px-6 mt-1 shrink-0">
              <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest pl-1 mb-2.5">
                Review Required ({readyItems.length})
              </h3>

              {readyItems.length === 0 ? (
                <div className="p-5 bg-stone-50/50 border-3 border-dashed border-stone-300 rounded-[24px] text-center">
                  <p className="text-[10px] font-extrabold text-stone-500 uppercase">
                    Brain cooling in progress...
                  </p>
                  <p className="text-[9px] text-stone-400 mt-1 leading-relaxed max-w-[210px] mx-auto font-medium">
                    All items are cooling off. Check back later to claim coins!
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[170px] overflow-y-auto pr-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {readyItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#FFFCE3] border-3 border-stone-850 p-4 rounded-3xl flex items-center justify-between shadow-[4px_4px_0px_0px_rgba(28,25,23,1)]"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                        {/* Icon Box */}
                        <div className="w-10 h-10 bg-[#FAD02C] border-2 border-stone-850 rounded-2xl flex items-center justify-center text-stone-850 shrink-0 shadow-2xs">
                          <Clock className="w-5 h-5 text-stone-850" />
                        </div>

                        {/* Text Content Wrapper */}
                        <div className="flex flex-col justify-center min-w-0">
                          <h4 className="text-xs font-extrabold text-stone-850 line-clamp-2 break-words leading-tight">
                            {item.name}
                          </h4>
                          <p className="text-[10px] font-bold text-stone-500 mt-0.5 leading-none">
                            RM {item.price_rm.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedItem(item);
                          setActivePage('reality-check');
                        }}
                        className="w-10 h-10 rounded-full bg-white border-2 border-stone-850 flex items-center justify-center shadow-2xs shrink-0 hover:bg-stone-50 active:scale-95 transition-all cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4 text-stone-800 stroke-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions Section */}
            <div className="px-6 pb-12 pt-6 space-y-5 shrink-0">
              {/* Woody styled button sign */}
              <button
                onClick={() => setIsAddItemOpen(true)}
                className="w-full bg-[#8C6239] hover:bg-[#734A26] text-[#FFFDF6] border-3 border-stone-855 py-4.5 rounded-[28px] font-black text-xs tracking-wider shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] flex items-center justify-center gap-2 hover:scale-101 active:scale-98 cursor-pointer transition-all uppercase"
              >
                <Plus className="w-4 h-4 stroke-3 text-[#FFFDF6]" /> Log New Impulse
              </button>
              
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => setActivePage('list')}
                  className="bg-[#FFFDF6] border-3 border-stone-855 py-3.5 rounded-[22px] font-black text-stone-700 flex flex-col items-center gap-1 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)] hover:bg-stone-50 transition-all cursor-pointer active:scale-95"
                >
                  <Clock className="w-4.5 h-4.5 text-[#8C6239]" />
                  <span className="text-[10px] tracking-wide mt-0.5">Vault</span>
                </button>

                <button
                  onClick={() => setIsShopOpen(true)}
                  className="bg-[#FFFDF6] border-3 border-stone-855 py-3.5 rounded-[22px] font-black text-stone-700 flex flex-col items-center gap-1 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)] hover:bg-stone-50 transition-all cursor-pointer active:scale-95"
                >
                  <Gift className="w-4.5 h-4.5 text-[#FAD02C]" />
                  <span className="text-[10px] tracking-wide mt-0.5">Shop</span>
                </button>

                <button
                  onClick={() => setActivePage('statistics')}
                  className="bg-[#FFFDF6] border-3 border-stone-855 py-3.5 rounded-[22px] font-black text-stone-700 flex flex-col items-center gap-1 shadow-[3px_3px_0px_0px_rgba(28,25,23,1)] hover:bg-stone-50 transition-all cursor-pointer active:scale-95"
                >
                  <Award className="w-4.5 h-4.5 text-indigo-500" />
                  <span className="text-[10px] tracking-wide mt-0.5">Stats</span>
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#FFFDF6] flex items-center justify-center font-sans text-slate-800 py-0 md:py-8 relative overflow-x-hidden">

      {/* Container simulating a mobile device for precision layouts */}
      <div id="raffi-mobile-viewport-container" className="w-full h-full min-h-[100vh] md:min-h-0 md:w-[390px] md:h-[720px] bg-[#FFFDF2] rounded-none md:rounded-[48px] md:shadow-[12px_12px_0px_0px_rgba(28,25,23,1)] md:border-[12px] md:border-stone-850 relative flex flex-col overflow-hidden z-10">
        
        {/* Status Bar Simulation */}
        <div className="w-full h-8 flex justify-between px-8 items-center text-[10px] font-black text-stone-500 select-none shrink-0 bg-[#FFFCE3] border-b-3 border-stone-850">
          <span>9:41</span>
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 bg-stone-400 rounded-full"></div>
            <div className="w-2.5 h-2.5 bg-stone-400 rounded-full"></div>
          </div>
        </div>

        {/* Main responsive routing content */}
        <div className="flex-1 overflow-hidden relative flex flex-col bg-[#FFFDF2]">
          {renderAppView()}
        </div>

        {/* 1. Modal: Impulse Input */}
        <AddItemModal
          isOpen={isAddItemOpen}
          onClose={() => {
            setEditingItem(undefined);
            setIsAddItemOpen(false);
          }}
          onSave={handleSaveItem}
          categories={categories}
          onCreateCategory={handleCreateCategory}
          editingItem={editingItem}
        />

        {/* 2. Modal: Shop & Clothes */}
        <GiraffeShopModal
          isOpen={isShopOpen}
          onClose={() => setIsShopOpen(false)}
          coinBalance={user ? user.coin_balance : 0}
          scarves={scarves}
          userScarves={userScarves}
          onPurchaseScarf={handlePurchaseScarf}
          onEquipScarf={handleEquipScarf}
          shiverUntil={user?.shiver_until}
        />
      </div>
    </div>
  );
}
