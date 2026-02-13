export function randomPlayerName(): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `Player-${n}`;
}

export function uuidLike(): string {
  // Good enough for this use-case (client-only session id)
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

export function clampName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.slice(0, 40);
}
