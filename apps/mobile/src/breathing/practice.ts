import { requireOptionalNativeModule } from 'expo';

type HealthStatus = 'off' | 'on' | 'denied' | 'unavailable';

export type DailyReminder = { minutes: number; setup: string; denied: boolean };

interface PracticeModule {
  addListener(name: 'onReminder', callback: () => void): { remove(): void };
  consumeTap(): Promise<string | null>;
  reminder(): Promise<DailyReminder | null>;
  schedule(minutes: number, setup: string, body: string): Promise<boolean>;
  cancel(): Promise<void>;
  healthStatus(): HealthStatus;
  enableHealth(enabled: boolean): Promise<HealthStatus>;
  savePractice(id: string, intervals: number[][]): Promise<void>;
}

export const practice = requireOptionalNativeModule<PracticeModule>('Practice');
