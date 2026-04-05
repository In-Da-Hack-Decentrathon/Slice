/**
 * Auth UI copy — native app strings per [STA-82](/STA/issues/STA-82) §7 (JSON-first Kratos flows; no duplicate matrix in Kratos templates).
 * Locales: EN primary, ES secondary (BA [STA-83](/STA/issues/STA-83)).
 */
export type AuthLocale = "en" | "es";

export const authLocales: AuthLocale[] = ["en", "es"];

const en = {
    "locale.label": "Language",
    "nav.login": "Sign in",
    "nav.register": "Create account",
    "nav.recovery": "Account recovery",
    "nav.stepUp": "Verify it’s you",
    "login.title": "Sign in",
    "login.lede":
      "Session establishes L2 (who you are). High-risk actions need an extra step (L3 / step-up).",
    "login.email": "Email",
    "login.password": "Password",
    "login.submit": "Continue",
    "login.pending": "Signing in…",
    "register.title": "Create account",
    "register.lede": "Registration runs through Kratos self-service flows in production; this is a UI shell.",
    "register.email": "Email",
    "register.password": "Password",
    "register.submit": "Create account",
    "register.pending": "Creating…",
    "recovery.title": "Account recovery",
    "recovery.lede":
      "We’ll email a recovery link in production. Here we only confirm the request shape.",
    "recovery.email": "Email",
    "recovery.submit": "Send recovery link",
    "recovery.pending": "Sending…",
    "recovery.done": "If that email exists, you’ll get instructions shortly.",
    "stepUp.title": "Verify it’s you",
    "stepUp.lede":
      "Step-up raises your authenticator assurance (AAL) for sensitive actions (L3).",
    "stepUp.ledeDemoSuffix": "Demo code: 123456.",
    "stepUp.code": "Authenticator code",
    "stepUp.submit": "Verify",
    "stepUp.pending": "Verifying…",
    "session.l2": "L2 — signed in",
    "session.l3": "L3 — step-up active",
    "session.l3Expired": "Step-up expired — verify again for sensitive actions.",
    "session.guest": "Not signed in",
    "session.logout": "Sign out",
    "session.aal1": "AAL1 (password / session only)",
    "session.aal2": "AAL2 (MFA / step-up)",
    "demo.sensitiveTitle": "Sensitive action (demo)",
    "demo.sensitiveBody":
      "Changing payout details or disabling MFA would require step-up per ADR §4.",
    "demo.sensitiveCta": "Simulate sensitive change",
    "demo.needLogin": "Sign in first to test step-up.",
    "demo.needStepUp": "Verify with MFA to continue.",
    "demo.goStepUp": "Go to step-up",
    "demo.success": "Step-up satisfied — action allowed (demo).",
    "error.auth.email_required": "Enter your email.",
    "error.auth.password_required": "Enter your password.",
    "error.auth.invalid_totp": "That code didn’t work. Try again.",
    "error.auth.demo_totp_disabled":
      "Demo step-up is off in this environment. Use development mode or an approved staging flag.",
    "error.generic": "Something went wrong. Try again.",
} as const;

const es = {
    "locale.label": "Idioma",
    "nav.login": "Iniciar sesión",
    "nav.register": "Crear cuenta",
    "nav.recovery": "Recuperar cuenta",
    "nav.stepUp": "Verificar identidad",
    "login.title": "Iniciar sesión",
    "login.lede":
      "La sesión establece L2 (quién eres). Las acciones de alto riesgo requieren un paso extra (L3).",
    "login.email": "Correo",
    "login.password": "Contraseña",
    "login.submit": "Continuar",
    "login.pending": "Iniciando sesión…",
    "register.title": "Crear cuenta",
    "register.lede":
      "El registro usará flujos Kratos en producción; esto es solo la interfaz.",
    "register.email": "Correo",
    "register.password": "Contraseña",
    "register.submit": "Crear cuenta",
    "register.pending": "Creando…",
    "recovery.title": "Recuperar cuenta",
    "recovery.lede":
      "Enviaremos un enlace por correo en producción. Aquí solo confirmamos el formulario.",
    "recovery.email": "Correo",
    "recovery.submit": "Enviar enlace",
    "recovery.pending": "Enviando…",
    "recovery.done": "Si ese correo existe, recibirás instrucciones pronto.",
    "stepUp.title": "Verificar identidad",
    "stepUp.lede":
      "El paso adicional sube tu nivel de garantía (AAL) para acciones sensibles (L3).",
    "stepUp.ledeDemoSuffix": "Código demo: 123456.",
    "stepUp.code": "Código del autenticador",
    "stepUp.submit": "Verificar",
    "stepUp.pending": "Verificando…",
    "session.l2": "L2 — sesión iniciada",
    "session.l3": "L3 — verificación activa",
    "session.l3Expired":
      "La verificación expiró — vuelve a verificar para acciones sensibles.",
    "session.guest": "Sin sesión",
    "session.logout": "Cerrar sesión",
    "session.aal1": "AAL1 (solo contraseña / sesión)",
    "session.aal2": "AAL2 (MFA / paso adicional)",
    "demo.sensitiveTitle": "Acción sensible (demo)",
    "demo.sensitiveBody":
      "Cambiar datos de pago o desactivar MFA requeriría paso adicional según ADR §4.",
    "demo.sensitiveCta": "Simular cambio sensible",
    "demo.needLogin": "Inicia sesión para probar el paso adicional.",
    "demo.needStepUp": "Verifica con MFA para continuar.",
    "demo.goStepUp": "Ir a verificación",
    "demo.success": "Verificación lista — acción permitida (demo).",
    "error.auth.email_required": "Introduce tu correo.",
    "error.auth.password_required": "Introduce tu contraseña.",
    "error.auth.invalid_totp": "Ese código no es válido. Inténtalo de nuevo.",
    "error.auth.demo_totp_disabled":
      "El paso demo está desactivado en este entorno. Usa modo desarrollo o un flag de staging aprobado.",
    "error.generic": "Algo salió mal. Inténtalo de nuevo.",
} as const;

export const authMessages = { en, es } as const;

export type AuthMessageKey = keyof typeof en;
