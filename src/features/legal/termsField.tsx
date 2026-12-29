import { forwardRef, useId } from 'react';
import { Link } from 'react-router-dom';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { InfoIcon } from '@/components/ui/icons';
import { paths } from '@/routes/paths';
import { useTerms } from './useTerms';

interface TermsFieldProps {
  /** A versão que a pessoa aceitou; vazia com a caixa desmarcada. */
  value: string;
  onChange: (version: string) => void;
  error?: string;
}

/** Em outra aba, para o que já foi preenchido no cadastro não se perder. */
const LegalLink = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} target="_blank" rel="noopener" className={textLinkClassName}>
    {children}
  </Link>
);

/** A caixa de aceite do cadastro. Ela guarda a versão vigente na hora em que foi marcada. */
export const TermsField = forwardRef<HTMLInputElement, TermsFieldProps>(({ value, onChange, error }, ref) => {
  const { data: terms, isError, refetch } = useTerms();
  const id = useId();

  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          checked={value !== ''}
          disabled={!terms}
          onChange={(event) => onChange(event.target.checked && terms ? terms.version : '')}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-desc`}
          className="mt-1 size-4 shrink-0 accent-accent"
        />
        <label htmlFor={id} className="text-small text-ink">
          Li e aceito os <LegalLink to={paths.terms}>termos de uso</LegalLink> e a <LegalLink to={paths.privacy}>política de privacidade</LegalLink>.
        </label>
      </div>
      <p id={`${id}-desc`} className="mt-1.5 pl-7 text-small text-ink-3">
        As duas páginas abrem em outra aba. O que você preencheu continua aqui.
      </p>
      {error && (
        <p role="alert" className="mt-1.5 flex items-start gap-1.5 pl-7 text-small font-medium text-critical">
          <InfoIcon size={16} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}
      {isError && !terms && (
        <p role="alert" className="mt-1.5 pl-7 text-small text-critical">
          Não foi possível carregar os termos.{' '}
          <button type="button" onClick={() => refetch()} className={textLinkClassName}>
            Tentar de novo
          </button>
        </p>
      )}
    </div>
  );
});
TermsField.displayName = 'TermsField';
