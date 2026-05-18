/**
 * Sanitizes a string value to prevent SQL injection patterns and script injection (XSS).
 */
export function sanitizeString(val: string): string {
  if (typeof val !== 'string') return val;
  
  let clean = val;
  
  // Remove HTML / Script tags to prevent XSS
  clean = clean.replace(/<[^>]*>/g, '');
  
  // Neutralize common SQL Injection comment characters and statement terminators
  // that are typically used to break out of queries
  clean = clean.replace(/--/g, '—'); // replace double dash with em dash
  clean = clean.replace(/\/\*/g, ''); // strip block comment start
  clean = clean.replace(/\*\//g, ''); // strip block comment end
  
  return clean.trim();
}

/**
 * Recursively sanitizes all string values within an object.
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
