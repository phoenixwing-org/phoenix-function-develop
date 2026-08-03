import type { Component, MaybeRefOrGetter } from 'vue';

export type PfdPrimaryContribution = {
  component: Component;
  props?: Readonly<Record<string, unknown>>;
};

export type PfdPrimaryContributionHostRegistrar = (
  viewId: MaybeRefOrGetter<string | null | undefined>,
  contribution: PfdPrimaryContribution,
) => void;

let pfdPrimaryContributionHostRegistrar: PfdPrimaryContributionHostRegistrar | undefined;

/** Product contract remains Host-agnostic; the Pah adapter installs the registrar at module bootstrap. */
export function configurePfdPrimaryContributionHostRegistrar(
  registrar: PfdPrimaryContributionHostRegistrar | undefined,
): void {
  pfdPrimaryContributionHostRegistrar = registrar;
}

export function usePfdPagePrimaryContribution(
  viewId: MaybeRefOrGetter<string | null | undefined>,
  contribution: PfdPrimaryContribution,
): void {
  pfdPrimaryContributionHostRegistrar?.(viewId, contribution);
}
