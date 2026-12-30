import { useId, useState, type FormEvent } from 'react';
import {
  FIELD,
  FIELD_LABEL,
  FIELD_QTY,
  FIELD_ROW,
  FIELD_ROW_ITEM,
  FORM_GRID,
  INPUT,
  PREVIEW_WARN,
} from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import { Select } from '@/shared/components/ui/Select';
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
import { ROLE_OPTIONS } from '../constants';
import { useCreateUser } from '../hooks/useUsers';
import { generatePassword, USERNAME_PATTERN } from '../utils/password';
import { PasswordHandover } from './PasswordHandover';

type Props = {
  open: boolean;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function AddUserDialog({ open, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && <AddUserForm titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function AddUserForm({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [password, setPassword] = useState(() => generatePassword());
  const [error, setError] = useState<string | null>(null);
  /** The password of the account just created: the form stays to show it once. */
  const [created, setCreated] = useState<{ name: string; username: string; password: string } | null>(
    null
  );
  const createUser = useCreateUser();
  useDialogLock(createUser.isPending);
  const notify = useNotify();

  const trimmedName = name.trim();
  const trimmedUsername = username.trim();
  const chosenRole = ROLE_OPTIONS.find((option) => option.value === role)?.value;
  const invalid =
    !trimmedName || !USERNAME_PATTERN.test(trimmedUsername) || !chosenRole || password.length < 8;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid || !chosenRole) return;
    setError(null);
    try {
      await createUser.mutateAsync({
        username: trimmedUsername,
        name: trimmedName,
        role: chosenRole,
        password,
      });
      notify('เพิ่มผู้ใช้แล้ว');
      setCreated({ name: trimmedName, username: trimmedUsername, password });
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  if (created) {
    return (
      <div className={MODAL_CARD_FORM}>
        <div className={MODAL_HEAD}>
          <h2 id={titleId} className={MODAL_TITLE}>
            เพิ่มผู้ใช้แล้ว
          </h2>
        </div>
        <p className={`${MODAL_DESC} text-ink`}>
          {created.name} · {created.username}
        </p>
        <PasswordHandover password={created.password} />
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
          เพิ่มผู้ใช้
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ชื่อ-นามสกุล</span>
          <input
            className={INPUT}
            name="name"
            autoComplete="off"
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </label>
        <div className={FIELD_ROW}>
          <label className={`${FIELD} ${FIELD_ROW_ITEM}`}>
            <span className={FIELD_LABEL}>ชื่อผู้ใช้</span>
            <input
              className={INPUT}
              name="username"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={32}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <div className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
            <span id={`${titleId}-role`} className={FIELD_LABEL}>
              บทบาท
            </span>
            <Select
              value={role}
              options={ROLE_OPTIONS}
              onChange={setRole}
              labelledBy={`${titleId}-role`}
              placeholder="เลือกบทบาท"
              name="role"
            />
          </div>
        </div>
        <div className={FIELD}>
          <label htmlFor={`${titleId}-password`} className={FIELD_LABEL}>
            รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัวอักษร)
          </label>
          <div className="flex items-stretch gap-2">
            <input
              id={`${titleId}-password`}
              className={`${INPUT} ${MONO}`}
              name="password"
              autoComplete="new-password"
              spellCheck={false}
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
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
        <p className="text-caption text-sub">ชื่อผู้ใช้ใช้ a–z, 0–9, จุด, ขีดล่าง หรือขีดกลาง (3–32 ตัว)</p>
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
        <button type="submit" className={btn('primary')} disabled={createUser.isPending || invalid}>
          {createUser.isPending ? 'กำลังบันทึก…' : 'เพิ่มผู้ใช้'}
        </button>
      </div>
    </form>
  );
}
