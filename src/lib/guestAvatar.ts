export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function getNameHue(name: string): number {
  return name.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
}
