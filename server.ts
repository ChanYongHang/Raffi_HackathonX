/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to persist JSON database
const DB_PATH = path.join(process.cwd(), "db-store.json");

// Helper to initialize and read DB
interface DbSchema {
  user: {
    id: string;
    email: string;
    coin_balance: number;
    shiver_until?: string;
  };
  categories: {
    id: string;
    user_id: string;
    name: string;
  }[];
  items: {
    id: string;
    user_id: string;
    category_id: string;
    name: string;
    price_rm: number;
    cool_off_days: number;
    created_at: string;
    deadline: string;
    status: 'pending' | 'dropped' | 'purchased' | 'admitted' | 'alternative' | 'no_longer_interested';
    alternative_price_rm?: number;
  }[];
  scarves: {
    id: string;
    name: string;
    coin_cost: number;
    image_url: string;
    color: string;
    pattern: 'plain' | 'hearts' | 'dots';
  }[];
  user_scarves: {
    id: string;
    user_id: string;
    scarf_id: string;
    purchased_at: string;
    is_equipped: boolean;
    slot_position: number; // 1, 2, or 3
  }[];
}

const DEFAULT_DB: DbSchema = {
  user: {
    id: "user-1",
    email: "Darre2233ssd@gmail.com",
    coin_balance: 200, // Starts with 200 for review testing
  },
  categories: [
    { id: "cat-general", user_id: "user-1", name: "General" },
    { id: "cat-tech", user_id: "user-1", name: "Gadgets" },
    { id: "cat-fashion", user_id: "user-1", name: "Fashion" }
  ],
  items: [
    {
      id: "item-seed-1",
      user_id: "user-1",
      category_id: "cat-general",
      name: "Mechanical Keyboard",
      price_rm: 350,
      cool_off_days: 21,
      // Created 25 days ago, ready for review (cool off ended 4 days ago)
      created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending"
    },
    {
      id: "item-seed-2",
      user_id: "user-1",
      category_id: "cat-tech",
      name: "Designer Sneakers",
      price_rm: 450,
      cool_off_days: 21,
      // Created 25 days ago, ready for review (cool off ended 4 days ago)
      created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending"
    },
    {
      id: "item-seed-3",
      user_id: "user-1",
      category_id: "cat-fashion",
      name: "Premium Winter Coat",
      price_rm: 120,
      cool_off_days: 14,
      // Created 15 days ago, ready for review (cool off ended 1 day ago)
      created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending"
    },
    {
      id: "item-seed-4",
      user_id: "user-1",
      category_id: "cat-tech",
      name: "AirPods Pro",
      price_rm: 999,
      cool_off_days: 1,
      // Created 3 days ago, ready for review (cool off ended 2 days ago)
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending"
    },
    {
      id: "item-seed-5",
      user_id: "user-1",
      category_id: "cat-general",
      name: "Sony Wireless Headphones",
      price_rm: 1499,
      cool_off_days: 30,
      // Created 5 days ago, 25 days remaining
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending"
    }
  ],
  scarves: [
    {
      id: "scarf-orange",
      name: "Autumn Heart Scarf",
      coin_cost: 50,
      image_url: "/scarf_orange.png",
      color: "#f97316", // orange fallback
      pattern: "hearts"
    },
    {
      id: "scarf-green",
      name: "Emerald Pixel Scarf",
      coin_cost: 100,
      image_url: "/scarf_green.png",
      color: "#15803d", // green fallback
      pattern: "plain"
    },
    {
      id: "scarf-blue",
      name: "Glacier Cozy Scarf",
      coin_cost: 150,
      image_url: "/scarf_blue.png",
      color: "#1d4ed8", // blue fallback
      pattern: "dots"
    }
  ],
  user_scarves: []
};

function readDb(): DbSchema {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2));
      return DEFAULT_DB;
    }
    const data = fs.readFileSync(DB_PATH, "utf8");
    const db = JSON.parse(data) as DbSchema;
    
    // Auto-clean expired shivering state
    if (db.user && db.user.shiver_until && new Date(db.user.shiver_until).getTime() <= Date.now()) {
      delete db.user.shiver_until;
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    }
    
    return db;
  } catch (err) {
    console.error("Error reading JSON database", err);
    return DEFAULT_DB;
  }
}

function writeDb(db: DbSchema) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error("Error writing JSON database", err);
  }
}

// REST endpoints
// 1. User profile and coin balance
app.get("/api/user", (req, res) => {
  const db = readDb();
  res.json({
    user: db.user,
    scarves: db.scarves,
    user_scarves: db.user_scarves
  });
});

// Create Category
app.post("/api/categories", (req, res) => {
  const { name } = req.body;
  if (!name || name.trim() === "") {
    return res.status(400).json({ error: "Category name is required" });
  }
  const db = readDb();
  const exists = db.categories.some(c => c.name.toLowerCase() === name.trim().toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "Category already exists" });
  }
  const newCat = {
    id: "cat-" + Math.random().toString(36).substring(2, 9),
    user_id: db.user.id,
    name: name.trim()
  };
  db.categories.push(newCat);
  writeDb(db);
  res.json(newCat);
});

// Get Categories
app.get("/api/categories", (req, res) => {
  const db = readDb();
  res.json(db.categories);
});

// Delete Category (updates items belonging to it to General)
app.delete("/api/categories/:id", (req, res) => {
  const { id } = req.params;
  if (id === "cat-general") {
    return res.status(400).json({ error: "General category cannot be deleted" });
  }
  const db = readDb();
  const index = db.categories.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Category not found" });
  }

  // Remove category
  db.categories.splice(index, 1);

  // Move items in this category to General
  db.items = db.items.map(item => {
    if (item.category_id === id) {
      return { ...item, category_id: "cat-general" };
    }
    return item;
  });

  writeDb(db);
  res.json({ success: true, message: "Category deleted, items moved to General" });
});

// Rename Category
app.patch("/api/categories/:id", (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (id === "cat-general") {
    return res.status(400).json({ error: "General category cannot be modified" });
  }
  if (!name || name.trim() === "") {
    return res.status(400).json({ error: "Category name is required" });
  }

  const db = readDb();
  const cat = db.categories.find(c => c.id === id);
  if (!cat) {
    return res.status(404).json({ error: "Category not found" });
  }

  cat.name = name.trim();
  writeDb(db);
  res.json(cat);
});

// Get Items
app.get("/api/items", (req, res) => {
  const db = readDb();
  res.json(db.items);
});

// Add Item
app.post("/api/items", (req, res) => {
  const { name, price_rm, cool_off_days, category_id } = req.body;
  if (!name || !price_rm) {
    return res.status(400).json({ error: "Item name and price are required" });
  }

  const db = readDb();
  const finalCategory = category_id || "cat-general";

  // Validate category exists
  const catExists = db.categories.some(c => c.id === finalCategory);
  if (!catExists) {
    return res.status(400).json({ error: "Selected category does not exist" });
  }

  const days = cool_off_days ? parseInt(cool_off_days, 10) : 21;
  const now = new Date();
  const deadlineDate = new Date();
  deadlineDate.setDate(now.getDate() + days);

  const newItem = {
    id: "item-" + Math.random().toString(36).substring(2, 9),
    user_id: db.user.id,
    category_id: finalCategory,
    name: name.trim(),
    price_rm: parseFloat(price_rm),
    cool_off_days: days,
    created_at: now.toISOString(),
    deadline: deadlineDate.toISOString(),
    status: "pending" as const
  };

  db.items.push(newItem);
  writeDb(db);
  res.json(newItem);
});

// Edit item (Allowed BEFORE deadline only)
app.patch("/api/items/:id", (req, res) => {
  const { id } = req.params;
  const { name, price_rm, cool_off_days, category_id } = req.body;

  const db = readDb();
  const item = db.items.find(i => i.id === id);
  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  if (item.status !== "pending") {
    return res.status(400).json({ error: "Cannot edit an item that is already decided" });
  }

  // Check deadline
  const isPastDeadline = new Date(item.deadline).getTime() <= Date.now();
  if (isPastDeadline) {
    return res.status(400).json({ error: "Wait period has ended. Cannot edit details anymore" });
  }

  if (name !== undefined) item.name = name.trim();
  if (price_rm !== undefined) item.price_rm = parseFloat(price_rm);
  if (category_id !== undefined) {
    const exists = db.categories.some(c => c.id === category_id);
    if (exists) item.category_id = category_id;
  }
  if (cool_off_days !== undefined) {
    const days = parseInt(cool_off_days, 10);
    if (days < item.cool_off_days) {
      return res.status(400).json({ error: "Once set, the cool-off period can only be extended and never reduced." });
    }
    item.cool_off_days = days;
    // recalculating deadline from created_at
    const deadlineDate = new Date(item.created_at);
    deadlineDate.setDate(deadlineDate.getDate() + days);
    item.deadline = deadlineDate.toISOString();
  }

  writeDb(db);
  res.json(item);
});

// Delete Item
app.delete("/api/items/:id", (req, res) => {
  const { id } = req.params;
  const db = readDb();
  const index = db.items.findIndex(i => i.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Item not found" });
  }
  db.items.splice(index, 1);
  writeDb(db);
  res.json({ success: true });
});

// Handle Decision
app.post("/api/items/:id/decision", (req, res) => {
  const { id } = req.params;
  const { type, alternative_price } = req.body; // 'drop', 'buy', 'admit', 'alternative'

  const db = readDb();
  const item = db.items.find(i => i.id === id);
  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  // Check if item was already processed
  if (item.status !== 'pending') {
    return res.status(400).json({ error: "Item decision has already been recorded" });
  }

  const isPastDeadline = new Date(item.deadline).getTime() <= Date.now();

  let coinsEarned = 0;

  if (type === 'drop') {
    item.status = 'dropped';
    // Award coins equal to full price
    coinsEarned = Math.round(item.price_rm);
  } else if (type === 'no_longer_interested') {
    item.status = 'no_longer_interested';
    // Award coins equal to full price
    coinsEarned = Math.round(item.price_rm);
  } else if (type === 'buy') {
    item.status = 'purchased';
    // Conscious purchase: no coins and no penalty
    coinsEarned = 0;
  } else if (type === 'admit') {
    item.status = 'admitted';
    // Admitted buying early: no coins
    coinsEarned = 0;
    
    // Raffi shivers & all scarves are taken off for 5 minutes
    db.user.shiver_until = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    db.user_scarves.forEach(us => {
      us.is_equipped = false;
    });
  } else if (type === 'alternative') {
    item.status = 'alternative';
    const altPrice = parseFloat(alternative_price) || 0;
    item.alternative_price_rm = altPrice;

    // Coins are difference in price, or 0 if alternative is higher or equal
    if (altPrice < item.price_rm) {
      coinsEarned = Math.round(item.price_rm - altPrice);
    } else {
      coinsEarned = 0;
    }
  } else {
    return res.status(400).json({ error: "Invalid decision type" });
  }

  // Update user balance (ensure never goes below 0)
  db.user.coin_balance = Math.max(0, db.user.coin_balance + coinsEarned);

  writeDb(db);
  res.json({
    success: true,
    item,
    coins_earned: coinsEarned,
    new_balance: db.user.coin_balance
  });
});

// Purchase Scarf
app.post("/api/shop/purchase", (req, res) => {
  const { scarf_id } = req.body;
  const db = readDb();
  const scarf = db.scarves.find(s => s.id === scarf_id);
  if (!scarf) {
    return res.status(404).json({ error: "Scarf not found" });
  }

  // Check if already purchased
  const owned = db.user_scarves.find(us => us.scarf_id === scarf_id);
  if (owned) {
    return res.status(400).json({ error: "You already own this scarf" });
  }

  // Check balance
  if (db.user.coin_balance < scarf.coin_cost) {
    return res.status(400).json({ error: "Insufficient coins" });
  }

  // Deduct bank
  db.user.coin_balance -= scarf.coin_cost;

  // Find next available slot position (up to 2, bottom, top)
  const currentlyEquipped = db.user_scarves.filter(us => us.is_equipped);
  let nextSlot = 1;
  const occupiedSlots = currentlyEquipped.map(us => us.slot_position);
  for (let s = 1; s <= 2; s++) {
    if (!occupiedSlots.includes(s)) {
      nextSlot = s;
      break;
    }
  }

  // Create new user scarf
  const isShivering = db.user.shiver_until && new Date(db.user.shiver_until).getTime() > Date.now();
  // Newly purchased is default equipped only if NOT shivering and slots are available
  const isEquippedDefault = !isShivering && currentlyEquipped.length < 2;

  const newUserScarf = {
    id: "us-" + Math.random().toString(36).substring(2, 9),
    user_id: db.user.id,
    scarf_id: scarf.id,
    purchased_at: new Date().toISOString(),
    is_equipped: isEquippedDefault,
    slot_position: isEquippedDefault ? (nextSlot as 1 | 2) : 0
  };

  db.user_scarves.push(newUserScarf);
  writeDb(db);

  res.json({
    success: true,
    user_scarf: newUserScarf,
    new_balance: db.user.coin_balance
  });
});

// Equip / Unequip Scarves (Toggle or specify active stack)
app.post("/api/shop/equip", (req, res) => {
  const { scarf_id, is_equipped } = req.body;
  const db = readDb();

  const userScarf = db.user_scarves.find(us => us.scarf_id === scarf_id);
  if (!userScarf) {
    return res.status(404).json({ error: "Scarf possession record not found" });
  }

  if (is_equipped) {
    // Check if shivering
    if (db.user.shiver_until && new Date(db.user.shiver_until).getTime() > Date.now()) {
      const msLeft = new Date(db.user.shiver_until).getTime() - Date.now();
      const mins = Math.floor(msLeft / 60000);
      const secs = Math.ceil((msLeft % 60000) / 1000);
      return res.status(400).json({ 
        error: `Raffi is shivering cold! You are not allowed to put scarves on for another ${mins}m ${secs}s.` 
      });
    }

    // We are equipping a scarf
    // Check if we already have 2 equipped
    const equipped = db.user_scarves.filter(us => us.is_equipped && us.id !== userScarf.id);
    if (equipped.length >= 2) {
      return res.status(400).json({ error: "Raffi's neck is full! Unequip a scarf first. (Max 2 equipped simultaneously)" });
    }

    // Find first empty slot (1 or 2)
    const occupiedSlots = equipped.map(us => us.slot_position);
    let targetSlot = 1;
    for (let s = 1; s <= 2; s++) {
      if (!occupiedSlots.includes(s)) {
        targetSlot = s;
        break;
      }
    }

    userScarf.is_equipped = true;
    userScarf.slot_position = targetSlot as 1 | 2;
  } else {
    // Unequip
    userScarf.is_equipped = false;
  }

  writeDb(db);
  res.json({
    success: true,
    user_scarves: db.user_scarves
  });
});

// Gemini API: Reality Check (Relatable reframes and Alternative items)
app.post("/api/reality-check", async (req, res) => {
  const { name, price_rm } = req.body;
  if (!name || !price_rm) {
    return res.status(400).json({ error: "Item name and price are required for reflection" });
  }

  const price = parseFloat(price_rm);

  // Relatable local Malaysian reframes as base
  const platesOfNasiLemak = Math.floor(price / 7.5);
  const cupsOfTehTarik = Math.floor(price / 3.0);
  const monthsOfSpotify = Math.floor(price / 15.9);
  const electricityBills = Math.floor(price / 120);

  const localReframes = [
    `${platesOfNasiLemak} plates of delicious Nasi Lemak (at RM7.50 each)`,
    `${cupsOfTehTarik} premium cups of frothy Teh Tarik (at RM3.00 each)`,
    monthsOfSpotify > 0 ? `${monthsOfSpotify} months of Spotify Premium subscription (at RM15.90/month)` : `${Math.round(price / 0.53)} days of micro-savings`,
    electricityBills > 0 ? `${electricityBills} typical monthly domestic electricity bills in Malaysia (RM120 avg)` : `${Math.round(price / 4.5)} GrabCar rides to local MRT stations`
  ];

  // Check if API token is running
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          }
        }
      });

      const prompt = `You are a helpful and supportive personal finance guide named Raffi (friendly giraffe).
Help the user perform a reality check on their impulse purchase decision.
Item name: "${name}"
Item price: RM ${price}

Respond strictly with a valid JSON document containing:
1. "costReframe": An array of 3 distinct, engaging, highly accurate everyday Malaysian equivalents of this RM ${price} price point (e.g. food plates of nasi lemak at RM7-8, cups of bubble tea/Milky tea, months of Netflix/Spotify subscriptions, number of weeks buying cheap local food, or electricity bills).
2. "alternatives": An array of exactly 3 cheaper, high-quality, smart alternatives to this item at lower price points. Each alternative must be a real or practical item, containing:
   - "name": string (descriptive name of the alternative item/action)
   - "price": number (the price in RM, which must be lower than RM ${price})
   - "description": string (one short sentence explaining why this is a smart, joyful substitute)

JSON schema example:
{
  "costReframe": ["45 plates of Nasi Lemak", "3 months of electricity"],
  "alternatives": [
    { "name": "Mechanical Keyboard Switch Kit", "price": 85, "description": "Lube and upgrade your existing keys instead of buying a whole new build." }
  ]
}
Return only JSON text. Keep descriptions warm, supportive, and grounded.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const resultText = response.text || "";
      const parsed = JSON.parse(resultText);

      if (parsed && Array.isArray(parsed.costReframe) && Array.isArray(parsed.alternatives)) {
        return res.json({
          costReframe: parsed.costReframe,
          alternatives: parsed.alternatives
        });
      }
    } catch (err) {
      console.error("Gemini model call failed, falling back to static reframing", err);
    }
  }

  // Static Fallback Generator (Clean, interactive, hyper-relatable)
  const defaultAlternatives = [
    {
      name: `High-quality pre-loved version of ${name}`,
      price: Math.round(price * 0.45),
      description: "Search local Malaysian marketplaces like Carousell for a lightly-used gem."
    },
    {
      name: `Sleek budget alternative`,
      price: Math.round(price * 0.20),
      description: "A highly rated entry-level substitute that does 90% of the tasks beautifully."
    },
    {
      name: `Rent or Borrow first`,
      price: 0,
      description: "Ask a friend or rent it for a fraction of the cost to see if you genuinely need it."
    }
  ];

  res.json({
    costReframe: localReframes.slice(0, 3),
    alternatives: defaultAlternatives
  });
});

// Vite Middleware & SPA serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Raffi full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
