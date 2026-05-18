export interface User {
  id?: string;
  phone: string;
  name: string | null;
  role?: string;
  password?: string;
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

export async function authenticate(phone: string, password?: string): Promise<{ user?: User; error?: string }> {
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password })
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error || "Credenciais inválidas" };
    return { user: data.user };
  } catch {
    return { error: "Erro de conexão" };
  }
}

export async function signup(user: Partial<User>): Promise<{ user?: User; error?: string }> {
  try {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user)
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error || "Erro ao criar conta" };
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
      body: JSON.stringify(user)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user;
  } catch {
    return null;
  }
}
