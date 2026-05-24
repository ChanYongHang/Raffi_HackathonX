/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Item, RealityCheckResponse } from "../types";
import { motion } from "motion/react";
import { Sparkles, Utensils, Zap, HelpCircle, ArrowRight, ArrowLeft, RefreshCw, ShoppingBag, Coffee, Laptop } from "lucide-react";
import { safeFetch } from "../utils/api";

interface RealityCheckScreenProps {
  item: Item;
  onProceed: (realityCheckData: RealityCheckResponse) => void;
  onBack: () => void;
}

export default function RealityCheckScreen({
  item,
  onProceed,
  onBack,
}: RealityCheckScreenProps) {
  const [data, setData] = useState<RealityCheckResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    async function fetchReframing() {
      setLoading(true);
      setErr("");
      try {
        const res = await safeFetch("/api/reality-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: item.name,
            price_rm: item.price_rm,
          }),
        });
        if (!res.ok) {
          throw new Error("Failed to consult Gemini.");
        }
        const json = await res.json();
        if (active) {
          setData(json);
        }
      } catch (e: any) {
        if (active) {
          setErr("Could not reload. Using offline reframer.");
          // offline robust fallback
          const plates = Math.floor(item.price_rm / 7.5);
          const teh = Math.floor(item.price_rm / 3.0);
          const spotify = Math.floor(item.price_rm / 15.9);

          setData({
            costReframe: [
              `${plates} plates of fragrant Nasi Lemak (RM7.50 each)`,
              `${teh} iced cups of Mamak Teh Tarik (RM3.00 each)`,
              spotify > 0 ? `${spotify} months of Spotify subscription (RM15.90/month)` : `${Math.round(item.price_rm / 0.53)} days of micro-savings`,
            ],
            alternatives: [
              {
                name: "Rent or borrow first",
                price: 0,
                description: "Try renting or asking in local community boards to see if it fits your schedule.",
              },
              {
                name: "High quality second-hand choice",
                price: Math.round(item.price_rm * 0.45),
                description: "Search local markets like Carousell for a lightly-used gem.",
              },
              {
                name: "Sleek budget replacement",
                price: Math.round(item.price_rm * 0.2),
                description: "A highly-rated entry-level substitute that does 90% of the tasks.",
              },
            ],
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchReframing();
    return () => {
      active = false;
    };
  }, [item]);

  // Assist icon select for Malaysian reframes
  const getIconForReframe = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes("nasi") || lower.includes("plate") || lower.includes("eat") || lower.includes("food")) {
      return <Utensils className="w-5 h-5 text-amber-600 shrink-0" />;
    }
    if (lower.includes("teh") || lower.includes("tarik") || lower.includes("coffee") || lower.includes("cup") || lower.includes("tea")) {
      return <Coffee className="w-5 h-5 text-orange-600 shrink-0" />;
    }
    if (lower.includes("spotify") || lower.includes("netflix") || lower.includes("subscribe") || lower.includes("month")) {
      return <Zap className="w-5 h-5 text-indigo-600 shrink-0" />;
    }
    return <ShoppingBag className="w-5 h-5 text-lime-600 shrink-0" />;
  };

  if (loading) {
    return (
      <div id="reality-check-loader" className="flex flex-col items-center justify-center p-8 h-full bg-[#FFFDF2] space-y-5 animate-in fade-in duration-300 select-none">
        <div className="relative">
          <motion.div
            className="w-16 h-16 rounded-full border-4 border-stone-200 border-t-amber-500"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          />
          <Sparkles className="w-6 h-6 text-amber-500/80 absolute inset-0 m-auto animate-pulse" />
        </div>
        <div className="space-y-2 text-center max-w-[280px]">
          <span className="text-xs font-black text-stone-800 uppercase tracking-wider block">Recalculating Perspective...</span>
          <p className="text-[10px] text-stone-600 font-bold leading-relaxed">
            Raffi is analyzing the purchase parameters and calling on Gemini to generate conscious alternatives.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="reality-check-screen" className="flex flex-col h-full bg-[#FFFDF2] overflow-y-auto animate-in fade-in duration-200 select-none pb-6">
      {/* Header */}
      <div className="px-6 py-4.5 border-b-3 border-stone-850 flex items-center justify-between bg-[#FFFCE3] text-stone-855 sticky top-0 z-10">
        <button
          onClick={onBack}
          className="p-1.5 hover:bg-stone-105 rounded-full text-stone-605 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[3]" />
        </button>
        <span className="text-sm font-black text-stone-850 tracking-wider uppercase">
          Reality Check
        </span>
        <div className="w-8 h-8" />
      </div>

      <div className="p-5 flex-1 space-y-6">
        {/* Item context banner */}
        <div id="rc-item-banner" className="bg-[#FFFCE3] p-5 rounded-[28px] border-3 border-stone-850 shadow-[4px_4px_0px_0px_rgba(28,25,23,1)]">
          <span className="text-[9px] uppercase font-black text-stone-500 tracking-widest block">
            Original Impulse
          </span>
          <h2 className="text-sm font-black text-stone-850 leading-tight mt-1">
            {item.name}
          </h2>
          <div className="text-sm font-black text-[#8C6239] mt-2 select-none">
            Original Cost: <span className="text-md underline font-black">RM {item.price_rm.toFixed(2)}</span>
          </div>
        </div>

        {/* Reframe Section */}
        <div className="space-y-3">
          <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest pl-1">
            Everyday Comparisons
          </h3>
          <div className="space-y-2.5">
            {data?.costReframe.map((reframe, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-white border-2 border-stone-800 rounded-2xl flex items-center gap-3 shadow-[2px_2px_0px_0px_rgba(28,25,23,0.95)]"
              >
                {getIconForReframe(reframe)}
                <span className="text-[11px] font-black text-stone-700 leading-relaxed">
                  {reframe}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Alternatives Section */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest">
              Conscious Alternatives
            </h3>
            <span className="text-[9px] bg-[#FFF9E6] border-2 border-stone-800 text-[#8C6239] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
              Gemini Option
            </span>
          </div>

          <div className="space-y-3">
            {data?.alternatives.map((alt, idx) => (
              <div
                key={idx}
                className="p-4 bg-orange-50/50 border-2 border-stone-800 rounded-[22px] flex flex-col space-y-1 relative shadow-[2px_2px_0px_0px_rgba(28,25,23,1)]"
              >
                <div className="flex justify-between items-start gap-2">
                  <h4 className="text-xs font-black text-stone-800 break-normal leading-normal select-none">
                    {alt.name}
                  </h4>
                  <span className="px-2.5 py-0.5 bg-[#FFFCE3] text-stone-850 text-[10px] font-black rounded-lg border-2 border-stone-800 shrink-0 uppercase shadow-2xs">
                    RM {alt.price}
                  </span>
                </div>
                <p className="text-[10px] text-stone-605 font-bold leading-relaxed select-none">
                  {alt.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Action Call to Proceed */}
        <div className="pt-2">
          <button
            onClick={() => onProceed(data || { costReframe: [], alternatives: [] })}
            className="w-full py-4.5 bg-stone-800 border-3 border-stone-850 text-white font-black rounded-2xl text-[11px] flex items-center justify-center gap-2 hover:bg-stone-900 active:scale-95 transition-all cursor-pointer uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(28,25,23,1)]"
          >
            Carry To Decision Screen
            <ArrowRight className="w-4.5 h-4.5 text-white stroke-[3.5]" />
          </button>
        </div>
      </div>
    </div>
  );
}
