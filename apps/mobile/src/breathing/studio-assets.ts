import { Asset } from 'expo-asset';
import { AudioManager, decodeAudioData } from 'react-native-audio-api';
import type { StudioStemId } from '@resonance/audio';

// Static requires let Metro include exactly the same recordings as Next.
const modules: Record<StudioStemId, number> = {
  'v2-bed-harmony': require('../../../../public/audio/studio/v2-bed-harmony.m4a'),
  'v2-bed-melody': require('../../../../public/audio/studio/v2-bed-melody.m4a'),
  'v2-bed-answer': require('../../../../public/audio/studio/v2-bed-answer.m4a'),
  'v2-cue-inhale': require('../../../../public/audio/studio/v2-cue-inhale.m4a'),
  'v2-cue-hold': require('../../../../public/audio/studio/v2-cue-hold.m4a'),
  'v2-cue-exhale': require('../../../../public/audio/studio/v2-cue-exhale.m4a'),
  'v2-cue-empty': require('../../../../public/audio/studio/v2-cue-empty.m4a'),
  'ambient-bed': require('../../../../public/audio/studio/ambient-bed.m4a'),
  'ambient-cue-empty': require('../../../../public/audio/studio/ambient-cue-empty.m4a'),
  'ambient-cue-exhale': require('../../../../public/audio/studio/ambient-cue-exhale.m4a'),
  'ambient-cue-hold': require('../../../../public/audio/studio/ambient-cue-hold.m4a'),
  'ambient-cue-inhale': require('../../../../public/audio/studio/ambient-cue-inhale.m4a'),
};

export async function loadStudioBuffer(id: StudioStemId) {
  const asset = Asset.fromModule(modules[id]);
  // RNAA resolves Metro module IDs, including raw resources on release Android.
  const buffer = await decodeAudioData(asset.localUri ?? modules[id], AudioManager.getDevicePreferredSampleRate());
  return buffer as unknown as AudioBuffer;
}
