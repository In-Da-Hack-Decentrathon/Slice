export default defineNuxtPlugin(() => {
  const router = useRouter();

  router.beforeEach((to) => {
    if (to.path === "/onboarding") {
      return true;
    }
    const { isComplete } = useOnboardingState();
    if (!isComplete.value) {
      return {
        path: "/onboarding",
        query:
          to.path !== "/" || Object.keys(to.query).length
            ? { ...to.query, redirect: to.fullPath }
            : to.query,
      };
    }
    return true;
  });
});
