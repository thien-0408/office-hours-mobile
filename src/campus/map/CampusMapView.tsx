import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useRotationGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import { LocateFixed, Minus, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas } from '@react-three/fiber/native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { IconButton } from '../../components';
import { fonts } from '../../theme';
import { campus } from '../campusData';
import type { Block, XZ } from '../campusData';
import { createCameraStore, type CameraStore } from './cameraStore';
import { CampusScene, MAP_COLORS, type MapMarker } from './CampusScene';
import { pickCutawayFloor } from './CampusArchitecture';
import {
  CAMERA_FOV_DEG,
  CAMERA_PITCH,
  blockHeight,
  boundsOf,
  expandedFloorHeights,
  pickBlock,
  polygonCentroid,
  projectToScreen,
  screenToRay,
  type CameraState,
} from './mapMath';

export type CampusMapViewProps = {
  blocks?: readonly Block[];
  boundary?: readonly XZ[];
  targetBlock?: string | null;
  targetFloor?: number | null;
  targetPoint?: { x: number; z: number } | null;
  targetRoomCode?: string | null;
  architecture?: boolean;
  inspectionFloor?: number | null;
  onFloorPress?: (floor: number) => void;
  selectedBlock?: string | null;
  expandedBlock?: string | null;
  markers?: readonly MapMarker[];
  /** Camera centre; changing it re-centres the map. Defaults to the campus centre. */
  focus?: CameraFocus | null;
  /** Called with the tapped block, or null when the ground is tapped. */
  onBlockPress?: (block: Block | null) => void;
  onLocate?: () => void;
  /** "+ / −" and recenter buttons (fallback for gestures). Default true. */
  showControls?: boolean;
  /** Extra top offset (px) for the controls, below the screen's own header. */
  controlsTop?: number;
};

export type CameraFocus = {
  x: number;
  z: number;
  distance?: number;
  altitude?: number;
  yaw?: number;
  pitch?: number;
};

const DEFAULT_DISTANCE = 340;
const TAP_MAX_DISTANCE = 12;
const DOUBLE_TAP_DELAY_MS = 120;
const FOCUS_DURATION_MS = 240;
const BUTTON_ZOOM = 1.5;
const DOUBLE_TAP_ZOOM = 2;

type LabelPositions = Readonly<Record<string, { x: number; y: number }>>;

function labelText(block: Block): string {
  return block.code === 'CANTEEN' ? 'Căn tin' : block.code;
}

function BlockLabel({
  code,
  label,
  positions,
  hot,
  architectural,
}: {
  code: string;
  label: string;
  positions: SharedValue<LabelPositions>;
  hot: boolean;
  architectural: boolean;
}) {
  const position = useAnimatedStyle(() => {
    const point = positions.value[code];
    return {
      opacity: point ? 1 : 0,
      transform: [
        { translateX: point ? point.x - (architectural ? 22 : 40) : 0 },
        { translateY: point ? point.y - 8 : 0 },
      ],
    };
  });
  return (
    <Animated.Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        styles.label,
        hot && styles.labelHot,
        architectural && styles.architectureLabel,
        position,
      ]}
      numberOfLines={1}
    >
      {label}
    </Animated.Text>
  );
}

/**
 * 2D block codes pinned to the 3D roofs. Subscribes to the camera store and
 * re-projects once per animation frame. Shared transforms move the labels
 * without reconciling the React tree or changing native layout on each pan.
 */
function BlockLabels({
  blocks,
  camera,
  width,
  height,
  targetBlock,
  selectedBlock,
  expandedBlock,
  architectural,
}: {
  blocks: readonly Block[];
  camera: CameraStore;
  width: number;
  height: number;
  targetBlock: string | null;
  selectedBlock: string | null;
  expandedBlock: string | null;
  architectural: boolean;
}) {
  const anchors = useMemo(
    () =>
      blocks.map(b => {
        const c = polygonCentroid(b.outline);
        return {
          code: b.code,
          text: labelText(b),
          x: c.x,
          z: c.z,
          y: b.code === expandedBlock ? expandedFloorHeights(b)[0] : blockHeight(b.floors),
        };
      }),
    [blocks, expandedBlock],
  );
  const positions = useSharedValue<LabelPositions>({});

  useEffect(() => {
    let frame: number | null = null;
    const compute = () => {
      frame = null;
      const s = camera.get();
      const out: Record<string, { x: number; y: number }> = {};
      for (const a of anchors) {
        const p = projectToScreen(a.x, a.z, a.y, width, height, s);
        if (
          !p ||
          p.x < -40 ||
          p.x > width + 40 ||
          p.y < -20 ||
          p.y > height + 20
        ) {
          continue;
        }
        out[a.code] = { x: p.x, y: p.y };
      }
      positions.value = out;
    };
    const schedule = () => {
      if (frame == null) {
        frame = requestAnimationFrame(compute);
      }
    };
    compute();
    const unsub = camera.subscribe(schedule);
    return () => {
      unsub();
      if (frame != null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [anchors, camera, positions, width, height]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {anchors.map(anchor => (
        <BlockLabel
          key={anchor.code}
          code={anchor.code}
          label={anchor.text}
          positions={positions}
          hot={anchor.code === targetBlock || anchor.code === selectedBlock}
          architectural={architectural}
        />
      ))}
    </View>
  );
}

/**
 * Full-size 3D map: one r3f Canvas (frameloop="demand") plus pan / pinch /
 * rotate / tap gestures that drive a CameraStore.
 * The GestureDetector wraps a transparent overlay that sits above the canvas,
 * so touches never depend on the GL view's own touch handling.
 * Never put a BlurView over this canvas (STYLE-MOCHY 4.1).
 */
export function CampusMapView({
  blocks = campus.blocks,
  boundary = campus.boundary,
  targetBlock = null,
  targetFloor = null,
  targetPoint = null,
  targetRoomCode = null,
  architecture = false,
  inspectionFloor = null,
  onFloorPress,
  selectedBlock = null,
  expandedBlock = null,
  markers = [],
  focus = null,
  onBlockPress,
  onLocate,
  showControls = true,
  controlsTop = 64,
}: CampusMapViewProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const size = useRef({ width: 1, height: 1 });
  const [viewSize, setViewSize] = useState({ width: 1, height: 1 });
  const bounds = useMemo(() => boundsOf(boundary), [boundary]);
  const centre = useMemo(() => polygonCentroid(boundary), [boundary]);
  const camera = useMemo(() => {
    const initial: CameraState = {
      x: focus?.x ?? centre.x,
      z: focus?.z ?? centre.z,
      yaw: focus?.yaw ?? 0,
      distance: focus?.distance ?? DEFAULT_DISTANCE,
      altitude: focus?.altitude ?? 0,
      ...(focus?.pitch !== undefined ? { pitch: focus.pitch } : {}),
    };
    return createCameraStore(initial, bounds);
    // Created once per boundary; `focus` changes go through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundary, bounds]);

  const focusX = focus?.x;
  const focusZ = focus?.z;
  const focusDistance = focus?.distance;
  const focusAltitude = focus?.altitude;
  const focusYaw = focus?.yaw;
  const focusPitch = focus?.pitch;
  const focusFrame = useRef<number | null>(null);
  const stopFocus = useCallback(() => {
    if (focusFrame.current !== null) {
      cancelAnimationFrame(focusFrame.current);
      focusFrame.current = null;
    }
  }, []);
  useEffect(() => {
    if (focusX == null || focusZ == null) {
      return;
    }
    const from = camera.get();
    const distance = focusDistance ?? from.distance;
    const altitude = focusAltitude ?? 0;
    const yaw = focusYaw ?? from.yaw;
    const pitch = focusPitch ?? CAMERA_PITCH;
    if (reducedMotion || focusDistance == null) {
      camera.set({ ...from, x: focusX, z: focusZ, distance, altitude, yaw, pitch });
      return;
    }
    let startedAt: number | undefined;
    const advance = (time: number) => {
      startedAt ??= time;
      const t = Math.min(1, (time - startedAt) / FOCUS_DURATION_MS);
      const eased = 1 - (1 - t) ** 3;
      camera.set({
        ...from,
        x: from.x + (focusX - from.x) * eased,
        z: from.z + (focusZ - from.z) * eased,
        distance: from.distance + (distance - from.distance) * eased,
        altitude: (from.altitude ?? 0) + (altitude - (from.altitude ?? 0)) * eased,
        yaw: from.yaw + (yaw - from.yaw) * eased,
        pitch: (from.pitch ?? CAMERA_PITCH) + (pitch - (from.pitch ?? CAMERA_PITCH)) * eased,
      });
      focusFrame.current = t < 1 ? requestAnimationFrame(advance) : null;
    };
    focusFrame.current = requestAnimationFrame(advance);
    return stopFocus;
  }, [camera, focusAltitude, focusDistance, focusPitch, focusX, focusYaw, focusZ, reducedMotion, stopFocus]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    size.current = { width, height };
    setViewSize({ width, height });
  }, []);

  const pressRef = useRef(onBlockPress);
  pressRef.current = onBlockPress;
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  // Gesture callbacks run on the JS thread (runOnJS) and only touch the
  // plain-JS camera store. Each handler derives its delta from the absolute
  // translation / scale / rotation, so a missing "change" field cannot poison
  // the camera (the store also rejects non-finite states).
  const lastPan = useRef({ x: 0, y: 0 });
  const lastPinch = useRef<{ scale: number; fx: number | null; fy: number }>({
    scale: 1,
    fx: null,
    fy: 0,
  });
  const lastRotation = useRef(0);

  const pan = usePanGesture({
    runOnJS: true,
    minPointers: 1,
    maxPointers: 1,
    minDistance: 4,
    onBegin: () => {
      lastPan.current = { x: 0, y: 0 };
    },
    onUpdate: e => {
      stopFocus();
      const dx = e.translationX - lastPan.current.x;
      const dy = e.translationY - lastPan.current.y;
      lastPan.current = { x: e.translationX, y: e.translationY };
      camera.pan(dx, dy, size.current.height);
    },
    onFinalize: () => {
      lastPan.current = { x: 0, y: 0 };
    },
  });
  const pinch = usePinchGesture({
    runOnJS: true,
    onBegin: () => {
      lastPinch.current = { scale: 1, fx: null, fy: 0 };
    },
    onUpdate: e => {
      stopFocus();
      const prev = lastPinch.current;
      const factor = e.scale / prev.scale;
      const { width, height } = size.current;
      camera.zoomAt(factor, e.focalX, e.focalY, width, height);
      if (prev.fx != null) {
        // Two-finger drag moves the map too.
        camera.pan(e.focalX - prev.fx, e.focalY - prev.fy, height);
      }
      lastPinch.current = { scale: e.scale, fx: e.focalX, fy: e.focalY };
    },
    onFinalize: () => {
      lastPinch.current = { scale: 1, fx: null, fy: 0 };
    },
  });
  const rotation = useRotationGesture({
    runOnJS: true,
    onBegin: () => {
      lastRotation.current = 0;
    },
    onUpdate: e => {
      stopFocus();
      const d = e.rotation - lastRotation.current;
      lastRotation.current = e.rotation;
      camera.rotate(d);
    },
    onFinalize: () => {
      lastRotation.current = 0;
    },
  });
  const doubleTap = useTapGesture({
    runOnJS: true,
    numberOfTaps: 2,
    maxDelay: DOUBLE_TAP_DELAY_MS,
    maxDistance: TAP_MAX_DISTANCE,
    onDeactivate: e => {
      if (e.canceled) {
        return;
      }
      stopFocus();
      const { width, height } = size.current;
      camera.zoomAt(DOUBLE_TAP_ZOOM, e.x, e.y, width, height);
    },
  });
  const tap = useTapGesture({
    runOnJS: true,
    maxDistance: TAP_MAX_DISTANCE,
    onDeactivate: e => {
      if (e.canceled) {
        return;
      }
      const { width, height } = size.current;
      const ray = screenToRay(e.x, e.y, width, height, camera.get());
      if (architecture && expandedBlock) {
        const block = blocksRef.current.find(candidate => candidate.code === expandedBlock);
        if (block && inspectionFloor === null) {
          const floor = pickCutawayFloor(ray, block);
          if (floor !== null) onFloorPress?.(floor);
        }
        return;
      }
      pressRef.current?.(pickBlock(ray, blocksRef.current, undefined, expandedBlock));
    },
  });
  const taps = useExclusiveGestures(doubleTap, tap);
  const gesture = useSimultaneousGestures(pan, pinch, rotation, taps);

  const zoomBy = (factor: number) => {
    stopFocus();
    const { width, height } = size.current;
    camera.zoomAt(factor, width / 2, height / 2, width, height);
  };
  const recenter = () => {
    stopFocus();
    camera.set({
      x: focus?.x ?? centre.x,
      z: focus?.z ?? centre.z,
      yaw: focus?.yaw ?? 0,
      distance: focus?.distance ?? DEFAULT_DISTANCE,
      altitude: focus?.altitude ?? 0,
      pitch: focus?.pitch ?? CAMERA_PITCH,
    });
  };

  return (
    <View style={styles.fill} onLayout={onLayout}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Canvas
          frameloop="demand"
          camera={{ fov: CAMERA_FOV_DEG, near: 5, far: 4000 }}
          style={styles.canvas}
        >
          <CampusScene
            blocks={blocks}
            boundary={boundary}
            camera={camera}
            targetBlock={targetBlock}
            targetFloor={targetFloor}
            targetPoint={targetPoint}
            targetRoomCode={targetRoomCode}
            architecture={architecture}
            inspectionFloor={inspectionFloor}
            selectedBlock={selectedBlock}
            expandedBlock={expandedBlock}
            reducedMotion={reducedMotion}
            markers={markers}
          />
        </Canvas>
      </View>

      {(!architecture || !expandedBlock) ? <BlockLabels
        blocks={blocks}
        camera={camera}
        width={viewSize.width}
        height={viewSize.height}
        targetBlock={targetBlock}
        selectedBlock={selectedBlock}
        expandedBlock={expandedBlock}
        architectural={architecture}
      /> : null}

      <GestureDetector gesture={gesture}>
        <View
          style={StyleSheet.absoluteFill}
          collapsable={false}
          testID="campus-map-touch"
        />
      </GestureDetector>

      {showControls ? (
        <View
          style={[styles.controls, { top: insets.top + controlsTop, right: insets.right + 14 }]}
          pointerEvents="box-none"
        >
          <IconButton
            icon={Plus}
            accessibilityLabel="Phóng to"
            onPress={() => zoomBy(BUTTON_ZOOM)}
          />
          <IconButton
            icon={Minus}
            accessibilityLabel="Thu nhỏ"
            onPress={() => zoomBy(1 / BUTTON_ZOOM)}
          />
          <IconButton
            icon={LocateFixed}
            accessibilityLabel={onLocate ? 'Về vị trí của tôi' : 'Về giữa bản đồ'}
            onPress={onLocate ?? recenter}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: MAP_COLORS.background },
  canvas: { flex: 1 },
  label: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 80,
    textAlign: 'center',
    fontSize: 10.5,
    fontFamily: fonts.bold,
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 3,
  },
  labelHot: { fontSize: 12.5 },
  architectureLabel: {
    width: 44,
    color: '#fff9ed',
    backgroundColor: '#324642',
    borderRadius: 8,
    paddingVertical: 3,
    overflow: 'hidden',
    textShadowRadius: 0,
  },
  controls: {
    position: 'absolute',
    gap: 8,
    alignItems: 'center',
  },
});
