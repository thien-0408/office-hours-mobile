import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StatusBar, StyleSheet, Text, View } from 'react-native';
import {
  useFocusEffect,
  useIsFocused,
  useNavigation,
  useRoute,
  type NavigationProp,
  type ParamListBase,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '../../../api';
import { useCampusRooms } from '../../../api/hooks';
import { campus } from '../../../campus/campusData';
import { useLocationConsent } from '../../../campus/consent';
import { isOnCampus, locationLabel, toLatLng } from '../../../campus/geo';
import { useCampusLocation } from '../../../campus/location/useCampusLocation';
import { useFloorEstimate } from '../../../campus/location/useFloorEstimate';
import { CampusMapView, type CameraFocus } from '../../../campus/map/CampusMapView';
import { CUTAWAY_STOREY } from '../../../campus/map/CampusArchitecture';
import type { MapMarker } from '../../../campus/map/CampusScene';
import { StreetMapView } from '../../../campus/map/StreetMapView';
import {
  directionsUrl,
  geoUrl,
  offCampusText,
  type LatLngPoint,
} from '../../../campus/map/streetMath';
import {
  polygonCentroid,
  resolveRoomTarget,
} from '../../../campus/map/mapMath';
import {
  FloorPlan,
  countRooms,
} from '../../../campus/map/components/FloorPlan';
import { LocationSourceLabel } from '../../../campus/map/components/LocationSourceLabel';
import { LocationFloorSelector } from '../../../campus/map/components/LocationFloorSelector';
import { AppText, Avatar, Button, IconButton, Seg } from '../../../components';
import { Glass, TAB_BAR_SPACE, useGlass } from '../../../components/motion';
import type { ScreenParams } from '../../../navigation/types';
import { colors, fonts, ls, radius, space } from '../../../theme';

type MapRoutes = { CampusMap: ScreenParams['CampusMap']; Map: ScreenParams['CampusMap'] };
type Route = RouteProp<MapRoutes>;

const campusOverview: CameraFocus = { x: -20, z: 145, distance: 585, yaw: -0.36 };

/** Screen 20 (and 20b): 3D campus map, destination room, "Vị trí của tôi". */
export function CampusMapScreen() {
  const consentGranted = useLocationConsent().status === 'granted';
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<Route>();
  const roomId = route.params?.roomId;
  const hasTabBar = route.name === 'Map';
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();

  // STYLE-MOCHY 4.1: Glass must not blur over the GL canvas. The nav pill is
  // outside this screen, so force the provider to `solid` while we are focused
  // and restore the previous quality on blur. This screen also registers no
  // BlurTarget, and its own cards use Glass level="solid".
  const glassCtx = useGlass();
  const qualityRef = useRef(glassCtx.quality);
  qualityRef.current = glassCtx.quality;
  const { setQuality } = glassCtx;
  useFocusEffect(
    useCallback(() => {
      const previous = qualityRef.current;
      setQuality('solid');
      return () => setQuality(previous);
    }, [setQuality]),
  );

  // Destination room (from a booking / lecturer detail).
  const roomsQuery = useCampusRooms();
  const target = useMemo(() => {
    if (!roomId) {
      return null;
    }
    const room = roomsQuery.data?.find(r => r.id === roomId);
    return room ? resolveRoomTarget(room, campus.blocks) : null;
  }, [roomId, roomsQuery.data]);

  const [selected, setSelected] = useState<string | null>(null);
  const [inspectionFloor, setInspectionFloor] = useState<number | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [focus, setFocus] = useState<CameraFocus>(campusOverview);

  const targetBlockCode = target?.blockCode ?? null;
  const selectedBlock = campus.blocks.find(block => block.code === selected);
  const inspectFloor = (floor: number | null, block = selectedBlock) => {
    if (!block) return;
    setInspectionFloor(floor);
    setFocus({
      ...polygonCentroid(block.outline),
      altitude: floor === null ? Math.max(0, (block.floors - 1) * CUTAWAY_STOREY / 2 - 7.5) : -3,
      distance: floor === null ? 140 : 120,
      pitch: floor === null ? 0.47 : 0.72,
      yaw: 0.42,
    });
  };
  const showBlock = (code: string | null) => {
    setSelected(code);
    const block = campus.blocks.find(candidate => candidate.code === code);
    if (block) {
      inspectFloor(null, block);
    } else {
      setInspectionFloor(null);
      setFocus(campusOverview);
    }
  };

  // My location: consent + screen focus gate the watcher (OS permission and
  // app foreground are checked inside the hook).
  const loc = useCampusLocation({
    enabled: consentGranted && sharing && focused,
  });
  const floorEst = useFloorEstimate(loc.fix?.block ?? null, {
    enabled: sharing && consentGranted && focused,
  });

  const myMarkers = useMemo<MapMarker[]>(
    () =>
      loc.fix
        ? [
            {
              id: 'me',
              x: loc.fix.x,
              z: loc.fix.z,
              acc: loc.fix.acc,
              floor: floorEst.floor,
              capturedAt: loc.fixReceivedAt,
            },
          ]
        : [],
    [loc.fix, loc.fixReceivedAt, floorEst.floor],
  );

  // Where I am in lat/lng for the street map: the filtered fix, else the last
  // raw reading (the filter drops readings worse than 25 m, common off campus).
  const me = useMemo<(LatLngPoint & { acc: number | null }) | null>(() => {
    if (!(sharing && consentGranted)) {
      return null;
    }
    if (loc.fix) {
      const ll = toLatLng(loc.fix.x, loc.fix.z);
      return { ...ll, acc: loc.fix.acc };
    }
    if (loc.lastReading) {
      const { lat, lng, accuracy } = loc.lastReading;
      return {
        lat,
        lng,
        acc: Number.isFinite(accuracy) ? accuracy : null,
      };
    }
    return null;
  }, [sharing, consentGranted, loc.fix, loc.lastReading]);
  const offCampus = me != null && !isOnCampus({ lat: me.lat, lng: me.lng });
  const campusLatLng = useMemo<LatLngPoint>(() => {
    const c = polygonCentroid(campus.boundary);
    return toLatLng(c.x, c.z);
  }, []);

  // Street map ("Bản đồ đường phố"): a manual toggle, or automatic the first
  // time the fix lands outside the campus boundary.
  const [street, setStreet] = useState(false);
  const [directionsError, setDirectionsError] = useState(false);
  const autoStreet = useRef(false);
  useEffect(() => {
    if (!sharing) {
      autoStreet.current = false;
      return;
    }
    if (offCampus && !autoStreet.current) {
      autoStreet.current = true;
      setStreet(true);
    }
  }, [sharing, offCampus]);

  const openDirections = async () => {
    setDirectionsError(false);
    try {
      await Linking.openURL(directionsUrl(campusLatLng));
    } catch {
      try {
        await Linking.openURL(geoUrl(campusLatLng));
      } catch {
        setDirectionsError(true);
      }
    }
  };

  const gotFix = useRef(false);
  useEffect(() => {
    if (loc.fix && !gotFix.current) {
      gotFix.current = true;
      if (!selected && !roomId) {
        setFocus({ x: loc.fix.x, z: loc.fix.z });
      }
    }
    if (!loc.fix) {
      gotFix.current = false;
    }
  }, [loc.fix, roomId, selected]);

  const onMyLocation = () => {
    if (!consentGranted) {
      navigation.navigate('LocationConsent');
      return;
    }
    setSharing(s => !s);
  };
  const locate = () => {
    if (loc.fix) {
      setSelected(null);
      setInspectionFloor(null);
      setFocus({ x: loc.fix.x, z: loc.fix.z, distance: 120 });
    }
  };

  // What the bottom card describes.
  const showTarget =
    target != null && (selected == null || selected === targetBlockCode);
  const cardBlockCode = showTarget ? targetBlockCode : selected;
  const cardBlock = campus.blocks.find(b => b.code === cardBlockCode) ?? null;
  const planRooms = useMemo(() => {
    const rooms = new Map(campus.rooms.map(room => [`${room.building}:${room.code}`, room]));
    for (const room of roomsQuery.data ?? []) {
      const building = room.buildingCode.toUpperCase();
      const code = room.code?.trim() || room.name;
      rooms.set(`${building}:${code}`, {
        building,
        code,
        name: room.name,
        floor: room.floor,
        capacity: room.capacity ?? null,
        xM: room.xM,
        zM: room.zM,
      });
    }
    return [...rooms.values()];
  }, [roomsQuery.data]);

  const myLabel = loc.fix
    ? locationLabel(loc.fix.block, floorEst.floor, floorEst.source)
    : null;

  const statusText =
    sharing && consentGranted
      ? loc.status === 'waiting'
        ? 'Đang tìm vị trí của bạn…'
        : loc.status === 'denied'
        ? 'Chưa được cấp quyền vị trí. Bật lại trong Cài đặt.'
        : loc.status === 'error'
        ? 'Không lấy được vị trí. Thử lại sau ít phút.'
        : null
      : null;
  const roomError =
    roomId && roomsQuery.isError ? errorText(roomsQuery.error) : null;

  const bottomSpacing = hasTabBar ? TAB_BAR_SPACE : 12;
  const canGoBack = roomId != null && navigation.canGoBack();

  return (
    <View style={styles.root}>
      {focused ? <StatusBar barStyle={street || planOpen ? 'light-content' : 'dark-content'} /> : null}
      {street ? (
        <StreetMapView campus={campusLatLng} me={me} />
      ) : (
        <CampusMapView
          architecture
          inspectionFloor={inspectionFloor}
          onFloorPress={inspectFloor}
          targetBlock={targetBlockCode}
          targetFloor={target?.floor ?? null}
          targetPoint={target?.point ?? null}
          targetRoomCode={target?.label ?? null}
          selectedBlock={selected}
          expandedBlock={selected}
          markers={myMarkers}
          focus={focus}
          onBlockPress={block => showBlock(block?.code ?? null)}
          onLocate={loc.fix ? locate : undefined}
        />
      )}

      <LinearGradient
        pointerEvents="none"
        colors={street ? ['#000000', 'rgba(0,0,0,0)'] : ['#eee8d8', 'rgba(238,232,216,0)']}
        locations={[0.2, 1]}
        style={[styles.fadeTop, { height: 130 + insets.top }]}
      />
      <SafeAreaView
        edges={['top', 'left', 'right']}
        pointerEvents="box-none"
        style={styles.topDock}
      >
        <View style={styles.top}>
          {canGoBack ? (
            <IconButton
              icon={ChevronLeft}
              accessibilityLabel="Quay lại"
              onPress={() => navigation.goBack()}
            />
          ) : null}
          <Glass level="solid" style={styles.titlePill}>
            <Text style={styles.title}>
              {street ? 'Bản đồ đường phố' : selectedBlock ? `${selectedBlock.name} · Mặt cắt 3D` : 'Campus EIU · Bản đồ 3D'}
            </Text>
          </Glass>
        </View>
      </SafeAreaView>

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        pointerEvents="box-none"
        style={[styles.bottomDock, { paddingBottom: bottomSpacing }]}
      >
      <Glass level="solid" style={styles.card}>
        {street ? (
          <>
            <Text style={styles.cardTitle}>
              {me
                ? offCampus
                  ? 'Bạn đang ở ngoài campus'
                  : 'Bạn đang ở trong campus'
                : 'Bản đồ đường phố'}
            </Text>
            <AppText variant="sm">
              {me
                ? offCampus
                  ? offCampusText(me, campusLatLng)
                  : 'Về bản đồ campus để xem block và phòng.'
                : sharing && consentGranted
                ? 'Đang tìm vị trí của bạn…'
                : 'Bấm "Vị trí của tôi" để thấy bạn trên bản đồ.'}
            </AppText>
          </>
        ) : (
          <>
            {showTarget && target ? (
              <>
                <Text style={styles.cardTitle}>
                  {`Phòng ${target.label} · tầng ${target.floor ?? '?'}`}
                </Text>
                <AppText variant="sm">
                  {cardBlock
                    ? `${cardBlock.name}${
                        target.exactPoint ? '' : ' · vị trí gần đúng theo block'
                      }`
                    : 'Không tìm thấy block của phòng này'}
                </AppText>
              </>
            ) : cardBlock ? (
              <>
                <Text style={styles.cardTitle}>{cardBlock.name}</Text>
                <AppText variant="sm">
                  {`${cardBlock.floors} tầng · ${countRooms(
                    planRooms,
                    cardBlock.code,
                  )} phòng`}
                </AppText>
              </>
            ) : (
              <>
                <Text style={styles.cardTitle}>Campus EIU</Text>
                <AppText variant="sm">
                  {roomId && roomsQuery.isLoading
                    ? 'Đang tìm phòng…'
                    : roomId && !target
                    ? 'Chưa tìm thấy phòng hẹn trong danh mục campus.'
                    : 'Chạm vào một block để xem thông tin.'}
                </AppText>
              </>
            )}
          </>
        )}

        {roomError ? (
          <Text style={styles.error} accessibilityRole="alert">
            {roomError}
          </Text>
        ) : null}

        {directionsError ? (
          <Text style={styles.error} accessibilityRole="alert">
            Không mở được ứng dụng bản đồ trên máy.
          </Text>
        ) : null}

        {!street && myLabel && loc.fix ? (
          <View style={styles.who}>
            <Avatar id="me" size={40} />
            <View style={styles.whoText}>
              <Text style={styles.whoName}>Bạn</Text>
              <LocationSourceLabel text={myLabel} source={floorEst.source} />
              {floorEst.barometer === false && floorEst.floor == null ? (
                <AppText variant="xs">Máy không có barometer: Tầng ?</AppText>
              ) : null}
            </View>
          </View>
        ) : null}
        {!street && loc.fix ? (
          <LocationFloorSelector
            blockCode={loc.fix.block}
            manualFloor={floorEst.source === 'manual' ? floorEst.floor : null}
            onChange={floorEst.setManualFloor}
          />
        ) : null}
        {statusText ? (
          <Text style={styles.status} accessibilityRole="alert">
            {statusText}
          </Text>
        ) : null}

        {!street && selectedBlock ? (
          <Seg
            options={[
              { value: 'all', label: 'Tất cả' },
              ...Array.from({ length: selectedBlock.floors }, (_, i) => ({
                value: String(i + 1), label: i === 0 ? 'Trệt' : `Tầng ${i + 1}`,
              })),
            ]}
            value={inspectionFloor === null ? 'all' : String(inspectionFloor)}
            onChange={value => inspectFloor(value === 'all' ? null : Number(value))}
          />
        ) : null}

        {street ? (
          <>
            <View style={styles.acts}>
              <Button
                title="Chỉ đường"
                style={styles.act}
                onPress={openDirections}
              />
              <Button
                variant="quiet"
                title="Về bản đồ campus"
                style={styles.act}
                onPress={() => setStreet(false)}
              />
            </View>
            {!(sharing && consentGranted) ? (
              <View style={styles.acts}>
                <Button
                  variant="quiet"
                  title="Vị trí của tôi"
                  style={styles.act}
                  onPress={onMyLocation}
                />
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View style={styles.acts}>
              <Button
                title={showTarget && selected == null && cardBlock ? 'Xem tòa nhà' : 'Sơ đồ tầng'}
                style={styles.act}
                disabled={!cardBlock}
                onPress={() => {
                  if (showTarget && selected == null && cardBlock) {
                    showBlock(cardBlock.code);
                  } else {
                    setPlanOpen(true);
                  }
                }}
              />
              {selected ? (
                <Button
                  variant="quiet"
                  title="Toàn campus"
                  style={styles.act}
                  onPress={() => showBlock(null)}
                />
              ) : (
                <Button
                  variant="quiet"
                  title={sharing && consentGranted ? 'Dừng vị trí' : 'Vị trí của tôi'}
                  style={styles.act}
                  onPress={onMyLocation}
                />
              )}
            </View>
            {!selected ? (
              <View style={styles.acts}>
                <Button
                  variant="quiet"
                  title="Bản đồ đường phố"
                  style={styles.act}
                  onPress={() => setStreet(true)}
                />
              </View>
            ) : null}
          </>
        )}
      </Glass>

      {street || !selected ? (
        <Text style={styles.attribution} pointerEvents="none">
          © OpenStreetMap contributors
        </Text>
      ) : null}
      </SafeAreaView>

      {planOpen && cardBlock ? (
        <FloorPlan
          block={cardBlock}
          rooms={planRooms}
          targetCode={
            showTarget && target?.blockCode === cardBlock.code
              ? target.label
              : null
          }
          initialFloor={inspectionFloor ?? (showTarget ? target?.floor : null)}
          contentBottomPadding={hasTabBar ? TAB_BAR_SPACE : undefined}
          onBack={() => setPlanOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  topDock: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 8, paddingHorizontal: 14 },
  bottomDock: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 12 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titlePill: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  title: {
    fontSize: 16,
    fontFamily: fonts.bold,
    letterSpacing: ls(16, -0.03),
    color: colors.fg,
  },
  card: {
    borderRadius: radius.sheet,
    padding: 14,
    gap: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: fonts.bold,
    letterSpacing: ls(18, -0.035),
    color: colors.fg,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: space.sm,
  },
  whoText: { flex: 1, gap: 3 },
  whoName: {
    fontSize: 14.5,
    fontFamily: fonts.semibold,
    letterSpacing: ls(14.5, -0.03),
    color: colors.fg,
  },
  status: {
    fontSize: 12.5,
    fontFamily: fonts.medium,
    color: colors.fg2,
    paddingTop: 4,
  },
  error: {
    fontSize: 12.5,
    fontFamily: fonts.medium,
    color: colors.err,
    paddingTop: 4,
  },
  acts: { flexDirection: 'row', gap: 8, marginTop: space.sm },
  act: { flex: 1, height: 46 },
  attribution: {
    marginLeft: 4,
    marginTop: 4,
    fontSize: 10,
    fontFamily: fonts.medium,
    color: colors.fg3,
  },
});
