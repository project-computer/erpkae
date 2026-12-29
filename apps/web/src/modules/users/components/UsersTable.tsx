import { ROLE_LABEL, type UserAccount } from '@/modules/auth';
import {
  ACTIONS_COL_WIDE,
  DATA_CARD,
  DATA_CARD_NAME,
  DATA_CARD_ROW,
  DATA_CARD_TOP,
  MINI,
  ROW_ACTIONS,
  TABLE,
  TABLE_BODY,
  TABLE_WRAP,
  TD,
  TH,
  TH_ACTIONS,
} from '@/shared/components/data-table/styles';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import {
  PANEL,
  PANEL_BODY,
  PANEL_COUNT,
  PANEL_HEAD,
  PANEL_TITLE,
  SK_LINE,
  SK_WIDTH,
  STATUS,
  STATUS_MARK,
  STATUS_TONE,
} from '@/shared/components/ui/styles';
import { dateText, num } from '@/shared/utils/format';

type Props = {
  users: UserAccount[];
  loading: boolean;
  /** The signed-in admin: their own account cannot be deactivated. */
  currentUserId: string | undefined;
  onResetPassword: (user: UserAccount) => void;
  onSetActive: (user: UserAccount, active: boolean) => void;
};

/** Active accounts are usable; deactivated ones keep their history but cannot sign in. */
function AccountStatus({ active }: { active: boolean }) {
  return (
    <span className={STATUS}>
      <span
        className={`${STATUS_MARK} ${active ? STATUS_TONE.success : STATUS_TONE.neutral}`}
        aria-hidden="true"
      >
        {active ? '✓' : '–'}
      </span>
      {active ? 'ใช้งาน' : 'ระงับ'}
    </span>
  );
}

type ActionsProps = {
  user: UserAccount;
  isSelf: boolean;
  onResetPassword: (user: UserAccount) => void;
  onSetActive: (user: UserAccount, active: boolean) => void;
};

function RowActions({ user, isSelf, onResetPassword, onSetActive }: ActionsProps) {
  return (
    <div className={ROW_ACTIONS}>
      <button
        type="button"
        className={MINI}
        aria-label={`รีเซ็ตรหัสผ่าน ${user.name}`}
        onClick={() => onResetPassword(user)}
      >
        รหัสผ่าน
      </button>
      {!isSelf && (
        <button
          type="button"
          className={MINI}
          aria-label={`${user.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'} ${user.name}`}
          onClick={() => onSetActive(user, !user.active)}
        >
          {user.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
        </button>
      )}
    </div>
  );
}

/** Desktop table + mobile record cards for the staff accounts. */
export function UsersTable({
  users,
  loading,
  currentUserId,
  onResetPassword,
  onSetActive,
}: Props) {
  const actions = (user: UserAccount) => (
    <RowActions
      user={user}
      isSelf={user.id === currentUserId}
      onResetPassword={onResetPassword}
      onSetActive={onSetActive}
    />
  );

  return (
    <section className={`${PANEL} mt-5`} aria-label="บัญชีผู้ใช้">
      <div className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>บัญชีผู้ใช้</h2>
        <span className={PANEL_COUNT}>{num(users.length)}</span>
      </div>

      {loading ? (
        <div className={PANEL_BODY}>
          <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
        </div>
      ) : users.length === 0 ? (
        <div className={PANEL_BODY}>
          <EmptyState title="ยังไม่มีผู้ใช้" />
        </div>
      ) : (
        <>
          <div className={`${TABLE_WRAP} hidden md:block`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>ชื่อ</th>
                  <th className={TH}>ชื่อผู้ใช้</th>
                  <th className={TH}>บทบาท</th>
                  <th className={TH}>สถานะ</th>
                  <th className={TH}>เพิ่มเมื่อ</th>
                  <th className={TH_ACTIONS}>จัดการ</th>
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className={`${TD} font-semibold`}>{user.name}</td>
                    <td className={`${TD} text-sub`}>{user.username}</td>
                    <td className={TD}>{ROLE_LABEL[user.role]}</td>
                    <td className={TD}>
                      <AccountStatus active={user.active} />
                    </td>
                    <td className={`${TD} whitespace-nowrap text-sub`}>{dateText(user.createdAt)}</td>
                    <td className={`${TD} ${ACTIONS_COL_WIDE}`}>{actions(user)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="md:hidden">
            {users.map((user) => (
              <div key={user.id} className={DATA_CARD}>
                <div className={DATA_CARD_TOP}>
                  <div className="min-w-0">
                    <div className={DATA_CARD_NAME}>{user.name}</div>
                    <div className="text-caption text-sub">{user.username}</div>
                  </div>
                  <AccountStatus active={user.active} />
                </div>
                <div className={DATA_CARD_ROW}>
                  <span>บทบาท</span>
                  <span className="text-ink">{ROLE_LABEL[user.role]}</span>
                </div>
                <div className={DATA_CARD_ROW}>
                  <span>เพิ่มเมื่อ</span>
                  <span>{dateText(user.createdAt)}</span>
                </div>
                <div className={`${ROW_ACTIONS} mt-2 justify-start`}>{actions(user)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
