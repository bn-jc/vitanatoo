/**
 * Sanitizes a string value to prevent XSS by stripping HTML/script tags.
 * SQL injection is not a concern here — all DB queries use Prisma's
 * parameterised queries which handle escaping automatically.
 */
export function sanitizeString(val: string): string {
  if (typeof val !== 'string') return val;
  // Remove HTML / Script tags to prevent stored XSS
  return val.replace(/<[^>]*>/g, '').trim();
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
