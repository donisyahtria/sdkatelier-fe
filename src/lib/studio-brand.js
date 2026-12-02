// Rebrand text recovered from old drafts while retaining IDs and media references.
export function rebrandLegacyContent(value, field = "") {
  if (typeof value === "string") {
    if (["id", "src", "poster", "images", "instagramUrl"].includes(field)) return value;
    const contact = value.replace(/hello@djiwaruang\.studio/gi, "hello@sdkatelier.id");
    if (field === "email") return contact;
    if (/^(?:https?:|asset:|blob:|\/)/i.test(contact)) return contact;
    return contact.replace(/\bdjiwaruang(?:\s+studio)?\b/gi, "SDK Atelier");
  }
  if (Array.isArray(value)) return value.map((item) => rebrandLegacyContent(item, field));
  if (value && typeof value === "object") return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, rebrandLegacyContent(item, key)]),
  );
  return value;
}
