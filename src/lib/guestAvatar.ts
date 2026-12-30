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

/** The circle behind a guest's initials: a colour of their own, dark enough for white letters (4.7:1 at the least) whatever the hue. */
export const avatarColour = (name: string): string => `hsl(${getNameHue(name)} 45% 32%)`;
