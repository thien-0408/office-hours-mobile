import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Seg, TopNav } from '../../../components';
import { colors, fonts, ls, radius, space } from '../../../theme';
import type { Block, Room } from '../../campusData';
import { boundsOf } from '../mapMath';
import { floorDisplayName, getFloorLayout, hasSchematicInterior } from '../floorLayouts';

export type FloorPlanProps = {
  block: Block;
  rooms: readonly Room[];
  /** Destination room code ("306.B11"); highlighted. */
  targetCode?: string | null;
  initialFloor?: number | null;
  contentBottomPadding?: number;
  onBack: () => void;
};

/** Rooms of one floor of a block, from campusData. */
export function roomsOnFloor(
  rooms: readonly Room[],
  blockCode: string,
  floor: number,
): Room[] {
  return rooms
    .filter(r => r.building === blockCode && r.floor === floor)
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
}

export function countRooms(rooms: readonly Room[], blockCode: string): number {
  return rooms.filter(r => r.building === blockCode).length;
}

/** Screen 20b: simple 2D floor list, a Seg of floors 1..N, rooms as rows. */
export function FloorPlan({
  block,
  rooms,
  targetCode = null,
  initialFloor = null,
  contentBottomPadding = 24,
  onBack,
}: FloorPlanProps) {
  const [floor, setFloor] = useState(
    initialFloor && initialFloor >= 1 && initialFloor <= block.floors
      ? initialFloor
      : 1,
  );
  const options = useMemo(
    () =>
      Array.from({ length: block.floors }, (_, i) => ({
        value: String(i + 1),
        label: i === 0 ? 'Trệt' : floorDisplayName(i + 1),
      })),
    [block.floors],
  );
  const list = useMemo(
    () => roomsOnFloor(rooms, block.code, floor),
    [rooms, block.code, floor],
  );
  const bounds = boundsOf(block.outline);
  const positioned = list.filter(room =>
    typeof room.xM === 'number' && typeof room.zM === 'number' &&
    room.xM >= bounds.minX && room.xM <= bounds.maxX &&
    room.zM >= bounds.minZ && room.zM <= bounds.maxZ,
  );
  const schematic = hasSchematicInterior(block.code);
  const numbered = list.filter(room => /^\d+/.test(room.code));
  const layout = getFloorLayout(block.code, floor);

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.root} testID="floor-plan">
      <View style={styles.pad}>
        <TopNav title={block.name} onBack={onBack} />
        <AppText variant="sm" style={styles.sub}>
          {`${block.floors} tầng · ${countRooms(rooms, block.code)} phòng${floor === 1 ? ' · Tầng 1 (trệt)' : ''}`}
        </AppText>
        <Seg options={options} value={String(floor)} onChange={v => setFloor(Number(v))} />
      </View>
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: contentBottomPadding }]}>
        {layout ? (
          <View style={styles.layout} testID="b11-pdf-floor-layout">
            <Text style={styles.layoutTitle}>Mặt bằng tầng 2 · Block 11</Text>
            <View style={styles.wingLabels}>
              <Text style={styles.sideLabel}>Dãy chẵn</Text>
              <Text style={styles.sideLabel}>Dãy lẻ</Text>
            </View>
            <View style={styles.pdfPlan}>
              {[...layout.rooms, ...layout.core].map((area, index) => {
                const isCore = index >= layout.rooms.length;
                const on = area.code === targetCode;
                return (
                  <View
                    key={`${area.code}-${index}`}
                    accessibilityLabel={isCore ? area.code : `Phòng ${area.code}`}
                    accessibilityState={{ selected: on }}
                    style={[
                      styles.pdfArea,
                      isCore && styles.coreArea,
                      on && styles.rowOn,
                      {
                        left: `${area.z / layout.depth * 100}%`,
                        width: `${area.depth / layout.depth * 100}%`,
                        top: `${(1 - (area.x + area.width) / layout.width) * 100}%`,
                        height: `${area.width / layout.width * 100}%`,
                      },
                    ]}
                  >
                    {!isCore ? (
                      <Text style={[styles.cellCode, on && styles.codeOn]}>
                        {area.code.split('.')[0]}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <Text style={styles.layoutNote}>Ô xám nhạt ở giữa: cầu thang và thang máy. Nguồn: bản vẽ Block 11 ngày 18/02/2025.</Text>
          </View>
        ) : schematic && numbered.length > 0 ? (
          <View style={styles.layout}>
            <Text style={styles.layoutTitle}>Sơ đồ phòng theo số</Text>
            {[0, 1].map(parity => (
              <View key={parity}>
                <Text style={styles.sideLabel}>{parity === 0 ? 'Dãy số chẵn' : 'Dãy số lẻ'}</Text>
                <View style={styles.roomGrid}>
                  {numbered.filter(room => Number.parseInt(room.code, 10) % 2 === parity).map(room => {
                    const on = room.code === targetCode;
                    return (
                      <View key={room.code} style={[styles.roomCell, on && styles.rowOn]} accessibilityLabel={`Phòng ${room.code}`} accessibilityState={{ selected: on }}>
                        <Text style={[styles.cellCode, on && styles.codeOn]}>{room.code.split('.')[0]}</Text>
                      </View>
                    );
                  })}
                </View>
                {parity === 0 ? <Text style={styles.corridor}>Cầu thang · thang máy</Text> : null}
              </View>
            ))}
            <Text style={styles.layoutNote}>Sơ đồ minh họa theo số phòng. Vị trí và kích thước phòng cần đối chiếu thực tế.</Text>
          </View>
        ) : null}
        {!layout && positioned.length > 0 ? (
          <>
            <View style={styles.diagram}>
              {positioned.map(room => (
                <View
                  key={room.code}
                  style={[
                    styles.point,
                    room.code === targetCode && styles.rowOn,
                    {
                      left: `${(room.xM! - bounds.minX) / Math.max(1, bounds.maxX - bounds.minX) * 100}%`,
                      top: `${(bounds.maxZ - room.zM!) / Math.max(1, bounds.maxZ - bounds.minZ) * 100}%`,
                    },
                  ]}
                />
              ))}
            </View>
            <AppText variant="sm">Vị trí phòng theo tọa độ trong danh mục campus.</AppText>
          </>
        ) : null}
        {list.length === 0 ? (
          <AppText variant="sm" style={styles.empty}>
            Chưa có dữ liệu phòng ở tầng này.
          </AppText>
        ) : (
          list.map(room => {
            const on = room.code === targetCode;
            return (
              <View
                key={room.code}
                style={[styles.row, on && styles.rowOn]}
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.code, on && styles.codeOn]}>
                  {room.code.split('.')[0]}
                </Text>
                <Text
                  style={[styles.name, on && styles.nameOn]}
                  numberOfLines={1}
                >
                  {room.name}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg, zIndex: 20 },
  pad: { paddingHorizontal: space.gutter },
  sub: { marginBottom: space.md, color: colors.fg2 },
  list: { padding: space.gutter, gap: 8 },
  layout: { padding: 16, borderRadius: radius.md, backgroundColor: colors.s2, gap: 10 },
  layoutTitle: { color: colors.fg, fontFamily: fonts.bold, fontSize: 16 },
  sideLabel: { color: colors.fg2, fontFamily: fonts.medium, fontSize: 12, marginBottom: 6 },
  roomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  roomCell: { minWidth: 42, flexGrow: 1, paddingVertical: 10, paddingHorizontal: 5, borderWidth: 1, borderColor: colors.line, alignItems: 'center', borderRadius: 6 },
  cellCode: { color: colors.fg, fontFamily: fonts.bold, fontSize: 12 },
  corridor: { color: colors.fg2, fontFamily: fonts.medium, fontSize: 12, textAlign: 'center', paddingVertical: 12 },
  layoutNote: { color: colors.fg3, fontFamily: fonts.medium, fontSize: 12, lineHeight: 17 },
  wingLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  pdfPlan: { height: 410, backgroundColor: colors.bg, borderRadius: radius.md },
  pdfArea: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.s2,
  },
  coreArea: { backgroundColor: colors.fg3 },
  diagram: {
    height: 112,
    margin: 8,
    borderRadius: radius.md,
    borderColor: colors.line,
    borderWidth: 1,
    backgroundColor: colors.s2,
  },
  point: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    marginTop: -7,
    backgroundColor: colors.fg3,
  },
  empty: { color: colors.fg3, paddingVertical: space.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    backgroundColor: colors.s2,
  },
  rowOn: { backgroundColor: colors.fg },
  code: {
    width: 56,
    fontSize: 17,
    fontFamily: fonts.bold,
    letterSpacing: ls(17, -0.03),
    color: colors.fg,
  },
  codeOn: { color: colors.onPrimary },
  name: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: fonts.medium,
    color: colors.fg2,
  },
  nameOn: { color: colors.onPrimary },
});
