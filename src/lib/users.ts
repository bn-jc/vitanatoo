import { posthog } from "@/lib/posthog-client";
import type { PaymentAccounts } from "@/lib/payment-accounts";
import type { PlanInfo } from "@/lib/plans";

export interface User {
  id?: string;
  phone: string;
  name: string | null;
  email?: string | null;
  /** An admin account logged in as itself (src/lib/admin-auth.ts). */
  isAdmin?: boolean;
  /** An admin who opened this customer's account to help (src/lib/admin-acting.ts). */
  actingAdmin?: { name: string | null; phone: string };
  /** The account's own plan on the shared app, from before each event had its own (null: none); absent where there are no plans (src/lib/plan-limits.ts). */
  plan?: PlanInfo | null;
  /** Where to send the money for a plan, for an account with something unpaid, when it's set. */
  payTo?: PaymentAccounts;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    const data = await res.json();
    const user: User | null = data.user ? { ...data.user, isAdmin: data.isAdmin, actingAdmin: data.actingAdmin, ...(data.plan !== undefined ? { plan: data.plan } : {}), ...(data.payTo ? { payTo: data.payTo } : {}) } : null;

    // Identifies the owner's own dashboard sessions so they're distinguishable
    // from anonymous guest traffic in replay/analytics — no guest PII involved,
    // this is the app's one owner account. No-ops if PostHog isn't configured.
    if (user?.id && posthog.__loaded && posthog.get_distinct_id() !== user.id) {
      posthog.identify(user.id, { name: user.name });
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Logs in a user with their phone number and password.
 * Returns the user object on success.
 */
export async function authenticate(
  phone: string,
  password?: string
): Promise<{ user?: User; notFound?: boolean; error?: string }> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error, notFound: data.notFound };
    return { user: data.user };
  } catch {
    return { error: "Erro de conexão" };
  }
}

/**
 * Sends a password reset OTP code, by email, for the account with the given
 * phone number.
 */
export async function sendResetOtp(
  phone: string
): Promise<{ success?: boolean; maskedEmail?: string; waitSeconds?: number; error?: string }> {
  try {
    const res = await fetch("/api/auth/reset-password/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error, waitSeconds: data.waitSeconds };
    return { success: true, maskedEmail: data.maskedEmail };
  } catch {
    return { error: "Erro de conexão" };
  }
}

/**
 * Verifies the password reset OTP code and sets the new password.
 * On success, logs the user in and returns the user object.
 */
export async function resetPassword(
  phone: string,
  code: string,
  newPassword?: string
): Promise<{
  user?: User;
  error?: string;
  attemptsRemaining?: number;
  lockedMinutes?: number;
}> {
  try {
    const res = await fetch("/api/auth/reset-password/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        error: data.error,
        attemptsRemaining: data.attemptsRemaining,
        lockedMinutes: data.lockedMinutes,
      };
    }
    return { user: data.user };
  } catch {
    return { error: "Erro de conexão" };
  }
}



export async function logoutUser(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
  if (typeof window !== "undefined") {
    localStorage.removeItem("user_phone");
  }
  if (posthog.__loaded) posthog.reset();
}

export async function saveUser(user: User): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch {
    return null;
  }
}

/** Changes the logged-in owner's password. Resolves to an error message, or null on success. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error || "Não foi possível mudar a palavra-passe.";
  } catch {
    return "Sem ligação. Verifique a internet e tente novamente.";
  }
}
