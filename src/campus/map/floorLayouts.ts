type Area = {
  x: number;
  z: number;
  width: number;
  depth: number;
  code: string;
};

// Schematic offsets transcribed from SO DO PHONG B11-T2.pdf (18.02.2025).
// These are in the drawing's local axes, independent of the campus GPS coordinates.
export const block11Floor2 = {
  width: 143,
  depth: 40.5,
  rooms: [
    { code: '204.B11', x: 13, z: 0, width: 54, depth: 8.5 },
    { code: '202.B11', x: 71, z: 0, width: 54, depth: 8.5 },
    ...[
      [217, 13, 18], [215, 31, 9], [213, 40, 9], [211, 49, 9],
      [209, 58, 9], [207, 71, 9], [205, 80, 9], [203, 89, 27], [201, 116, 9],
    ].map(([room, x, width]): Area => ({
      code: `${room}.B11`, x, z: 29.5, width, depth: 11,
    })),
  ] satisfies Area[],
  core: [
    { code: 'Thang bộ', x: 67, z: 0, width: 4, depth: 8.5 },
    { code: 'Thang bộ', x: 67, z: 29.5, width: 4, depth: 11 },
    { code: 'Thang máy', x: 71.5, z: 17, width: 4, depth: 4 },
  ] satisfies Area[],
};

export function getFloorLayout(block: string, floor: number) {
  return block === 'B11' && floor === 2 ? block11Floor2 : null;
}

export function floorDisplayName(floor: number): string {
  return floor === 1 ? 'Tầng 1 (trệt)' : `Tầng ${floor}`;
}

export function hasSchematicInterior(block: string): boolean {
  return ['B8', 'B9', 'B10', 'B11'].includes(block);
}
