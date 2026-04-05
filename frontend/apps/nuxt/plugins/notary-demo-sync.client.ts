/** Clear sandbox notary cookies when the IdP session is not notary (logout / role loss). */
export default defineNuxtPlugin(() => {
  const { isSignedIn, isNotary } = useAuthSession();

  watch(
    () => [isSignedIn.value, isNotary.value] as const,
    async ([signed, notary]) => {
      if (!signed || !notary) {
        try {
          await clearNotaryDemoCookies();
        } catch {
          /* ignore */
        }
      }
    },
    { immediate: true },
  );
});
