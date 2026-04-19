export function getCatFrameNameByColor(catColor: string, state: string): string {
  return `${catColor}_cat_${state.toLowerCase()}.png`;
}

export function getShelfFrameNameByColor(shelfColor: string): string {
  return `shelve_${shelfColor}.png`;
}