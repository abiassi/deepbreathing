import { Asset } from 'expo-asset';
import { AudioManager, decodeAudioData } from 'react-native-audio-api';
import type { StudioStemId } from '@resonance/audio';

// Static requires let Metro include exactly the same recordings as Next.
const modules: Record<StudioStemId, number> = {
  '01-box-aligned-empty': require('../../../../public/audio/studio/01-box-aligned-empty.m4a'),
  '01-box-aligned-exhale': require('../../../../public/audio/studio/01-box-aligned-exhale.m4a'),
  '01-box-aligned-hold': require('../../../../public/audio/studio/01-box-aligned-hold.m4a'),
  '01-box-aligned-inhale': require('../../../../public/audio/studio/01-box-aligned-inhale.m4a'),
  '02-relax-478-exhale': require('../../../../public/audio/studio/02-relax-478-exhale.m4a'),
  '02-relax-478-hold': require('../../../../public/audio/studio/02-relax-478-hold.m4a'),
  '02-relax-478-inhale': require('../../../../public/audio/studio/02-relax-478-inhale.m4a'),
  '03-coherent-exhale': require('../../../../public/audio/studio/03-coherent-exhale.m4a'),
  '03-coherent-inhale': require('../../../../public/audio/studio/03-coherent-inhale.m4a'),
  '04-sigh-aligned-exhale': require('../../../../public/audio/studio/04-sigh-aligned-exhale.m4a'),
  '04-sigh-aligned-exhaleB': require('../../../../public/audio/studio/04-sigh-aligned-exhaleB.m4a'),
  '04-sigh-aligned-inhale': require('../../../../public/audio/studio/04-sigh-aligned-inhale.m4a'),
  '04-sigh-aligned-inhaleB': require('../../../../public/audio/studio/04-sigh-aligned-inhaleB.m4a'),
  '04-sigh-aligned-topup': require('../../../../public/audio/studio/04-sigh-aligned-topup.m4a'),
  '04-sigh-aligned-topupB': require('../../../../public/audio/studio/04-sigh-aligned-topupB.m4a'),
  '05-ujjayi-exhale': require('../../../../public/audio/studio/05-ujjayi-exhale.m4a'),
  '05-ujjayi-inhale': require('../../../../public/audio/studio/05-ujjayi-inhale.m4a'),
  '06-belly-exhale': require('../../../../public/audio/studio/06-belly-exhale.m4a'),
  '06-belly-inhale': require('../../../../public/audio/studio/06-belly-inhale.m4a'),
  '07-pursed-lip-aligned-exhale': require('../../../../public/audio/studio/07-pursed-lip-aligned-exhale.m4a'),
  '07-pursed-lip-aligned-inhale': require('../../../../public/audio/studio/07-pursed-lip-aligned-inhale.m4a'),
};

export async function loadStudioBuffer(id: StudioStemId) {
  const asset = Asset.fromModule(modules[id]);
  // RNAA resolves Metro module IDs, including raw resources on release Android.
  const buffer = await decodeAudioData(asset.localUri ?? modules[id], AudioManager.getDevicePreferredSampleRate());
  return buffer as unknown as AudioBuffer;
}
