import "server-only";

/**
 * Pluggable EN↔FR translation. Uses DeepL when DEEPL_API_KEY is set; otherwise a
 * stub that returns the original text flagged as untranslated.
 */
export interface TranslationResult { text: string; provider: "deepl" | "stub" }

export interface Translator {
  translate(text: string, target: "en" | "fr"): Promise<TranslationResult>;
}

const deepl: Translator = {
  async translate(text, target) {
    const key = process.env.DEEPL_API_KEY!;
    const host = key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
    const res = await fetch(`${host}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: [text], target_lang: target === "fr" ? "FR" : "EN-GB" }),
    });
    if (!res.ok) throw new Error(`translation failed: ${res.status}`);
    const json = (await res.json()) as { translations: { text: string }[] };
    return { text: json.translations[0]?.text ?? text, provider: "deepl" };
  },
};

/** Demo stub: a small phrase table so the UI can be exercised end to end. */
const PHRASES: [RegExp, string, string][] = [
  [/^bonjour/i, "Hello", "Bonjour"],
  [/merci/i, "Thank you", "Merci"],
];
const stub: Translator = {
  async translate(text, target) {
    const hit = PHRASES.find(([re]) => re.test(text));
    const prefix = target === "fr" ? "[FR · démo]" : "[EN · demo]";
    return { text: hit ? `${prefix} ${target === "en" ? hit[1] : hit[2]}… ${text}` : `${prefix} ${text}`, provider: "stub" };
  },
};

export function getTranslator(): Translator {
  return process.env.DEEPL_API_KEY ? deepl : stub;
}
