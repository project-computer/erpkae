import { useState, type FormEvent } from 'react';
import { Icon } from '@/shared/components/ui/Icon';
import { ThemeControl } from '@/shared/components/ui/ThemeControl';
import { btn } from '@/shared/components/ui/styles';
import { FIELD, FIELD_LABEL, INPUT, PREVIEW_WARN } from '@/shared/components/form/styles';
import { useHealth } from '@/shared/hooks/useHealth';
import { errorMessage } from '@/shared/lib/errors';
import type { ThemeMode } from '@/shared/types/theme';

const DEMO_ACCOUNTS = [
  { username: 'somchai', role: 'นายช่าง' },
  { username: 'niran', role: 'คลังสินค้า' },
  { username: 'ploy', role: 'ออฟฟิศ' },
  { username: 'krit', role: 'ผู้บริหาร' },
];

type Props = {
  onLogin: (username: string, password: string) => Promise<void>;
  themeMode: ThemeMode;
  onThemeMode: (mode: ThemeMode) => void;
};

export function LoginScreen({ onLogin, themeMode, onThemeMode }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The shortcuts only appear when the API says this database holds demo data (`GET /health`),
  // so a deployment with real accounts never advertises a password, whatever the build mode.
  const { health, online, checking: checkingHealth } = useHealth();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(errorMessage(err, 'เชื่อมต่อ API ไม่ได้ กรุณาลองใหม่'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6">
      <div className="w-full max-w-[380px] rounded-container border border-line bg-surface p-7">
        <div className="mb-6 flex items-center gap-2.5">
          <span
            className="grid h-[34px] w-[34px] flex-none place-items-center rounded-nav bg-action text-on-action"
            aria-hidden="true"
          >
            <Icon name="inventory" size={18} />
          </span>
          <div className="min-w-0">
            <span
              className="block text-[15px] leading-tight font-bold tracking-[0.02em]"
              translate="no"
            >
              ERPKAE
            </span>
            <span className="mt-0.5 block text-caption text-sub">Construction ERP</span>
          </div>
        </div>

        <h1 className="mb-4 text-display">เข้าสู่ระบบ</h1>

        <form className="flex flex-col gap-3.5" onSubmit={(e) => void submit(e)}>
          <label className={FIELD}>
            <span className={FIELD_LABEL}>ชื่อผู้ใช้</span>
            <input
              className={INPUT}
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className={FIELD}>
            <span className={FIELD_LABEL}>รหัสผ่าน</span>
            <input
              className={INPUT}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <p className={PREVIEW_WARN} role="alert">
              {error}
            </p>
          )}
          <button type="submit" className={`${btn('primary', 'lg')} mt-1 w-full`} disabled={busy}>
            {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {!checkingHealth && !online && (
          <p className={`${PREVIEW_WARN} mt-3`} role="alert">
            เชื่อมต่อ API ไม่ได้
          </p>
        )}

        {health?.demo && (
          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4">
            <p className={FIELD_LABEL}>บัญชีเดโม · รหัสผ่าน demo1234</p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.username}
                  type="button"
                  className="ui-press ui-focus inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 font-sans text-label font-medium text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong hover:bg-muted"
                  onClick={() => {
                    setUsername(a.username);
                    setPassword('demo1234');
                  }}
                >
                  <span>{a.username}</span>
                  <span className="font-normal text-sub">{a.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <span className="text-caption text-sub">ธีม</span>
          <ThemeControl mode={themeMode} onChange={onThemeMode} />
        </div>
      </div>
    </main>
  );
}
