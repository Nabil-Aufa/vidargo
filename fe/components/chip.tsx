import type { Stage } from '@/lib/stage';

import { Icon } from './icon';

export function Chip({ stage }: { stage: Pick<Stage, 'key' | 'label' | 'icon'> }) {
  return (
    <span className="chip" data-stage={stage.key}>
      <Icon name={stage.icon} />
      {stage.label}
    </span>
  );
}
