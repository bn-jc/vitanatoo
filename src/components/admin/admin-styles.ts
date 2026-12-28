/** What /admin's pieces share. Its one filled button is solid, like the confirmation dialogs', not the dashboard's gradient. */
export const muted = { fontSize: "0.85rem", color: "hsl(var(--fg2))" } as const;
export const problemStyle = { color: "hsl(var(--error))", fontSize: "0.85rem", margin: 0, fontWeight: 500 } as const;
export const warnStyle = { color: "hsl(var(--warn))", fontSize: "0.85rem", margin: 0, fontWeight: 500 } as const;
export const doneStyle = { color: "hsl(var(--ok))", fontSize: "0.85rem", margin: 0, fontWeight: 500 } as const;
export const primaryButton = { color: "white", background: "hsl(var(--p-fill))", boxShadow: "none" } as const;
/** A small button that's still 44px to tap, and only as wide as its words. */
export const rowButton = { width: "auto", minHeight: 44 } as const;
/** A page's own title, and a section's. */
export const pageTitle = { fontSize: "1.6rem", fontWeight: 700, margin: 0 } as const;
export const sectionTitle = { fontSize: "1.1rem", fontWeight: 700, margin: 0 } as const;
/** One part of an open customer, under its own heading. */
export const partHeading = { fontSize: "0.85rem", fontWeight: 700, margin: 0 } as const;
/** Read out, never seen. */
export const srOnly = { position: "absolute", width: 1, height: 1, margin: 0, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" } as const;
