import { useId, useState, type FormEvent } from 'react';
import type { UserAccount } from '@/modules/auth';
import { FIELD, FIELD_LABEL, FORM_GRID, INPUT, PREVIEW_WARN } from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_DESC,
  MODAL_HEAD,
  MODAL_TITLE,
  MONO,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useResetPassword } from '../hooks/useUsers';
import { generatePassword } from '../utils/password';
import { PasswordHandover } from './PasswordHandover';

type Props = {
  /** The account whose password is reset; null keeps the dialog closed. */
  user: UserAccount | null;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean for each account. */
export function ResetPasswordDialog({ user, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={user !== null} onClose={onClose} labelledBy={titleId} variant="form">
      {user && <ResetPasswordForm key={user.id} user={user} titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function ResetPasswordForm({
  user,
  titleId,
  onClose,
}: {
  user: UserAccount;
  titleId: string;
  onClose: () => void;
}) {
  const [password, setPassword] = useState(() => generatePassword());
  /** Set once the reset succeeded: the password is shown once so the admin can hand it over. */
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resetPassword = useResetPassword();
  useDialogLock(resetPassword.isPending);
  const notify = useNotify();

  const invalid = password.length < 8;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setError(null);
    try {
      await resetPassword.mutateAsync({ id: user.id, newPassword: password });
      notify('รีเซ็ตรหัสผ่านแล้ว');
      setSaved(password);
    } catch (err) {
      setError(errorMessage(err, 'รีเซ็ตรหัสผ่านไม่สำเร็จ'));
    }
  };

  if (saved) {
    return (
      <div className={MODAL_CARD_FORM}>
        <div className={MODAL_HEAD}>
          <h2 id={titleId} className={MODAL_TITLE}>
            รีเซ็ตรหัสผ่านแล้ว
          </h2>
        </div>
        <p className={`${MODAL_DESC} text-ink`}>
          {user.name} · {user.username}
        </p>
        <PasswordHandover password={saved} />
        <p className={MODAL_DESC}>ผู้ใช้นี้ถูกออกจากระบบทุกอุปกรณ์แล้ว</p>
        <div className={MODAL_ACTIONS}>
          <button type="button" className={btn('primary')} onClick={onClose}>
            เสร็จสิ้น
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          รีเซ็ตรหัสผ่าน
        </h2>
      </div>
      <div className={FORM_GRID}>
        <p className={`${MODAL_DESC} text-ink`}>
          {user.name} · {user.username}
        </p>
        <div className={FIELD}>
          <label htmlFor={`${titleId}-password`} className={FIELD_LABEL}>
            รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
          </label>
          <div className="flex items-stretch gap-2">
            <input
              id={`${titleId}-password`}
              className={`${INPUT} ${MONO}`}
              name="newPassword"
              autoComplete="new-password"
              spellCheck={false}
              maxLength={200}
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
            <button
              type="button"
              className={`${btn('secondary')} flex-none`}
              onClick={() => setPassword(generatePassword())}
            >
              สร้างใหม่
            </button>
          </div>
        </div>
        <p className="text-caption text-sub">ผู้ใช้จะถูกออกจากระบบทุกอุปกรณ์ทันทีที่ยืนยัน</p>
        {error && (
          <p className={PREVIEW_WARN} role="alert">
            {error}
          </p>
        )}
      </div>
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose}>
          ยกเลิก
        </button>
        <button type="submit" className={btn('primary')} disabled={resetPassword.isPending || invalid}>
          {resetPassword.isPending ? 'กำลังบันทึก…' : 'รีเซ็ตรหัสผ่าน'}
        </button>
      </div>
    </form>
  );
}
