import { runOnJS } from 'react-native-reanimated';

// Single indirection point: in Reanimated v4, `runOnJS` is re-exported from
// `react-native-reanimated` for backward compatibility but marked deprecated.
// When v3 support is dropped in a future major, swap this import to
// `react-native-worklets`'s `scheduleOnRN`.
export const scheduleOnJS = runOnJS;
