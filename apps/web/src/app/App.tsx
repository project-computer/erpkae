import { LoginScreen, useAuth } from '@/modules/auth';
import { SK_BLOCK, SK_LINE, SK_WIDTH } from '@/shared/components/ui/styles';
import { Console } from './Console';
import { useTheme } from './providers/ThemeProvider';

/** Auth gate: session check skeleton → login card → authenticated console. */
export default function App() {
  const { checking, user, signIn } = useAuth();
  const theme = useTheme();

  if (checking) {
    return (
      <main
        className="grid min-h-dvh place-items-center p-6"
        aria-busy="true"
        aria-label="กำลังตรวจสอบเซสชัน"
      >
        <div className="w-full max-w-[380px] rounded-container border border-line bg-surface p-7">
          <span className={`${SK_LINE} ${SK_WIDTH.w60}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w90}`} />
          <span className={SK_BLOCK} />
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <LoginScreen onLogin={signIn} themeMode={theme.mode} onThemeMode={theme.setMode} />
    );
  }

  return <Console />;
}
