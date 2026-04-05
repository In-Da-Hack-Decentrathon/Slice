/** Mock BFF: derive capability roles until real IdP claims land (pairs with BE). */
export function deriveMockRoles(email: string): string[] {
  const e = email.toLowerCase();
  if (e.startsWith("notary@") || e.includes("+notary@")) {
    return ["notary"];
  }
  return [];
}
