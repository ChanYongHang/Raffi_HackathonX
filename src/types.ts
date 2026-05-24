/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  coin_balance: number;
  shiver_until?: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
}

export type ItemStatus = 'pending' | 'dropped' | 'purchased' | 'admitted' | 'alternative' | 'no_longer_interested';

export interface Item {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  price_rm: number;
  cool_off_days: number;
  created_at: string; // ISO String
  deadline: string; // ISO String
  status: ItemStatus;
  alternative_price_rm?: number;
}

export interface Scarf {
  id: string;
  name: string;
  coin_cost: number;
  image_url: string;
  color: string; // fallback color for rendering SVG scarf
  pattern: 'plain' | 'hearts' | 'dots'; // fallback pattern
}

export interface UserScarf {
  id: string;
  user_id: string;
  scarf_id: string;
  purchased_at: string; // ISO String
  is_equipped: boolean;
  slot_position: 1 | 2 | 3; // 1: bottom, 2: middle, 3: top
}

export interface RealityCheckResponse {
  costReframe: string[];
  alternatives: {
    name: string;
    price: number;
    description: string;
  }[];
}
