import { useState, type FormEvent } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import { ThemeControl } from './ThemeControl';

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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-name" translate="no">
            ERPKAE
          </span>
          <span className="brand-sub">Construction ERP</span>
        </div>

        <h1 className="auth-title">เข้าสู่ระบบ</h1>

        <form className="auth-form" onSubmit={(e) => void submit(e)}>
          <label className="field">
            <span className="field-label">ชื่อผู้ใช้</span>
            <input
              className="input ui-field"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">รหัสผ่าน</span>
            <input
              className="input ui-field"
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && (
            <p className="preview-warn" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="ui-press ui-focus btn btn-primary btn-lg"
            disabled={busy}
          >
            {busy ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <div className="auth-demo">
          <p className="field-label">บัญชีเดโม · รหัสผ่าน demo1234</p>
          <div className="auth-accounts">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.username}
                type="button"
                className="ui-press ui-focus auth-account"
                onClick={() => {
                  setUsername(a.username);
                  setPassword('demo1234');
                }}
              >
                <span>{a.username}</span>
                <span className="auth-account-role">{a.role}</span>
              </button>
            ))}
          </div>
        </div>

        <ThemeControl mode={themeMode} onChange={onThemeMode} />
      </div>
    </main>
  );
}
