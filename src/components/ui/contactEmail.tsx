import { textLinkClassName } from '@/components/ui/buttonStyles';
import { hasLeft } from '@/domain/deletedAccount';

/** E-mail de contato de outra pessoa. Sem e-mail não há link para onde escrever. */
export const ContactEmail = ({ email, name }: { email: string; name: string }) =>
  email ? (
    <a href={`mailto:${email}`} className={textLinkClassName}>
      {email}
    </a>
  ) : (
    <span className="text-ink-2">{hasLeft(name) ? 'Saiu da plataforma' : 'Não informado'}</span>
  );
