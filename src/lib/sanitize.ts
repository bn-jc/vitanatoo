/**
 * Sanitizes a string value to prevent stored and reflected XSS.
 * This function recursively strips nested HTML tags, removes event listeners
 * (e.g., onload, onerror), strips scripting protocols (e.g., javascript:),
 * and escapes leftover brackets and special HTML characters into safe entities.
 */
export function sanitizeString(val: string): string {
  if (typeof val !== 'string') return val;

  let cleaned = val;

  // 1. Recursively strip HTML/Script tags to prevent nested bypasses (e.g., <scr<iframe>ipt>)
  let previous = "";
  do {
    previous = cleaned;
    cleaned = cleaned.replace(/<[^>]*>/g, '');
  } while (cleaned !== previous);

  // 2. Strip event handler attributes (e.g., onload=, onerror=, onclick=)
  cleaned = cleaned.replace(/on\w+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '');

  // 3. Strip dangerous javascript, vbscript, and data protocols
  cleaned = cleaned.replace(/(javascript|vbscript|data):/gi, '');

  // 4. Escape ampersands first (must be before other escapes to avoid double-encoding)
  cleaned = cleaned.replace(/&/g, '&amp;');

  // 5. Escape raw angle brackets to prevent any browser parsing breakout
  cleaned = cleaned.replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // 6. Escape double quotes (for attribute context safety)
  cleaned = cleaned.replace(/"/g, '&quot;');

  return cleaned.trim();
}

/**
 * Recursively sanitizes all string values within an object structure.
 */
export function sanitizeObject<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeString(obj) as any;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item)) as any;
  }
  
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cleaned[key] = sanitizeObject(obj[key]);
      }
    }
    return cleaned;
  }
  
  return obj;
}
