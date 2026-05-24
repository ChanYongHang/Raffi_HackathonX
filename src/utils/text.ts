/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Removes all emojis and flags from a string to comply with the strict emoji-free directive.
 */
export function stripEmojis(text: string | null | undefined): string {
  if (!text) return "";
  
  // Regular expression matching a wide range of Unicode emojis and extra symbols
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{27BF}]|[\u{1F1E6}-\u{1F1FF}]{2}|[\u{1F900}-\u{1F9FF}]|[\u{1F3FB}-\u{1F3FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
  
  return text.replace(emojiRegex, "").trim();
}
