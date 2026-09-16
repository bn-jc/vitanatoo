/**
 * Sanitizes a string value to prevent stored and reflected XSS.
 * This function recursively strips nested HTML tags, removes event listeners
 * (e.g., onload, onerror), and strips scripting protocols (e.g., javascript:).
 *
 * It does NOT HTML-entity-encode the result (no &amp;/&lt;/&gt;/&quot;).
 * Every place this app renders stored strings does so through React (JSX
 * text/attributes, which auto-escapes on output) — there is no raw
 * `dangerouslySetInnerHTML` interpolation of user-controlled invitation/guest
 * data anywhere in the codebase. Entity-encoding at storage time instead of
 * at the point of raw-HTML output is not idempotent (re-saving an
 * already-encoded value like "Tom &amp; Jerry" turned "&" into "&amp;" again,
 * producing "Tom &amp;amp; Jerry" on every subsequent save) and also broke
 * round-tripping into edit forms, which display the raw stored string.
 */
export function sanitizeString(val: string): string {
  if (typeof val !== 'string') return val;

  let cleaned = val;
  let previous = "";

  // 0. Decode HTML entities back to plain characters, repeatedly, so any
  // value that was corrupted by a previous version of this function (which
  // used to encode "&" -> "&amp;" on every save, compounding on re-saves
  // into "&amp;amp;", "&amp;amp;amp;", etc.) self-heals the next time it's
  // saved, even if the field itself isn't touched by the user.
  const namedEntities: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  };
  do {
    previous = cleaned;
    cleaned = cleaned.replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-fA-F]+);/g, (match, entity) => {
      if (entity in namedEntities) return namedEntities[entity];
      if (entity[0] === '#') {
        const code = entity[1] === 'x' || entity[1] === 'X'
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
        return Number.isNaN(code) ? match : String.fromCodePoint(code);
      }
      return match;
    });
  } while (cleaned !== previous);

  // 1. Recursively strip HTML/Script tags to prevent nested bypasses (e.g., <scr<iframe>ipt>)
  do {
    previous = cleaned;
    cleaned = cleaned.replace(/<[^>]*>/g, '');
  } while (cleaned !== previous);

  // 2. Strip event handler attributes (e.g., onload=, onerror=, onclick=)
  cleaned = cleaned.replace(/on\w+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '');

  // 3. Strip dangerous javascript, vbscript, and data protocols
  cleaned = cleaned.replace(/(javascript|vbscript|data):/gi, '');

  return cleaned.trim();
}

/**
 * Recursively sanitizes all string values within an object structure.
 */
export function sanitizeObject<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  
  if (typeof obj === 'string') {
    return sanitizeString(obj) as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item)) as unknown as T;
  }

  if (typeof obj === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cleaned[key] = sanitizeObject(obj[key]);
      }
    }
    return cleaned as unknown as T;
  }
  
  return obj;
}
