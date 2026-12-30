import { useId, useState, type FormEvent } from 'react';
import {
  FIELD,
  FIELD_LABEL,
  FORM_GRID,
  INPUT,
  PREVIEW_WARN,
} from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_HEAD,
  MODAL_TITLE,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useAuth } from '../hooks/useAuth';

type Props = {
  open: boolean;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function ChangePasswordDialog({ open, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && <ChangePasswordForm titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function ChangePasswordForm({
  titleId,
  onClose,
}: {
  titleId: string;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useDialogLock(busy);
  const { changePassword } = useAuth();
  const notify = useNotify();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('รหัสผ่านใหม่ไม่ตรงกัน');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      notify('เปลี่ยนรหัสผ่านแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'เปลี่ยนรหัสผ่านไม่สำเร็จ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          เปลี่ยนรหัสผ่าน
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>รหัสผ่านปัจจุบัน</span>
          <input
            className={INPUT}
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </label>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</span>
          <input
            className={INPUT}
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </label>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ยืนยันรหัสผ่านใหม่</span>
          <input
            className={INPUT}
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </label>
      </div>
      {error && (
        <p className={PREVIEW_WARN} role="alert">
          {error}
        </p>
      )}
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose} disabled={busy}>
          ยกเลิก
        </button>
        <button type="submit" className={btn('primary')} disabled={busy}>
          {busy ? 'กำลังบันทึก…' : 'บันทึกรหัสผ่าน'}
        </button>
      </div>
    </form>
  );
}
