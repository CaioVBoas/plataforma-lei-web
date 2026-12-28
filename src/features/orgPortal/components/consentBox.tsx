import { forwardRef, useId } from 'react';
import { InfoIcon } from '@/components/ui/icons';
import { WarningNote } from '@/components/ui/warningNote';
import { cn } from '@/utils/cn';
import { PERSONAL_DATA_WARNING } from '../utils/orgPresentation';

interface ConsentBoxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
}

/**
 * O pedido para não expor ninguém e o consentimento explícito, exigido em todo
 * envio. Texto provisório até os termos de uso (PLEI-93).
 */
export const ConsentBox = forwardRef<HTMLInputElement, ConsentBoxProps>(({ checked, onChange, error }, ref) => {
  const errorId = useId();
  return (
  <div>
    <WarningNote title={PERSONAL_DATA_WARNING} />
    <label
      className={cn(
        'mt-3 flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-3',
        error ? 'border-critical' : checked ? 'border-accent bg-accent-soft' : 'border-line-strong',
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-accent" />
      <span className="text-body text-ink">Concordo que o que escrevi fique visível para os docentes na plataforma.</span>
    </label>
    {error && (
      <p id={errorId} role="alert" className="mt-1.5 flex items-start gap-1.5 text-small font-medium text-critical">
        <InfoIcon size={16} className="mt-0.5 shrink-0" />
        {error}
      </p>
    )}
  </div>
  );
});
ConsentBox.displayName = 'ConsentBox';
