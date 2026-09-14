export interface User {
  id?: string;
  phone: string;
  name: string | null;
  email?: string | null;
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
