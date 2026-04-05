import {
  authLocales,
  authMessages,
  type AuthLocale,
  type AuthMessageKey,
} from "~/utils/authMessages";

const LOCALE_KEY = "decentraphon.auth.locale";

export function useAuthI18n() {
  const locale = useState<AuthLocale>("auth.i18n.locale", () => "en");

  if (import.meta.client) {
    onMounted(() => {
      const stored = localStorage.getItem(LOCALE_KEY) as AuthLocale | null;
      if (stored && authLocales.includes(stored)) {
        locale.value = stored;
      }
    });
  }

  function setLocale(next: AuthLocale) {
    locale.value = next;
    if (import.meta.client) {
      localStorage.setItem(LOCALE_KEY, next);
    }
  }

  function t(key: AuthMessageKey): string {
    return authMessages[locale.value][key];
  }

  /** Translate API error `id` strings (must exist in auth message tables). */
  function te(key: string): string {
    const pack = authMessages[locale.value];
    return key in pack ? pack[key as AuthMessageKey] : key;
  }

  return { locale, authLocales, setLocale, t, te };
}
