export interface User {
  id?: string;
  phone: string;
  name: string | null;
  role?: string;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch {
    return null;
  }
}

/**
 * Step 1 of login: sends an OTP to the given phone number.
 * Returns { pendingVerification: true } on success.
 * Returns { notFound: true } if the phone is not registered — so the UI
 * can offer to create an account instead.
 */
export async function authenticate(
  phone: string
): Promise<{ pendingVerification?: boolean; notFound?: boolean; waitSeconds?: number; error?: string }> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error, notFound: data.notFound, waitSeconds: data.waitSeconds };
    return { pendingVerification: true };
  } catch {
    return { error: "Erro de conexão" };
  }
}

/**
 * Step 1 of signup: creates a new user and sends an OTP.
 * Returns { pendingVerification: true } on success.
 */
export async function signup(user: {
  phone: string;
  name?: string;
}): Promise<{ pendingVerification?: boolean; error?: string }> {
  try {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error };
    return { pendingVerification: true };
  } catch {
    return { error: "Erro de conexão" };
  }
}

/**
 * Step 2 of both flows: verifies the OTP code.
 * On success, the server sets the session cookie and returns the user.
 */
export async function verifyOtp(
  phone: string,
  code: string
): Promise<{
  user?: User;
  error?: string;
  attemptsRemaining?: number;
  lockedMinutes?: number;
  waitSeconds?: number;
}> {
  try {
    const res = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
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
