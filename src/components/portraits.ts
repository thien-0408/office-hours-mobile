export const PORTRAIT_IMAGES: readonly number[] = [
  require('../../assets/portraits/portrait-01.jpg'),
  require('../../assets/portraits/portrait-02.jpg'),
  require('../../assets/portraits/portrait-03.jpg'),
  require('../../assets/portraits/portrait-04.jpg'),
  require('../../assets/portraits/portrait-05.jpg'),
  require('../../assets/portraits/portrait-06.jpg'),
  require('../../assets/portraits/portrait-07.jpg'),
  require('../../assets/portraits/portrait-08.jpg'),
  require('../../assets/portraits/portrait-09.jpg'),
];

/** Keep fallback portraits consistent across screens for the same user ID. */
export function portraitFor(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 2147483647;
  }
  return PORTRAIT_IMAGES[hash % PORTRAIT_IMAGES.length];
}
