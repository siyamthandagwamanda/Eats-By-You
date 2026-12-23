
export function formatRand(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(cents));
  const rands = Math.floor(absolute / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const remainder = (absolute % 100).toString().padStart(2, '0');
  return `${sign}R ${rands}.${remainder}`;
}


export function formatAddOn(cents: number): string {
  return cents > 0 ? `+${formatRand(cents)}` : '';
}