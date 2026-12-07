import type { SVGProps } from "react";
import { CHILD_AVATARS, type ChildAvatarKey } from "../domain/child-avatar";
import { CHILD_AVATAR_ASSETS } from "../domain/child-avatar-assets";

const avatarImages = CHILD_AVATAR_ASSETS;

export function ChildAvatar({ tone = "fox", ...props }: SVGProps<SVGSVGElement> & { tone?: ChildAvatarKey }) {
  return <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" data-mascot={tone} {...props}>
    <image href={avatarImages[tone]} x="0" y="0" width="96" height="96" preserveAspectRatio="xMidYMid meet" />
  </svg>;
}

export function FoxAvatar(props: SVGProps<SVGSVGElement>) { return <ChildAvatar tone="fox" {...props} />; }
export function MouseAvatar({ bow: _bow = true, ...props }: SVGProps<SVGSVGElement> & { bow?: boolean }) { return <ChildAvatar tone="mouse" {...props} />; }

export function AvatarPicker({ selected, onSelect, disabled = false, label = "Tier-Avatar auswählen" }: {
  selected: ChildAvatarKey;
  onSelect: (avatar: ChildAvatarKey) => void;
  disabled?: boolean;
  label?: string;
}) {
  return <div className="child-avatar-picker" role="group" aria-label={label}>
    {CHILD_AVATARS.map(({ key, label: name }) => <button key={key} type="button" className={`avatar-choice${selected === key ? " active" : ""}`} aria-pressed={selected === key} disabled={disabled} onClick={() => onSelect(key)}>
      <ChildAvatar tone={key} />
      <span>{name}</span>
    </button>)}
  </div>;
}

export function FamilyMascots({ firstTone = "fox", secondTone = "mouse", ...props }: SVGProps<SVGSVGElement> & { firstTone?: ChildAvatarKey; secondTone?: ChildAvatarKey }) {
  return <svg viewBox="0 0 176 112" fill="none" aria-hidden="true" {...props}>
    <path d="M88 96 30 55C5 36 28 7 52 21l36 23 36-23c24-14 47 15 22 34L88 96Z" fill="#3A263A" stroke="#FF827D" strokeWidth="3"/>
    <ellipse cx="89" cy="96" rx="55" ry="9" fill="#090D1B" opacity=".55"/>
    <svg x="37" y="23" width="83" height="83" viewBox="0 0 96 96"><image href={avatarImages[firstTone]} width="96" height="96"/></svg>
    <svg x="91" y="47" width="58" height="58" viewBox="0 0 96 96"><image href={avatarImages[secondTone]} width="96" height="96"/></svg>
    <path d="m148 39 2 4 5 2-5 2-2 5-2-5-5-2 5-2 2-4Z" fill="#FDBA75"/>
  </svg>;
}
