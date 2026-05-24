/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Item, RealityCheckResponse } from "../types";
import { ArrowLeft, Ban, Check, Sparkles, Smile, ShieldAlert } from "lucide-react";

interface DecisionScreenProps {
  item: Item;
  realityCheckData: RealityCheckResponse;
  onDecisionMade: (type: 'drop' | 'buy' | 'admit' | 'alternative', extraData?: { alternative_price: number }) => Promise<void>;
  onBackToRealityCheck: () => void;
  onBackToHome: () => void;
}

export default function DecisionScreen({
  item,
  realityCheckData,
  onDecisionMade,
  onBackToRealityCheck,
  onBackToHome,
}: DecisionScreenProps) {
  const [altPrice, setAltPrice] = useState("");
  const [isAlternativesOpen, setIsAlternativesOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState<{
    coinsEarned: number;
    message: string;
    description: string;
  } | null>(null);

  // New local state hooks to securely remember user selection parameters
  const [chosenType, setChosenType] = useState<'drop' | 'buy' | 'admit' | 'alternative' | null>(null);
  const [finalAltPrice, setFinalAltPrice] = useState<number>(0);

  const handleDecision = async (type: 'drop' | 'buy' | 'admit' | 'alternative') => {
    setError("");
    let altPriceVal = 0;

    if (type === 'alternative') {
      altPriceVal = parseFloat(altPrice);
      if (isNaN(altPriceVal) || altPriceVal <= 0) {
        setError("Please enter a valid amount spent on the alternative (greater than RM0).");
        return;
      }
    }

    setLoading(true);
    try {
      let coinsEarned = 0;
      let msg = "";
      let desc = "";

      if (type === 'drop') {
        coinsEarned = Math.round(item.price_rm);
        msg = "Incredible Job";
        desc = `You resisted the impulse to buy "${item.name}" after 21 days of cool-off. You earned ${coinsEarned} coins. Raffi is munching on leaves and thriving!`;
      } else if (type === 'buy') {
        coinsEarned = 0;
        msg = "Conscious Decision";
        desc = `You chose to proceed with "${item.name}" intentionally. You earned 0 coins, but gained a thoughtful purchase!`;
      } else if (type === 'admit') {
        coinsEarned = 0;
        msg = "Honest Log";
        desc = `You logged that you bought "${item.name}" early. No coins awarded. Raffi is cold and bare and shivering, but honesty helps us reset!`;
      } else if (type === 'alternative') {
        if (altPriceVal < item.price_rm) {
          coinsEarned = Math.round(item.price_rm - altPriceVal);
        } else {
          coinsEarned = 0;
        }
        msg = "Smart Choice!";
        desc = `You chose a cheaper alternative for RM${altPriceVal.toFixed(2)}. You saved RM ${(item.price_rm - altPriceVal).toFixed(2)} and earned ${coinsEarned} coins. Raffi is happy!`;
      }

      // 1. Locally cache selections so we can feed them to the database later
      setChosenType(type);
      setFinalAltPrice(altPriceVal);
      
      // 2. Open up the celebration display layout safely
      setSuccessInfo({
        coinsEarned,
        message: msg,
        description: desc,
      });
    } catch (err: any) {
      setError(err?.message || "Failed to finalize your decision.");
    } finally {
      setLoading(false);
    }
  };

  // If successfully processed, show a lovely celebratory screen!
  if (successInfo) {
    return (
      <div id="decision-success-screen" className="flex flex-col items-center justify-center p-6 h-full bg-[#FFFDF2] text-center space-y-6 animate-in zoom-in-95 duration-200 select-none">
        <div className="w-20 h-20 bg-[#FFFCE3] rounded-full border-3 border-stone-850 flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] animate-bounce relative">
          <Smile className="w-10 h-10 text-stone-850 fill-amber-100 stroke-[2.5]" />
          <Sparkles className="w-6 h-6 text-amber-500 absolute top-[#2px] right-[#2px] animate-pulse" />
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-black text-stone-855 uppercase tracking-wide">
            {successInfo.message}
          </h2>
          <p className="text-[10px] text-stone-605 font-bold leading-relaxed max-w-[280px] mx-auto">
            {successInfo.description}
          </p>
        </div>

        {successInfo.coinsEarned > 0 && (
          <div className="py-2.5 px-5 bg-white border-3 border-stone-850 shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] rounded-full inline-flex items-center gap-1.5 font-black text-[#8C6239] animate-pulse text-xs uppercase tracking-wider">
            +{successInfo.coinsEarned} Coins Added!
          </div>
        )}

        <div className="pt-4">
          <button
            onClick={async () => {
              if (chosenType) {
                // Submit selection upward to parent handler logic on click execution
                await onDecisionMade(chosenType, { alternative_price: finalAltPrice });
              }
              // Close screen out cleanly and return dashboard focus back home
              onBackToHome();
            }}
            className="px-6 py-3.5 bg-stone-800 hover:bg-stone-900 border-2 border-stone-850 text-white rounded-2xl text-[10px] uppercase font-black tracking-widest cursor-pointer shadow-[3px_3px_0px_0px_rgba(28,25,23,1)] transition-all active:scale-95"
          >
            Go Back to Raffi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="decision-making-screen" className="flex flex-col h-full bg-[#FFFDF2] pb-6 overflow-y-auto animate-in fade-in duration-200 select-none">
      {/* Header */}
      <div className="px-6 py-4.5 border-b-3 border-stone-850 flex items-center justify-between bg-[#FFFCE3] sticky top-0 z-10 text-stone-855">
        <button
          onClick={onBackToRealityCheck}
          className="p-1.5 border-2 border-stone-300 bg-[#FFFDF2] hover:bg-stone-50 rounded-2xl text-stone-605 transition-colors flex items-center gap-1 text-[9px] uppercase font-black tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          Reframe
        </button>
        <span className="text-xs font-black text-stone-850 tracking-wider uppercase">
          Final Decision
        </span>
        <div className="w-16" /> {/* spacer */}
      </div>

      <div className="p-5 space-y-5">
        <div className="p-5 bg-[#FFFCE3] rounded-[28px] border-3 border-stone-850 shadow-[4px_4px_0px_0px_rgba(28,25,23,1)]">
          <span className="text-[9px] uppercase font-black text-stone-500 tracking-widest block font-bold">Impulse Item</span>
          <h2 className="text-sm font-black text-stone-800 leading-tight mt-1">{item.name}</h2>
          <div className="text-xs font-bold text-[#8C6239] mt-2 leading-none">
            Origin Price: <span className="font-black text-stone-850 text-sm">RM {item.price_rm.toFixed(2)}</span>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 text-rose-800 rounded-xl text-xs font-black border-2 border-stone-800">
            {error}
          </div>
        )}

        <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-widest pl-1 pt-1 font-bold">
          Select Your Path Honestly:
        </h3>

        <div className="space-y-4">
          {/* 1. Drop It (Resist) */}
          <button
            onClick={() => handleDecision('drop')}
            disabled={loading}
            className="w-full text-left p-4.5 bg-white border-3 border-stone-850 rounded-[28px] flex items-center gap-4 transition-all duration-200 group cursor-pointer shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] active:scale-98"
          >
            <div className="p-3.5 bg-emerald-50 border-2 border-stone-800 text-emerald-750 rounded-2xl group-hover:scale-105 transition-transform">
              <Ban className="w-4.5 h-4.5 stroke-[2.5]" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-black text-stone-855 group-hover:text-emerald-700 flex justify-between items-center">
                <span>Drop It Completely</span>
                <span className="bg-emerald-50 border-2 border-stone-800 text-emerald-800 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase">
                  +{Math.round(item.price_rm)} Coins
                </span>
              </div>
              <p className="text-[10px] text-stone-505 leading-relaxed mt-1 font-semibold">
                I skip purchasing this entirely. I earn full coin points to build Raffi's outfits!
              </p>
            </div>
          </button>

          {/* 2. Choose Cheap Alternative */}
          <div className="w-full text-left bg-white border-3 border-stone-850 rounded-[28px] flex flex-col transition-all duration-200 overflow-hidden shadow-[4px_4px_0px_0px_rgba(28,25,23,1)]">
            <button
              onClick={() => setIsAlternativesOpen(!isAlternativesOpen)}
              disabled={loading}
              className="w-full p-4.5 flex items-center gap-4 group cursor-pointer text-left"
            >
              <div className="p-3.5 bg-[#FFF9E6] border-2 border-stone-800 text-[#8C6239] rounded-2xl group-hover:scale-105 transition-transform">
                <Sparkles className="w-4.5 h-4.5 stroke-[2.5]" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-black text-stone-855 flex justify-between items-center group-hover:text-[#8C6239]">
                  <span>Pick Cheaper Option</span>
                  <span className="bg-[#FFF9E6] border-2 border-stone-800 text-[#8C6239] px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase">
                    Diff Coins
                  </span>
                </div>
                <p className="text-[10px] text-stone-550 leading-relaxed mt-1 font-semibold">
                  I bought a cheaper fallback option instead. I earn coins equal to the price difference.
                </p>
              </div>
            </button>

            {/* Expand alternative price form */}
            {isAlternativesOpen && (
              <div className="px-5 pb-5 pt-1.5 bg-[#FFFCE3] border-t-2 border-stone-800 flex flex-col space-y-2 animate-in slide-in-from-top-2 duration-200">
                <span className="text-[9px] font-black text-[#8C6239] uppercase tracking-wider">
                  Alternative details:
                </span>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-2.5 text-xs text-stone-405 font-bold">RM</span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Alternative price..."
                      value={altPrice}
                      onChange={(e) => setAltPrice(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border-2 border-stone-800 rounded-xl text-xs font-semibold focus:outline-hidden"
                    />
                  </div>
                  <button
                    onClick={() => handleDecision('alternative')}
                    disabled={loading}
                    className="px-4 py-2 border-2 border-stone-800 bg-[#FAD02C] text-[#8C6239] hover:bg-[#ebd052] rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Buy It Consciously */}
          <button
            onClick={() => handleDecision('buy')}
            disabled={loading}
            className="w-full text-left p-4.5 bg-white border-3 border-stone-850 rounded-[28px] flex items-center gap-4 transition-all duration-200 group cursor-pointer shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] active:scale-98"
          >
            <div className="p-3.5 bg-sky-50 border-2 border-stone-800 text-sky-750 rounded-2xl group-hover:scale-105 transition-transform">
              <Check className="w-4.5 h-4.5 stroke-[2.5]" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-black text-stone-855 group-hover:text-sky-700 flex justify-between items-center">
                <span>Conscious Purchase</span>
                <span className="bg-sky-50 border-2 border-stone-800 text-sky-800 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase">
                  0 Coins
                </span>
              </div>
              <p className="text-[10px] text-stone-505 leading-relaxed mt-1 font-semibold">
                I bought this intentionally. The wait was helpful, no guilt, no coins.
              </p>
            </div>
          </button>

          {/* 4. Admit Purchase Fail */}
          <button
            onClick={() => handleDecision('admit')}
            disabled={loading}
            className="w-full text-left p-4.5 bg-white border-3 border-stone-850 rounded-[28px] flex items-center gap-4 transition-all duration-200 group cursor-pointer shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] active:scale-98"
          >
            <div className="p-3.5 bg-rose-50 border-2 border-stone-800 text-rose-750 rounded-2xl group-hover:scale-105 transition-transform">
              <ShieldAlert className="w-4.5 h-4.5 stroke-[2.5]" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-black text-stone-855 group-hover:text-rose-700 flex justify-between items-center">
                <span>Bought It Already</span>
                <span className="bg-rose-50 border-2 border-stone-800 text-rose-800 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase">
                  0 Coins
                </span>
              </div>
              <p className="text-[10px] text-stone-505 leading-relaxed mt-1 font-semibold">
                I admitted that I bought this before the wait period ended. No coins, Raffi shivers.
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}