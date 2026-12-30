import { useState, type FormEvent } from 'react';
import { Icon, type IconName } from '@/shared/components/ui/Icon';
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

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'requisitions',
    title: 'ใบเบิกวัสดุและอนุมัติ',
    text: 'ติดตามสถานะได้ทุกขั้นตอน',
  },
  {
    icon: 'inventory',
    title: 'คลังวัสดุและสต็อก',
    text: 'รู้จำนวนคงเหลือและมูลค่าปัจจุบัน',
  },
  {
    icon: 'budget',
    title: 'งบประมาณและต้นทุน',
    text: 'เห็นการใช้จ่ายจริงเทียบกับแผน',
  },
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
    <main className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-action px-6 py-7 text-on-action sm:px-10 lg:px-14 lg:py-12">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-on-action/10 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-on-action/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt=""
            className="h-11 w-11 flex-none rounded-[12px] ring-1 ring-on-action/20"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <strong
              className="block text-[20px] leading-tight font-bold tracking-[0.02em]"
              translate="no"
            >
              ERPKAE
            </strong>
            <span className="mt-0.5 block text-caption text-on-action/80">Construction ERP</span>
          </div>
        </div>

        <p className="relative mt-6 max-w-[300px] text-[13px] leading-relaxed text-on-action/85 text-pretty lg:hidden">
          จัดการใบเบิกวัสดุ งบประมาณ และคลังวัสดุของโครงการในที่เดียว
        </p>

        <div className="relative mt-10 hidden max-w-[480px] lg:block">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-on-action/75 uppercase">
            Construction operations
          </p>
          <h2 className="mt-3 text-[36px] leading-[1.2] font-bold tracking-[-0.02em] text-balance">
            ระบบบริหารโครงการก่อสร้าง
            <br />
            ครบจบในที่เดียว
          </h2>
          <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-on-action/85 text-pretty">
            จัดการใบเบิกวัสดุ งบประมาณ คลังวัสดุ และทีมงานหน้างาน ให้ทุกฝ่ายเห็นข้อมูลชุดเดียวกัน
          </p>

          <ul className="mt-9 grid gap-3">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="flex items-center gap-3.5 rounded-[12px] border border-on-action/15 bg-on-action/10 px-4 py-3 backdrop-blur-sm"
              >
                <span
                  className="grid h-10 w-10 flex-none place-items-center rounded-[10px] bg-on-action/15"
                  aria-hidden="true"
                >
                  <Icon name={f.icon} size={19} />
                </span>
                <div className="min-w-0">
                  <strong className="block text-[13.5px] font-semibold">{f.title}</strong>
                  <span className="text-caption text-on-action/75">{f.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-8 hidden text-caption text-on-action/70 lg:block">
          สำหรับทีมก่อสร้าง · ข้อมูลตัวอย่างพร้อมทดลองใช้งาน
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-7 flex items-center justify-between gap-3">
            <span className="text-caption font-medium text-sub">ธีมการแสดงผล</span>
            <ThemeControl mode={themeMode} onChange={onThemeMode} />
          </div>

          <div className="mb-7">
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">เข้าสู่ระบบ</h1>
            <p className="mt-1.5 text-sm text-sub text-pretty">
              เข้าใช้งานด้วยบัญชีที่ผู้ดูแลระบบสร้างให้
            </p>
          </div>

          <form className="flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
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
            <button
              type="submit"
              className={`${btn('primary', 'lg')} mt-1 w-full`}
              disabled={busy}
            >
              {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          {!checkingHealth && !online && (
            <p className={`${PREVIEW_WARN} mt-3`} role="alert">
              เชื่อมต่อ API ไม่ได้
            </p>
          )}

          {health?.demo && (
            <div className="mt-7 rounded-[14px] border border-line bg-raised p-4">
              <p className={FIELD_LABEL}>บัญชีเดโม · รหัสผ่าน demo1234</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.username}
                    type="button"
                    className="ui-press ui-focus flex h-10 cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 font-sans text-label font-medium text-ink transition-colors duration-[var(--motion-hover)] ease-color hover:border-line-strong hover:bg-accent"
                    onClick={() => {
                      setUsername(a.username);
                      setPassword('demo1234');
                    }}
                  >
                    <span className="font-semibold">{a.username}</span>
                    <span className="text-caption font-normal text-sub">{a.role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
