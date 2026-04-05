import en from "../src/messages/en";
import ru from "../src/messages/ru";
import kk from "../src/messages/kk";

type NestedRecord = { [key: string]: string | NestedRecord };

function flattenKeys(obj: NestedRecord, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null) {
      keys.push(...flattenKeys(value as NestedRecord, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

const locales = { en, ru, kk } as Record<string, NestedRecord>;
const referenceKeys = flattenKeys(en as unknown as NestedRecord);

let hasErrors = false;

for (const [locale, messages] of Object.entries(locales)) {
  if (locale === "en") continue;

  const localeKeys = new Set(flattenKeys(messages));
  const missing = referenceKeys.filter((k) => !localeKeys.has(k));
  const extra = [...localeKeys].filter((k) => !referenceKeys.includes(k));

  if (missing.length > 0) {
    hasErrors = true;
    console.error(`\n❌ ${locale}: ${missing.length} missing keys:`);
    for (const key of missing) {
      console.error(`   - ${key}`);
    }
  }

  if (extra.length > 0) {
    console.warn(`\n⚠️  ${locale}: ${extra.length} extra keys:`);
    for (const key of extra) {
      console.warn(`   - ${key}`);
    }
  }

  if (missing.length === 0 && extra.length === 0) {
    console.log(`✅ ${locale}: all ${referenceKeys.length} keys present`);
  }
}

console.log(`\n📊 Reference (en): ${referenceKeys.length} keys total`);

if (hasErrors) {
  process.exit(1);
}
