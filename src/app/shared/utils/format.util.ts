export function formatPct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

export function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
