export function validateName(name: string, isRequired = false): string | null {
  if (isRequired && !name.trim()) return "Este campo é obrigatório.";
  if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
  return null;
}

export function validateEmail(email: string, isRequired = false): string | null {
  if (isRequired && !email.trim()) return "Este campo é obrigatório.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return "Introduza um endereço de e-mail válido.";
  }
  return null;
}
