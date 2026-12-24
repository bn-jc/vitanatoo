/** A stored Mozambican number as people write it: "84 123 4567". */
export function formatPhone(phone: string): string {
  return /^\d{9}$/.test(phone) ? `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5)}` : phone;
}
