export function validateName(name: string, isRequired = false): string | null {
  if (isRequired && !name.trim()) return "Este campo é obrigatório.";
  if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
  return null;
}

export function validateDate(dateStr: string): string | null {
  if (!dateStr) return "A data é obrigatória.";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(dateStr);
  if (eventDate < today) {
    return "A data do evento não pode ser no passado.";
  }
  return null;
}
