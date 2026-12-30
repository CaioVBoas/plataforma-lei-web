import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { textLinkClassName } from '@/components/ui/buttonStyles';
import { Modal } from '@/components/ui/modal';

/**
 * Dito junto do botão de enviar: quem lê o texto é uma IA de fora da
 * universidade. Texto provisório até os termos de uso (PLEI-93).
 */
export const AiNotice = () => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <p className="text-small text-ink-2">
        O texto vai para o Gemini, do Google, que nesta fase de testes pode usá-lo para melhorar os serviços dele. É uma inteligência artificial: ela confere se dá para entender o
        pedido e, se faltar algo, faz uma pergunta.{' '}
        <button type="button" onClick={() => setOpen(true)} className={textLinkClassName}>
          Saber mais
        </button>
      </p>
      {open && (
        <Modal
          title="Quem lê o que vocês escrevem"
          onClose={() => setOpen(false)}
          footer={
            <Button variant="primary" size="xl" fullWidth onClick={() => setOpen(false)}>
              Entendi
            </Button>
          }
        >
          <div className="space-y-3 text-small text-ink-2">
            <p>
              O texto da demanda e as respostas são enviados ao Gemini, uma inteligência artificial do Google. Ela dá um nome à demanda, indica o que a turma precisa saber e, se
              faltar algo, faz uma pergunta.
            </p>
            <p>
              As respostas que vocês dão às perguntas dos docentes também vão ao Gemini, para gerar uma versão técnica que só o docente vê. A resposta original continua como
              vocês escreveram.
            </p>
            <p>O nome da organização e os contatos não são enviados. Só vai o que vocês escrevem na demanda e nas respostas.</p>
            <p>Os docentes veem o que vocês escreverem. Vocês respondem por esse texto: contem o problema sem falar de pessoas específicas.</p>
            <p>Nenhuma pessoa revisa antes de publicar. Se algo sair errado, falem com o L.E.I.</p>
            <p>Nesta fase de testes, o Google pode usar o que é enviado para melhorar os serviços dele.</p>
          </div>
        </Modal>
      )}
    </div>
  );
};
