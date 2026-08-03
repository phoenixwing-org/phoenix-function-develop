import { markRaw } from 'vue';
import { usePahViewContributions } from '/@/pah/PahViewContributions';
import {
  configurePfdPrimaryContributionHostRegistrar,
  type PfdPrimaryContribution,
} from '../shell/PfdPrimaryContributions';

/** The sole Function-to-Pah bridge: the Host owns Primary position, toggle and sizing. */
export function installPfdPahPrimaryAdapter(): void {
  configurePfdPrimaryContributionHostRegistrar((viewId, contribution: PfdPrimaryContribution) => {
    usePahViewContributions(viewId, {
      primary: {
        component: markRaw(contribution.component),
        props: contribution.props,
      },
    });
  });
}
