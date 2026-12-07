import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber/native';
import {
  BoxGeometry, Color, MeshStandardMaterial, Object3D,
  type Group, type InstancedMesh,
} from 'three';
import seed from '../../../docs/campus/eiu-osm-seed.json';
import type { Block } from '../campusData';
import { DEFAULT_FLOOR_HEIGHT_M } from '../geo';
import { getFloorLayout } from './floorLayouts';
import { polygonCentroid, type Ray } from './mapMath';

type Box = {
  at: [number, number, number];
  size: [number, number, number];
  color: string;
  yaw?: number;
};

const cube = new BoxGeometry(1, 1, 1);
const opaque = new MeshStandardMaterial({ roughness: 0.83 });
const glass = new MeshStandardMaterial({
  transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.34,
});
const palette = {
  plaster: '#f1ead9', trim: '#58635f', window: '#568f99', wood: '#bc8351',
  roof: '#a65c42', alternateRoof: '#647f83', paving: '#eee1c8',
  landscape: '#6d8e59', soil: '#a7966a', glass: '#a7d3db', highlight: '#fff0a7',
} as const;

function Boxes({ boxes, glazed = false }: { boxes: Box[]; glazed?: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  const count = boxes.length;
  useEffect(() => {
    const batch = ref.current;
    return () => batch?.dispose();
  }, [count]);
  useLayoutEffect(() => {
    const batch = ref.current;
    if (!batch) return;
    const transform = new Object3D();
    const color = new Color();
    boxes.forEach((box, i) => {
      transform.position.set(...box.at);
      transform.scale.set(...box.size);
      transform.rotation.y = box.yaw ?? 0;
      transform.updateMatrix();
      batch.setMatrixAt(i, transform.matrix);
      batch.setColorAt(i, color.set(box.color));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
    invalidate();
  }, [boxes, invalidate]);
  return boxes.length ? (
    <instancedMesh
      key={boxes.length}
      ref={ref}
      args={[cube, glazed ? glass : opaque, boxes.length]}
      dispose={null}
    />
  ) : null;
}

/** Facades follow campus footprints. Roof colors and planting are illustrative. */
export function CampusDistrict({ blocks, target }: { blocks: readonly Block[]; target: string | null }) {
  const boxes = useMemo(() => {
    const result: Box[] = [];
    for (const path of seed.walkways) {
      if (!['footway', 'service', 'pedestrian', 'path'].includes(path.type)) continue;
      for (let i = 1; i < path.lineXZ.length; i++) {
        const [x, z] = path.lineXZ[i - 1];
        const [nextX, nextZ] = path.lineXZ[i];
        const length = Math.hypot(nextX - x, nextZ - z);
        if (length < 0.4) continue;
        result.push({
          at: [(x + nextX) / 2, 0.15, -(z + nextZ) / 2],
          size: [length + 0.8, 0.12, path.type === 'service' ? 4.8 : 2.4],
          yaw: Math.atan2(nextZ - z, nextX - x),
          color: palette.paving,
        });
      }
    }
    blocks.forEach((block, i) => {
      const height = block.floors * DEFAULT_FLOOR_HEIGHT_M;
      const center = polygonCentroid(block.outline);
      for (let edge = 0; edge < block.outline.length; edge++) {
        const [x, z] = block.outline[edge];
        const [endX, endZ] = block.outline[(edge + 1) % block.outline.length];
        const length = Math.hypot(endX - x, endZ - z);
        if (length < 5) continue;
        const yaw = Math.atan2(endZ - z, endX - x);
        result.push({
          at: [(x + endX) / 2, height + 0.35, -(z + endZ) / 2],
          size: [length + 0.8, 0.9, 1.3],
          yaw, color: block.code === target ? palette.highlight : i % 3 ? palette.roof : palette.alternateRoof,
        });
        const windows = Math.min(16, Math.floor(length / 4));
        for (let j = 0; j < windows; j++) {
          const t = (j + 0.5) / windows;
          const px = x + (endX - x) * t;
          const pz = z + (endZ - z) * t;
          for (let floor = 0; floor < block.floors; floor++) {
            result.push({
              at: [px, floor * DEFAULT_FLOOR_HEIGHT_M + 2, -pz],
              size: [Math.min(3.7, length / windows * 0.76), 2.1, 0.65],
              yaw, color: floor === 0 ? palette.trim : palette.window,
            });
          }
          if (length > 24 && j % 4 === 0) {
            const radius = Math.hypot(px - center.x, pz - center.z) || 1;
            const tx = px + (px - center.x) * 3 / radius;
            const tz = pz + (pz - center.z) * 3 / radius;
            result.push(
              { at: [tx, 1.5, -tz], size: [0.5, 3, 0.5], color: palette.wood },
              { at: [tx, 3.6, -tz], size: [2.8, 2.7, 2.8], yaw: 0.4, color: palette.landscape },
            );
          }
        }
      }
    });
    return result;
  }, [blocks, target]);
  return <Boxes boxes={boxes} />;
}

export const CUTAWAY_WIDTH = 29;
export const CUTAWAY_DEPTH = 17;
export const CUTAWAY_STOREY = 11;
const ROOM_HEIGHT = 4.4;

export function pickCutawayFloor(ray: Ray, block: Block): number | null {
  if (ray.dir[1] >= -1e-6) return null;
  const center = polygonCentroid(block.outline);
  for (let floor = block.floors; floor >= 1; floor--) {
    for (const elevation of [4.8, 3.3, 1.8, 0.65]) {
      const t = ((floor - 1) * CUTAWAY_STOREY + elevation - ray.origin[1]) / ray.dir[1];
      if (t <= 0) continue;
      const x = ray.origin[0] + ray.dir[0] * t;
      const z = -(ray.origin[2] + ray.dir[2] * t);
      if (Math.abs(x - center.x) <= CUTAWAY_WIDTH / 2 &&
          Math.abs(z - center.z) <= CUTAWAY_DEPTH / 2) return floor;
    }
  }
  return null;
}

function makeStorey(block: Block, floor: number, target: string | null) {
  const boxes: Box[] = [];
  const windows: Box[] = [];
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
    boxes.push({ at: [x, y, z], size: [w, h, d], color });
  add(0, 0.25, 0, CUTAWAY_WIDTH, 0.5, CUTAWAY_DEPTH, palette.trim);
  add(0, 0.55, 0, CUTAWAY_WIDTH - 0.25, 0.13, CUTAWAY_DEPTH - 0.25, palette.plaster);
  add(0, 2.8, -8.35, 29, 4.4, 0.35, palette.plaster);

  const layout = getFloorLayout(block.code, floor);
  if (layout) {
    for (const room of layout.rooms) {
      const width = room.width / layout.width * CUTAWAY_WIDTH;
      const depth = room.depth / layout.depth * CUTAWAY_DEPTH;
      const x = (room.x + room.width / 2) / layout.width * CUTAWAY_WIDTH - CUTAWAY_WIDTH / 2;
      const z = (room.z + room.depth / 2) / layout.depth * CUTAWAY_DEPTH - CUTAWAY_DEPTH / 2;
      add(x, 0.66, z, width * 0.94, 0.12, depth * 0.9, room.code === target ? palette.highlight : '#d5b589');
      add(x - width / 2 + 0.14, 2.1, z, 0.26, 3, depth * 0.9, palette.wood);
      add(x, 1.15, z, width * 0.55, 0.8, Math.min(1.2, depth / 3), palette.trim);
    }
  } else {
    // Illustrative interiors for levels whose room geometry has not been traced.
    for (const x of [-10.6, -3.6, 3.5, 10.5]) {
      add(x, 0.67, -3.8, 6.6, 0.12, 7.5, '#d5b589');
      add(x - 3.35, 2.55, -4.8, 0.24, 3.8, 7.1, palette.wood);
      for (const row of [-6.2, -3.5]) {
        add(x, 1.3, row, 2.75, 0.18, 1.28, palette.wood);
        add(x, 0.93, row, 2.45, 0.58, 1, palette.plaster);
        add(x + 0.55, 0.88, row + 1.0, 0.55, 0.53, 0.5, palette.window);
      }
    }
  }
  for (let step = 0; step < 9; step++) {
    const height = 0.31 * (step + 1);
    add(11.3, 0.6 + height / 2, 5.9 - step * 0.44, 2.35, height, 0.52, '#b3a28a');
  }
  for (const x of [-13.9, -7, 0, 7, 13.9]) {
    add(x, 2.85, 8.15, 0.26, ROOM_HEIGHT, 0.26, palette.trim);
    add(x, 0.89, 5.9, 0.72, 0.55, 0.72, palette.wood);
    add(x, 1.45, 5.9, 0.82, 0.86, 0.76, palette.landscape);
    if (x === -13.9 || x === 7) {
      windows.push({ at: [x + 3.5, 2.85, 8.16], size: [6.6, ROOM_HEIGHT, 0.1], color: palette.glass });
    }
  }
  return { boxes, windows };
}

export function BuildingCutaway({ block, floor, target, reducedMotion }: {
  block: Block;
  floor: number | null;
  target: string | null;
  reducedMotion: boolean;
}) {
  const center = polygonCentroid(block.outline);
  const levels = useMemo(() => Array.from({ length: block.floors }, (_, i) => makeStorey(block, i + 1, target)), [block, target]);
  const groups = useRef<Array<Group | null>>([]);
  const elapsed = useRef(reducedMotion ? 1 : 0);
  const invalidate = useThree(state => state.invalidate);
  useFrame((_, delta) => {
    if (floor !== null || elapsed.current >= 1) return;
    elapsed.current = reducedMotion ? 1 : Math.min(1, elapsed.current + Math.min(delta, 0.05) / 0.42);
    const progress = 1 - (1 - elapsed.current) ** 3;
    groups.current.forEach((group, i) => {
      if (group) group.position.y = i * (4.8 + (CUTAWAY_STOREY - 4.8) * progress);
    });
    if (elapsed.current < 1) invalidate();
  });
  return (
    <group position={[center.x, 0, -center.z]}>
      <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[19, 12, 1]}>
        <circleGeometry args={[1, 36]} />
        <meshBasicMaterial color="#9a8c73" transparent opacity={0.24} depthWrite={false} />
      </mesh>
      {levels.map((level, i) => floor !== null && floor !== i + 1 ? null : (
        <group key={i} ref={group => { groups.current[i] = group; }}
          position={[0, floor === null ? i * (elapsed.current >= 1 ? CUTAWAY_STOREY : 4.8) : 0, 0]}>
          <Boxes boxes={level.boxes} />
          <Boxes boxes={level.windows} glazed />
        </group>
      ))}
      {floor === null ? (
        <mesh position={[0, (block.floors - 1) * CUTAWAY_STOREY + 5.3, 0]}>
          <boxGeometry args={[30, 0.42, 17.8]} />
          <meshStandardMaterial color={palette.wood} roughness={0.8} />
        </mesh>
      ) : null}
    </group>
  );
}
