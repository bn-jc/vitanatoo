/**
 * When the dashboard suggests something (IdeasCard): one idea per sitting,
 * then a rest of a few days, never the same number, so it never turns into
 * nagging. Kept in this browser, per invitation.
 */
import { essentialIdeas, invitationIdeas, suggestedIdeas, type Idea } from "@/lib/invitation-ideas";
import type { Invitation } from "@/lib/invitations";
import type { InstanceMode } from "@/lib/instance-mode";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** The same idea stays while they come and go between pages. */
export const SITTING = 45 * MINUTE;
export const REST_MIN = DAY;
export const REST_MAX = 4 * DAY;
/** An idea they have just been told of elsewhere isn't suggested again before this. */
export const HOLD = 3 * DAY;
/** Picked at random among this many of the most useful ones. */
const AMONG = 3;

export interface IdeaTiming {
  /** The one showing, until `until`; the next comes from `next` on. */
  current?: string;
  until?: number;
  next?: number;
  /** Just mentioned elsewhere: not before `heldUntil`. */
  held?: string[];
  heldUntil?: number;
  /** How often each was shown: the least seen come first. */
  seen: Record<string, number>;
  /** "Não sugerir". */
  putAside: string[];
}

const EMPTY: IdeaTiming = { seen: {}, putAside: [] };

/** The idea to show now, if any, and what to remember. */
export function ideaForNow(timing: IdeaTiming, ideas: Idea[], now: number, random: () => number = Math.random): { idea: Idea | null; timing: IdeaTiming } {
  const held = timing.heldUntil !== undefined && now < timing.heldUntil ? timing.held ?? [] : [];
  const open = suggestedIdeas(ideas, [...timing.putAside, ...held]);
  if (timing.next !== undefined && now < timing.next) {
    const showing = timing.until !== undefined && now < timing.until ? open.find((i) => i.id === timing.current) : undefined;
    return { idea: showing ?? null, timing };
  }
  const seen = (idea: Idea) => timing.seen[idea.id] ?? 0;
  const least = Math.min(...open.map(seen));
  const among = open.filter((idea) => seen(idea) === least).slice(0, AMONG);
  if (among.length === 0) return { idea: null, timing };
  const idea = among[Math.min(among.length - 1, Math.floor(random() * among.length))];
  const until = now + SITTING;
  return {
    idea,
    timing: { ...timing, current: idea.id, until, next: until + REST_MIN + random() * (REST_MAX - REST_MIN), seen: { ...timing.seen, [idea.id]: seen(idea) + 1 } },
  };
}

const storageKey = (invitationId: string) => `vitana.ideas.${invitationId}`;

export function readIdeaTiming(invitationId: string): IdeaTiming {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(invitationId)) ?? "null") as Partial<IdeaTiming> | null;
    return { ...EMPTY, ...saved };
  } catch {
    return EMPTY;
  }
}

/** What putting the essentials (`essentialIdeas()`) aside is remembered as. */
export const ESSENTIALS_ASIDE = "essentials";

/** The essentials to recommend now: none once they've been put aside. */
export function recommendedEssentials(inv: Invitation, mode: InstanceMode, ideas = invitationIdeas(inv, [], mode)): Idea[] {
  return readIdeaTiming(inv.id).putAside.includes(ESSENTIALS_ASIDE) ? [] : essentialIdeas(inv, ideas);
}

/** The page of a just-created invitation has just said these. */
export function holdIdeas(invitationId: string, held: string[], now: number) {
  saveIdeaTiming(invitationId, { ...readIdeaTiming(invitationId), held, heldUntil: now + HOLD });
}

export function saveIdeaTiming(invitationId: string, timing: IdeaTiming) {
  try {
    localStorage.setItem(storageKey(invitationId), JSON.stringify(timing));
  } catch {
    // Storage is off: only for this visit.
  }
}
