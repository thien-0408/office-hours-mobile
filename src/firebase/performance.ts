import { getPerformance, trace } from '@react-native-firebase/perf';
import { Platform } from 'react-native';

export function startPerformanceTrace(
  name: 'booking_list_fetch' | 'booking_projection_refresh' | 'presence_publish',
): (() => void) | undefined {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    const measurement = trace(getPerformance(), name);
    measurement.start();
    return () => {
      try {
        measurement.stop();
      } catch {
        // A telemetry failure must leave the request result intact.
      }
    };
  } catch {
    // REST remains usable when Firebase Performance is unavailable.
  }
}

export function recordLocationRender(capturedAt: number) {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    const measurement = trace(getPerformance(), 'location_to_render');
    measurement.start();
    measurement.putMetric('capture_to_frame_ms', Math.max(0, Date.now() - capturedAt));
    measurement.stop();
  } catch {
    // Drawing the map takes priority over performance collection.
  }
}
