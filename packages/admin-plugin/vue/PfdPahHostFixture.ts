import type { MaybeRefOrGetter } from 'vue';

export declare function usePahViewContributions(
  viewId: MaybeRefOrGetter<string | null | undefined>,
  contributions: Readonly<Record<string, unknown>>,
): void;
