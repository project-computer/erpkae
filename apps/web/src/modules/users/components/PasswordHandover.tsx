import { FORM_GRID } from '@/shared/components/form/styles';
import { MONO, btn } from '@/shared/components/ui/styles';
import { useToast } from '@/shared/hooks/useToast';

/**
 * A freshly generated password, shown once with a copy action. The admin hands it to the
 * colleague, who changes it after signing in.
 */
export function PasswordHandover({ password }: { password: string }) {
  const { notify } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      notify('คัดลอกรหัสผ่านแล้ว');
    } catch {
      notify('คัดลอกไม่สำเร็จ กรุณาคัดลอกจากช่องรหัสผ่าน', 'danger');
    }
  };

  return (
    <div className={FORM_GRID}>
      <div className="flex items-stretch gap-2">
        <code
          className={`${MONO} flex min-h-[34px] min-w-0 flex-1 items-center overflow-x-auto rounded-control border border-line bg-canvas px-2.5 text-small text-ink select-all`}
        >
          {password}
        </code>
        <button type="button" className={`${btn('secondary')} flex-none`} onClick={() => void copy()}>
          คัดลอก
        </button>
      </div>
      <p className="text-caption text-sub">ส่งรหัสผ่านนี้ให้ผู้ใช้ · แสดงครั้งเดียว</p>
    </div>
  );
}
