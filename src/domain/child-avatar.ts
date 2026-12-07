export const CHILD_AVATARS = [
  { key: "fox", label: "Fuchs" },
  { key: "mouse", label: "Maus" },
  { key: "dog", label: "Hund" },
  { key: "cat", label: "Katze" },
  { key: "rabbit", label: "Hase" },
  { key: "bear", label: "Bär" },
  { key: "lion", label: "Löwe" },
  { key: "penguin", label: "Pinguin" },
  { key: "raccoon", label: "Waschbär" },
] as const;

export type ChildAvatarKey = (typeof CHILD_AVATARS)[number]["key"];

const validAvatars = new Set<string>(CHILD_AVATARS.map(({ key }) => key));

export function defaultChildAvatar(firstName: string): ChildAvatarKey {
  return firstName.trim().toLocaleLowerCase("de-DE") === "leni" ? "mouse" : "fox";
}

export function childAvatarFor(child: { first_name: string; avatar_key?: string | null }): ChildAvatarKey {
  return child.avatar_key && validAvatars.has(child.avatar_key)
    ? child.avatar_key as ChildAvatarKey
    : defaultChildAvatar(child.first_name);
}
