/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { UserScarf, Scarf } from "../types";
import { motion } from "motion/react";

interface RaffiGiraffeProps {
  isCold: boolean; // Shivering & cold state (purchases admitted)
  equippedScarves: {
    userScarf: UserScarf;
    scarf: Scarf;
  }[];
}

export default function RaffiGiraffe({ isCold, equippedScarves }: RaffiGiraffeProps) {
  const [giraffeImgError, setGiraffeImgError] = useState(false);
  const [scarfErrors, setScarfErrors] = useState<Record<string, boolean>>({});

  // Sort by slot_position (1: bottom, 2: top)
  const activeScarves = [...equippedScarves].sort(
    (a, b) => a.userScarf.slot_position - b.userScarf.slot_position
  );

  // Define position styles for each slot on the giraffe neck - reduced to 2 slots
  // Slots 1 (bottom), 2 (top) mapping to absolute position percentage
  const slotPositions = {
    1: { top: "51%", left: "59%", zIndex: 30, scale: 0.95, rotate: 18 },   // Bottom slot
    2: { top: "33%", left: "65.5%", zIndex: 31, scale: 0.86, rotate: 18 },   // Top slot
  };

  // Render a responsive CSS/SVG giraffe if the provided PNG image fails to load
  const renderSvgGiraffeFallback = (cold: boolean) => {
    return (
      <svg
        viewBox="0 0 200 300"
        className="w-full h-full max-h-[300px] drop-shadow-sm select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Shivering background breeze effect if cold */}
        {cold && (
          <g>
            {/* Shivering cold wind lines */}
            <path d="M 10 90 Q 30 110 50 100 T 90 100" stroke="#bae6fd" strokeWidth="2" fill="none" strokeDasharray="5,5" className="animate-pulse" />
            <path d="M 120 220 Q 140 240 160 230 T 190 230" stroke="#bae6fd" strokeWidth="2" fill="none" strokeDasharray="5,5" className="animate-pulse" />
          </g>
        )}

        {/* Giraffe body, neck, face */}
        <g id="giraffe-vector">
          {/* Back legs */}
          <rect x="65" y="190" width="10" height="90" rx="4" fill="#d97706" />
          <rect x="110" y="190" width="10" height="90" rx="4" fill="#b45309" />
          
          {/* Front legs */}
          <rect x="80" y="190" width="11" height="95" rx="4" fill="#f59e0b" />
          <rect x="125" y="190" width="11" height="95" rx="4" fill="#d97706" />

          {/* Body */}
          <rect x="60" y="150" width="90" height="55" rx="20" fill="#f59e0b" />
          {/* Spots on body */}
          <circle cx="80" cy="170" r="7" fill="#b45309" opacity="0.8" />
          <circle cx="100" cy="182" r="6" fill="#b45309" opacity="0.8" />
          <circle cx="115" cy="165" r="8" fill="#d97706" opacity="0.8" />
          <circle cx="132" cy="178" r="5" fill="#b45309" opacity="0.8" />

          {/* Tail */}
          <path d="M 60 170 Q 40 190 45 220" stroke="#f59e0b" strokeWidth="4" fill="none" />
          <circle cx="45" cy="220" r="6" fill="#b45309" />

          {/* Long Neck */}
          <path
            d="M 115 170 L 145 70 L 165 77 L 135 170 Z"
            fill="#f59e0b"
          />
          {/* Spots on Neck */}
          <circle cx="128" cy="140" r="4.5" fill="#b45309" opacity="0.8" />
          <circle cx="135" cy="120" r="4" fill="#d97706" opacity="0.8" />
          <circle cx="142" cy="100" r="4.5" fill="#b45309" opacity="0.8" />
          <circle cx="150" cy="85" r="3.5" fill="#b45309" opacity="0.8" />

          {/* Head & Face */}
          <g>
            {/* Ears */}
            <path d="M 142 63 Q 133 50 142 46 Z" fill="#d97706" />
            <path d="M 160 67 Q 169 55 163 50 Z" fill="#d97706" />

            {/* Horns (ossicones) */}
            <line x1="148" y1="58" x2="144" y2="40" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
            <circle cx="144" cy="40" r="3" fill="#f59e0b" />
            <line x1="156" y1="61" x2="154" y2="43" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
            <circle cx="154" cy="43" r="3" fill="#f59e0b" />

            {/* Head block */}
            <rect x="135" y="55" width="40" height="25" rx="10" transform="rotate(-15, 155, 65)" fill="#f59e0b" />
            {/* Snout */}
            <rect x="156" y="56" width="22" height="20" rx="4" transform="rotate(-15, 155, 65)" fill="#fbbf24" />

            {/* Cheek blush */}
            {!cold && <circle cx="150" cy="69" r="4" fill="#fc8181" opacity="0.8" />}

            {/* Eyes */}
            {cold ? (
              // Cold Shivering eyes (sad/cold curve or circles)
              <path d="M 144 61 Q 147 64 150 62" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            ) : (
              // Happy sparkling eye
              <g>
                <circle cx="146" cy="62" r="3" fill="#1e293b" />
                <circle cx="145" cy="61" r="0.8" fill="#ffffff" />
              </g>
            )}

            {/* Mouth and Nose */}
            <circle cx="170" cy="62" r="1.5" fill="#78350f" />
            {cold ? (
              // shivering mouth (zigzag line)
              <path d="M 166 71 Q 168 73 170 71 T 174 71" stroke="#b45309" strokeWidth="1.5" fill="none" />
            ) : (
              // smiling mouth with leaves!
              <g>
                <path d="M 167 70 Q 171 73 174 69" stroke="#b45309" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                {/* Leaves feeding */}
                <path d="M 172 70 Q 183 62 186 67 Q 179 74 172 70" fill="#22c55e" />
                <path d="M 173 71 Q 180 77 184 75 Q 179 70 173 71" fill="#15803d" />
              </g>
            )}
          </g>
        </g>
      </svg>
    );
  };

  // Render a custom CSS/SVG Scarf if PNG image fails to load
  const renderSvgScarfFallback = (scarf: Scarf) => {
    return (
      <svg
        viewBox="0 0 100 60"
        className="w-24 h-14"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Main neck band */}
        <rect x="15" y="10" width="70" height="24" rx="10" fill={scarf.color} className="shadow-sm" />
        
        {/* Knit collar pattern overlay */}
        {scarf.pattern === "hearts" && (
          <g fill="#fee2e2" opacity="0.9">
            {/* Hearts design */}
            <path d="M 30 14 C 28 12, 25 12, 24 14 C 23 16, 25 19, 30 22 C 35 19, 37 16, 36 14 C 35 12, 32 12, 30 14" transform="scale(0.6) translate(20, 10)" />
            <path d="M 30 14 C 28 12, 25 12, 24 14 C 23 16, 25 19, 30 22 C 35 19, 37 16, 36 14 C 35 12, 32 12, 30 14" transform="scale(0.6) translate(65, 10)" />
            <path d="M 30 14 C 28 12, 25 12, 24 14 C 23 16, 25 19, 30 22 C 35 19, 37 16, 36 14 C 35 12, 32 12, 30 14" transform="scale(0.6) translate(110, 10)" />
          </g>
        )}

        {scarf.pattern === "dots" && (
          <g fill="#93c5fd" opacity="0.9">
            {/* Snowflake/dots design */}
            <circle cx="30" cy="22" r="3" />
            <circle cx="50" cy="21" r="3" />
            <circle cx="70" cy="22" r="3" />
            {/* Small snow sparkles */}
            <rect x="38" y="15" width="2" height="2" fill="#fff" />
            <rect x="58" y="18" width="2" height="2" fill="#fff" />
          </g>
        )}

        {scarf.pattern === "plain" && (
          <g opacity="0.4">
            {/* Stripe indicators */}
            <line x1="28" y1="12" x2="28" y2="32" stroke="#fff" strokeWidth="2" />
            <line x1="48" y1="12" x2="48" y2="32" stroke="#fff" strokeWidth="2" />
            <line x1="68" y1="12" x2="68" y2="32" stroke="#fff" strokeWidth="2" />
          </g>
        )}

        {/* Hanging scarf tail 1 */}
        <path
          d="M 60 22 Q 62 55 52 55"
          stroke={scarf.color}
          strokeWidth="15"
          strokeLinecap="round"
          fill="none"
        />

        {/* Hanging scarf tail 2 */}
        <path
          d="M 40 22 Q 35 52 28 50"
          stroke={scarf.color}
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.95"
        />

        {/* Tassels/Frills at bottom of tails */}
        <g stroke="#ffffff" strokeWidth="2" opacity="0.8">
          <line x1="49" y1="52" x2="52" y2="57" />
          <line x1="53" y1="52" x2="55" y2="57" />
          <line x1="25" y1="48" x2="24" y2="53" />
          <line x1="29" y1="48" x2="28" y2="53" />
        </g>
      </svg>
    );
  };

  const handleScarfError = (scarfId: string) => {
    setScarfErrors((prev) => ({ ...prev, [scarfId]: true }));
  };

  return (
    <div id="raffi-giraffe-display-container" className="relative w-72 h-64 mx-auto flex items-center justify-center bg-transparent select-none">
      {/* 1. Cozy Illustrated Scene Background Details */}
      {/* Soft warm sun glow */}
      <div className="absolute top-10 left-12 w-40 h-40 bg-amber-100/50 rounded-full blur-2xl -z-20"></div>
      
      {/* Soft floating nature clouds */}
      <div className="absolute top-4 left-6 py-1 px-3 bg-white/70 border border-stone-200/50 rounded-full text-[9px] font-bold text-stone-400 -z-10 shadow-2xs">
        cloud sky
      </div>
      <div className="absolute top-12 right-4 py-1.5 px-3.5 bg-white/65 border border-stone-200/50 rounded-full text-[9px] font-bold text-stone-400 -z-10 shadow-2xs">
        breeze
      </div>
      
      {/* Grassy field bottom border mound */}
      <div className="absolute bottom-0 left-[-15%] right-[-15%] h-14 bg-[#E8F3E3] border-t-3 border-stone-800 rounded-t-[100px] -z-10 shadow-2xs overflow-hidden">
        {/* Subtle grass elements inside pasture */}
        <div className="absolute left-1/4 bottom-3 w-5 h-2.5 border-t border-r border-[#B8D8A7] rounded-tr-md"></div>
        <div className="absolute right-1/4 bottom-4 w-4.5 h-2.5 border-t border-l border-[#B8D8A7] rounded-tl-md"></div>
      </div>

      {/* Central Giraffe Body */}
      <motion.div
        id="raffi-body-wrapper"
        className="w-full h-full flex items-center justify-center relative"
        style={{ zIndex: 10 }}
        animate={
          isCold
            ? {
                x: [0, -3, 3, -2, 2, -3, 0],
                y: [0, 1, -1, 1, -1, 1, 0],
                transition: { repeat: Infinity, duration: 0.6, ease: "linear" },
              }
            : {
                y: [0, -4, 0],
                transition: { repeat: Infinity, duration: 4.0, ease: "easeInOut" },
              }
        }
      >
        {/* Fallback SVG drawings or PNG loading */}
        {giraffeImgError ? (
          renderSvgGiraffeFallback(isCold)
        ) : (
          <img
            src={isCold ? "/giraffe_cold.png" : "/giraffe_warm.png"}
            alt={isCold ? "Shivering Cold Raffi" : "Smiling Thriving Raffi"}
            className="w-full h-full object-contain pointer-events-none"
            referrerPolicy="no-referrer"
            onError={() => {
              console.log("Could not find giraffe PNG, falling back to dynamic vector");
              setGiraffeImgError(true);
            }}
          />
        )}

        {/* Absolute layered scarves */}
        {/* Only show scarves if NOT cold (cold and bare state hides scarves by design) */}
        {!isCold &&
          activeScarves.map(({ userScarf, scarf }) => {
            const pos = slotPositions[userScarf.slot_position as 1 | 2 | 3] || slotPositions[1];
            return (
              <motion.div
                key={userScarf.id}
                id={`scarf-layer-slot-${userScarf.slot_position}`}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  top: pos.top,
                  left: pos.left,
                  zIndex: pos.zIndex,
                  width: "100px",
                  height: "70px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                initial={{ scale: 0, opacity: 0, rotate: pos.rotate || 0 }}
                animate={{ scale: pos.scale, opacity: 1, rotate: pos.rotate || 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
              >
                {scarfErrors[scarf.id] ? (
                  renderSvgScarfFallback(scarf)
                ) : (
                  <img
                    src={scarf.image_url}
                    alt={scarf.name}
                    className="w-full h-full object-contain pointer-events-none"
                    referrerPolicy="no-referrer"
                    onError={() => handleScarfError(scarf.id)}
                  />
                )}
              </motion.div>
            );
          })}
      </motion.div>

      {/* Dynamic warm/cold state Speech Bubble beside Raffi's head (shifted to left to avoid head overlap) */}
      <div 
        id="raffi-status-cloud" 
        className="absolute top-1 left-[-4%] bg-[#FFFDEC] border-3 border-stone-800 px-4 py-3 rounded-[24px] shadow-[4px_4px_0px_0px_rgba(28,25,23,1)] max-w-[150px] text-center pointer-events-none z-45"
      >
        <span className="text-[10px] font-extrabold text-stone-700 block leading-tight">
          {isCold 
            ? "Raffi is shivering. No purchases admitted!" 
            : "Raffi is thriving! Drop items to save!"}
        </span>
        
        {/* Handcrafted Speecl Bubble Tail pointing to head (lower-right pointing upper-right) */}
        <div className="absolute right-[-11px] bottom-[30%] w-0 h-0 border-t-[8px] border-t-stone-800 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent transform -rotate-45"></div>
        <div className="absolute right-[-7px] bottom-[31%] w-0 h-0 border-t-[6px] border-t-[#FFFDEC] border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent transform -rotate-45"></div>
      </div>
    </div>
  );
}
