import { BalanceControls as SharedBalance } from '../../../ui/BalanceControls';
import { useRun } from '../run';
import { massOnPan } from '../readings';

/** The shared rider controls, bound to exp26's run store (shown while on the balance). */
export function BalanceControls({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  const riders = useRun((s) => s.riders);
  const atBalance = useRun((s) => s.calorimeterAt === 'balance');
  if (!atBalance) return null;
  return (
    <SharedBalance
      riders={riders}
      onChange={(r) => useRun.setState({ riders: r })}
      trueMassG={massOnPan(which)}
    />
  );
}
