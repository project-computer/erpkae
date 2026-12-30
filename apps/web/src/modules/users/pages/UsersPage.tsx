import { useState } from 'react';
import { useAuth, type UserAccount } from '@/modules/auth';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import {
  CONFIRM_ROW,
  CONFIRM_ROWS,
  MODAL_DESC,
  btn,
} from '@/shared/components/ui/styles';
import { PREVIEW_WARN } from '@/shared/components/form/styles';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { AddUserDialog } from '../components/AddUserDialog';
import { ResetPasswordDialog } from '../components/ResetPasswordDialog';
import { UsersTable } from '../components/UsersTable';
import { useSetUserActive, useUsers } from '../hooks/useUsers';
import { canManageUsers } from '../permissions';

const EMPTY_USERS: UserAccount[] = [];

type ToggleState = { user: UserAccount; active: boolean };

/** Admin-only account management: create, reset a password, deactivate and reactivate. */
export function UsersPage() {
  const { user: me } = useAuth();
  const usersQuery = useUsers();
  const setUserActive = useSetUserActive();
  const { notify } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [resetting, setResetting] = useState<UserAccount | null>(null);
  const [toggling, setToggling] = useState<ToggleState | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const users = usersQuery.data ?? EMPTY_USERS;

  const askToggle = (user: UserAccount, active: boolean) => {
    setToggleError(null);
    setToggling({ user, active });
  };

  const cancelToggle = () => {
    setToggling(null);
    setToggleError(null);
  };

  const confirmToggle = async () => {
    if (!toggling) return;
    setToggleError(null);
    try {
      await setUserActive.mutateAsync({ id: toggling.user.id, active: toggling.active });
      notify(
        toggling.active
          ? `เปิดใช้งาน ${toggling.user.name} แล้ว`
          : `ปิดใช้งาน ${toggling.user.name} แล้ว`
      );
      setToggling(null);
    } catch (err) {
      setToggleError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  if (!me || !canManageUsers(me.role)) return null;

  return (
    <>
      <PageHeader
        title="ผู้ใช้งาน"
        icon="users"
        sub="จัดการบัญชีและสิทธิ์การใช้งานของทีมงานในโครงการ"
        actions={
          <button type="button" className={btn('primary')} onClick={() => setAddOpen(true)}>
            เพิ่มผู้ใช้
          </button>
        }
      />

      {usersQuery.error ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(usersQuery.error, 'โหลดรายชื่อผู้ใช้ไม่สำเร็จ')}
          onRetry={() => void usersQuery.refetch()}
        />
      ) : (
        <UsersTable
          users={users}
          loading={usersQuery.isLoading}
          currentUserId={me.id}
          onResetPassword={setResetting}
          onSetActive={askToggle}
        />
      )}

      <AddUserDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />

      <ConfirmDialog
        open={toggling !== null}
        title={toggling?.active ? 'เปิดใช้งานบัญชี' : 'ปิดใช้งานบัญชี'}
        confirmLabel={toggling?.active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
        tone={toggling?.active ? 'primary' : 'danger'}
        pending={setUserActive.isPending}
        onConfirm={() => void confirmToggle()}
        onCancel={cancelToggle}
      >
        {toggling && (
          <>
            <p className={MODAL_DESC}>
              {toggling.active
                ? 'ผู้ใช้เข้าสู่ระบบได้อีกครั้งด้วยรหัสผ่านเดิม'
                : 'ผู้ใช้จะถูกออกจากระบบทันทีและเข้าสู่ระบบไม่ได้อีก บัญชีและประวัติยังอยู่'}
            </p>
            <div className={CONFIRM_ROWS}>
              <div className={CONFIRM_ROW}>
                <span className="text-sub">ผู้ใช้</span>
                <span className="text-right font-semibold">{toggling.user.name}</span>
              </div>
              <div className={CONFIRM_ROW}>
                <span className="text-sub">ชื่อผู้ใช้</span>
                <span className="text-right font-semibold tabular-nums">
                  {toggling.user.username}
                </span>
              </div>
            </div>
            {toggleError && (
              <p className={PREVIEW_WARN} role="alert">
                {toggleError}
              </p>
            )}
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
