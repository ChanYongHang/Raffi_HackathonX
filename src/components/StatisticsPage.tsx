/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Item, ItemStatus } from "../types";
import { ArrowLeft, Calendar, PiggyBank, ChevronDown, ChevronUp, AlertCircle, Check, Ban, Smile, RefreshCw, Sparkles } from "lucide-react";

interface StatisticsPageProps {
  items: Item[];
  onBackToHome: () => void;
}

interface MonthlyGroup {
  monthKey: string; // e.g. "May 2026"
  timestamp: number; // For sorting
  dropped: Item[];
  bought: Item[];
  admitted: Item[];
  savings: number;
}

export default function StatisticsPage({ items, onBackToHome }: StatisticsPageProps) {
  // Convert ISO Date to "Month Year"
  const getMonthKey = (isoString: string) => {
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return "Unknown Date";
      return date.toLocaleString("en-US", { month: "long", year: "numeric" });
    } catch {
      return "Unknown Date";
    }
  };

  // Group items
  const groupsMap: Record<string, MonthlyGroup> = {};

  items.forEach((item) => {
    if (item.status === "pending") return; // Only show resolved decisions in stats

    const monthKey = getMonthKey(item.created_at);
    if (!groupsMap[monthKey]) {
      groupsMap[monthKey] = {
        monthKey,
        timestamp: new Date(item.created_at).getTime() || 0,
        dropped: [],
        bought: [],
        admitted: [],
        savings: 0,
      };
    }

    const group = groupsMap[monthKey];

    // Calculate savings
    if (item.status === "dropped" || item.status === "no_longer_interested") {
      group.dropped.push(item);
      group.savings += item.price_rm;
    } else if (item.status === "purchased") {
      group.bought.push(item);
    } else if (item.status === "alternative") {
      group.bought.push(item);
      const altPrice = item.alternative_price_rm || 0;
      if (altPrice < item.price_rm) {
        group.savings += item.price_rm - altPrice;
      }
    } else if (item.status === "admitted") {
      group.admitted.push(item);
    }
  });

  // Convert to array and sort chronologically (most recent first)
  const sortedGroups = Object.values(groupsMap).sort((a, b) => b.timestamp - a.timestamp);

  // Expanded states: key of monthKey to boolean. Most recent is true by default
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (sortedGroups.length > 0) {
      initial[sortedGroups[0].monthKey] = true;
    }
    return initial;
  });

  const toggleMonth = (key: string) => {
    setExpandedMonths((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Overall statistics summaries
  const totalSavingsOverall = sortedGroups.reduce((acc, g) => acc + g.savings, 0);
  const totalDroppedCount = sortedGroups.reduce((acc, g) => acc + g.dropped.length, 0);
  const totalBoughtCount = sortedGroups.reduce((acc, g) => acc + g.bought.length, 0);
  const totalAdmittedCount = sortedGroups.reduce((acc, g) => acc + g.admitted.length, 0);

  return (
    <div id="statistics-screen" className="flex flex-col h-full bg-[#FFFDF2] overflow-y-auto animate-in fade-in duration-200 select-none pb-6">
      {/* Header */}
      <div className="px-6 py-4.5 border-b-3 border-stone-850 flex items-center justify-between bg-[#FFFCE3] text-stone-855 sticky top-0 z-10">
        <button
          onClick={onBackToHome}
          className="p-1.5 hover:bg-stone-105 rounded-full text-stone-605 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[3]" />
        </button>
        <span className="text-sm font-black text-stone-850 tracking-wider uppercase">
          Intervention Stats
        </span>
        <div className="w-8 h-8" />
      </div>

      <div className="p-5 space-y-5">
        {/* Savings Grand Badge */}
        <div className="p-5.5 bg-[#8C6239] border-3 border-stone-850 text-[#FFFDF6] rounded-[28px] shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] flex items-center justify-between select-none">
          <div className="space-y-1">
            <span className="text-[10px] text-[#EADCB9] uppercase font-black tracking-widest block">Total Realized Savings</span>
            <div className="text-2xl font-black text-[#FFFDF6] leading-none">
              RM {totalSavingsOverall.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="w-12 h-12 bg-[#734A26] border-2 border-[#EADCB9] rounded-2xl flex items-center justify-center text-amber-300">
            <PiggyBank className="w-6 h-6 text-[#EADCB9] stroke-[2.5]" />
          </div>
        </div>

        {/* Quick overall summaries */}
        <div className="grid grid-cols-3 gap-2 px-1">
          <div className="p-3 bg-emerald-50 border-2 border-[#1B4332] rounded-2xl text-center shadow-[2px_2px_0px_0px_rgba(27,67,50,1)]">
            <span className="text-[9px] font-black text-[#1B4332] uppercase block mb-0.5">Dropped</span>
            <span className="text-md font-black text-[#1B4332]">{totalDroppedCount}</span>
          </div>
          <div className="p-3 bg-amber-50 border-2 border-stone-850 rounded-2xl text-center shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]">
            <span className="text-[9px] font-black text-stone-800 uppercase block mb-0.5">Bought</span>
            <span className="text-md font-black text-stone-850">{totalBoughtCount}</span>
          </div>
          <div className="p-3 bg-rose-50 border-2 border-rose-950 rounded-2xl text-center shadow-[2px_2px_0px_0px_rgba(69,10,10,1)]">
            <span className="text-[9px] font-black text-rose-950 uppercase block mb-0.5">Admitted</span>
            <span className="text-md font-black text-rose-950">{totalAdmittedCount}</span>
          </div>
        </div>

        {/* Monthly collapsible list */}
        <div className="space-y-4">
          <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest pl-1">
            Monthly Achievements
          </h3>

          {sortedGroups.length === 0 ? (
            <div className="py-12 bg-white border-3 border-dashed border-stone-300 rounded-[28px] text-center space-y-2.5">
              <Calendar className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-xs font-black text-stone-500 uppercase">
                Zero Resolved Decisions
              </p>
              <p className="text-[10px] text-stone-405 leading-relaxed max-w-[200px] mx-auto font-medium">
                Decisions on your impulse items will build your interactive savings dashboard under this section.
              </p>
            </div>
          ) : (
            sortedGroups.map((group) => {
              const isExpanded = !!expandedMonths[group.monthKey];

              return (
                <div
                  key={group.monthKey}
                  className="bg-[#FFFCE3] rounded-3xl border-3 border-stone-850 shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] overflow-hidden"
                >
                  {/* Collapsible Header */}
                  <button
                    onClick={() => toggleMonth(group.monthKey)}
                    className="w-full px-5 py-4 flex items-center justify-between hover:bg-yellow-100/40 transition-colors select-none text-left cursor-pointer"
                  >
                    <div className="space-y-1">
                      <span className="text-xs font-black text-stone-800">
                        {group.monthKey}
                      </span>
                      {/* Saved amount prominently displayed in bold warm gold badge */}
                      <span className="inline-block px-2.5 py-0.5 bg-[#FFFCE3] border-2 border-stone-800 text-[10px] font-black text-[#8C6239] rounded-xl">
                        Saved: RM {group.savings.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-white border border-stone-300 text-[9px] font-bold text-stone-605 rounded-full">
                        {group.dropped.length + group.bought.length + group.admitted.length} items
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-stone-500 stroke-[3]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-stone-400 stroke-[3]" />
                      )}
                    </div>
                  </button>

                  {/* Collapsible Body */}
                  {isExpanded && (
                    <div className="px-5 pb-5 border-t-3 border-stone-850 pt-4 space-y-4 bg-white/40 animate-in slide-in-from-top-1 duration-200">
                      
                      {/* Section A: Dropped / No Longer Interested -> "not bought" */}
                      {group.dropped.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[9px] font-black text-emerald-800 uppercase tracking-widest flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 w-max rounded-lg border border-emerald-300">
                            <Ban className="w-3 h-3 text-emerald-700 stroke-[3]" /> Not Bought
                          </span>
                          <div className="space-y-1.5 pl-1">
                            {group.dropped.map((item) => (
                              <div key={item.id} className="flex justify-between items-center text-[11px] py-1">
                                <span className="font-extrabold text-stone-700 truncate max-w-[170px]">
                                  {item.name}
                                </span>
                                <span className="font-black text-emerald-700 text-right">
                                  +RM {item.price_rm.toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Section B: Bought consciously -> "still bought" */}
                      {group.bought.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[9px] font-black text-amber-800 uppercase tracking-widest flex items-center gap-1.5 bg-amber-50 px-2.5 py-1 w-max rounded-lg border border-amber-300">
                            <Check className="w-3 h-3 text-amber-700 stroke-[3]" /> Still Bought
                          </span>
                          <div className="space-y-1.5 pl-1">
                            {group.bought.map((item) => {
                              const isAlt = item.status === "alternative";
                              const altSaved = isAlt ? item.price_rm - (item.alternative_price_rm || 0) : 0;
                              return (
                                <div key={item.id} className="flex flex-col py-1">
                                  <div className="flex justify-between items-center text-[11px]">
                                    <span className="font-extrabold text-stone-750 truncate max-w-[170px]">
                                      {item.name}
                                    </span>
                                    <span className="font-bold text-stone-700">
                                      {isAlt ? `Spent RM ${(item.alternative_price_rm || 0).toFixed(2)}` : `Spent RM ${item.price_rm.toFixed(2)}`}
                                    </span>
                                  </div>
                                  {isAlt && (
                                    <span className="text-[9px] text-[#8C6239] font-black block mt-1 pl-1 border-l-2 border-amber-500">
                                      Chose alternative! Saved RM {altSaved.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Section C: Admitted Early -> "bought early" */}
                      {group.admitted.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[9px] font-black text-rose-800 uppercase tracking-widest flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 w-max rounded-lg border border-rose-300">
                            <AlertCircle className="w-3 h-3 text-rose-700 stroke-[3]" /> Bought Early
                          </span>
                          <div className="space-y-1.5 pl-1">
                            {group.admitted.map((item) => (
                              <div key={item.id} className="flex justify-between items-center text-[11px] py-1">
                                <span className="font-extrabold text-rose-900/80 truncate max-w-[170px]">
                                  {item.name}
                                </span>
                                <span className="font-black text-rose-700 text-right">
                                  RM {item.price_rm.toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
