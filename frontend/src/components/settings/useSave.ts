import { useSaveConfig } from '../../api/hooks';
import type { ConfigUpdate } from '../../api/types';
import { useToast } from '../Toast';

/** 한 섹션만 저장한다. 서버가 섹션 단위로 병합하므로 다른 카드의 미저장 입력은 건드리지 않는다. */
export function useSave() {
  const toast = useToast();
  const m = useSaveConfig();
  const save = (update: ConfigUpdate, onSaved?: () => void) =>
    m.mutate(update, {
      onSuccess: (r) => {
        toast(r.message, 'success');
        onSaved?.();
      },
      onError: (e) => toast(e.message, 'error'),
    });
  return { save, saving: m.isPending };
}
