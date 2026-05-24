/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Resolves relative API paths to safe, fully-qualified absolute URLs.
 * This is crucial in sandboxed iframe environments (such as Safari/WebKit)
 * or when the DOM's base URI is restricted or empty (e.g. within interactive blocks),
 * which would otherwise trigger "DOMException: The string did not match the expected pattern."
 */
export function getAbsoluteUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  
  // Format slug cleanly with a leading slash
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  try {
    // Attempt parsing from window's complete location href directly
    if (typeof window !== "undefined" && window.location && window.location.href) {
      const url = new URL(window.location.href);
      if (url.protocol && url.protocol.startsWith("http")) {
        return `${url.protocol}//${url.host}${cleanPath}`;
      }
    }
  } catch {
    // Failover if URL constructor or window.location parsing fails
  }

  // Fallback to origin or components
  if (typeof window !== "undefined" && window.location) {
    const origin = window.location.origin;
    if (origin && origin !== "null" && origin !== "about:srcdoc") {
      return `${origin}${cleanPath}`;
    }
    const protocol = window.location.protocol;
    const host = window.location.host;
    if (protocol && protocol.startsWith("http") && host) {
      return `${protocol}//${host}${cleanPath}`;
    }
  }

  return cleanPath;
}

/**
 * Perform custom fetch targeting the absolute API endpoint with timeout and offline protection.
 */
export async function safeFetch(path: string, options?: RequestInit): Promise<Response> {
  const url = getAbsoluteUrl(path);

  // Default timeout of 10 seconds to fail-fast rather than hung indefinite states
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: options?.signal || controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}
