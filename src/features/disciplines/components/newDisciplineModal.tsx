import { CLASS_LABELS } from '@/content/glossary';
import { useId } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { QueryView } from '@/components/feedback/queryStates';
import { useApprovedCourses } from '@/features/account/useAccount';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useCreateDiscipline } from '../useDisciplines';
import type { DisciplineWithUsage } from '../types';
import { NewClassForm } from './newClassForm';
import { DialogActions } from '@/components/ui/confirmDialog';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';

interface NewDisciplineModalProps {
  onClose: () => void;
  onCreated?: (discipline: DisciplineWithUsage) => void;
}

export const NewDisciplineModal = ({ onClose, onCreated }: NewDisciplineModalProps) => {
  const formId = useId();
  const toast = useToast();
  const calendarQuery = useCalendar();
  const calendar = calendarQuery.data;
  const { data: courses } = useApprovedCourses();
  const create = useCreateDiscipline();

  return (
    <Modal
      title={CLASS_LABELS.newClass}
      description={calendar && `Turma do semestre ${calendar.id}. Ela passa a receber demandas assim que for cadastrada.`}
      size="lg"
      onClose={onClose}
      footer={
        <DialogActions>
          <Button variant="secondary" size="xl" fullWidth onClick={onClose}>
            <CloseIcon size={20} />
            Cancelar
          </Button>
          <Button variant="primary" size="xl" fullWidth type="submit" form={formId} disabled={create.isPending || !calendar || !courses?.length}>
            <CheckIcon size={20} />
            Cadastrar
          </Button>
        </DialogActions>
      }
    >
      <QueryView query={calendarQuery}>
        {(loaded) => (
          <NewClassForm
            formId={formId}
            calendar={loaded}
            onSubmit={(values) =>
              create.mutate(values, {
                onSuccess: (discipline) => {
                  toast.show(`${discipline.name} cadastrada.`);
                  onCreated?.(discipline);
                  onClose();
                },
              })
            }
          />
        )}
      </QueryView>
      {create.isError && (
        <p role="alert" className="mt-4 text-small text-critical">
          {create.error.message}
        </p>
      )}
    </Modal>
  );
};
