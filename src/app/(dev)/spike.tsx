import { Redirect } from 'expo-router';

import { SpikeScreen } from '@/dev/spike/SpikeScreen';

// Dev-only route (P0 rendering spike). Hidden in production builds unless
// EXPO_PUBLIC_SHOW_DEV=1 was set at build time (used for the release-mode measurement).
export default function SpikeRoute() {
  if (!__DEV__ && process.env.EXPO_PUBLIC_SHOW_DEV !== '1') return <Redirect href="/" />;
  return <SpikeScreen />;
}
