import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/components/ui/brandMark';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { WarningNote } from '@/components/ui/warningNote';
import { paths } from '@/routes/paths';
import { LEGAL_NOTICE, LEGAL_PAGES } from './legalContent';

/** Termos de uso e política de privacidade: páginas públicas, abertas com ou sem conta. */
export const LegalPage = ({ kind }: { kind: keyof typeof LEGAL_PAGES }) => {
  const { title, paragraphs } = LEGAL_PAGES[kind];
  const other = kind === 'terms' ? { to: paths.privacy, label: LEGAL_PAGES.privacy.title } : { to: paths.terms, label: LEGAL_PAGES.terms.title };

  useEffect(() => {
    document.title = `${title} · PLEI`;
  }, [title]);

  return (
    <div className="min-h-screen bg-canvas px-4 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-[720px]">
        <Link to={paths.landing} className="inline-flex items-center gap-0.5 text-small text-ink-2 hover:text-ink">
          <ChevronLeftIcon size={16} />
          Página inicial
        </Link>
        <main className="mt-4 rounded-lg bg-surface px-6 py-8 shadow-sheet sm:px-10">
          <BrandMark />
          <h1 className="mt-6 text-h2 text-ink">{title}</h1>
          <WarningNote title={LEGAL_NOTICE} className="mt-6">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </WarningNote>
          <p className="mt-6 text-small text-ink-2">
            Veja também:{' '}
            <Link to={other.to} className={textLinkClassName}>
              {other.label}
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
};
