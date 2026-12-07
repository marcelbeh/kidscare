import type { SVGProps } from "react";

export type MascotTone = "emma" | "leni";
export const mascotForChild = (name: string): MascotTone => name.trim().toLowerCase() === "leni" ? "leni" : "emma";

export function FoxAvatar(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" data-mascot="emma-fox" {...props}>
    <path d="M10 29 7 8c0-2 2-3 4-1l14 11a28 28 0 0 1 14 0L53 7c2-1 4 0 4 2l-3 21c-1 16-10 26-22 26S11 45 10 29Z" fill="#F79445" stroke="#351D2A" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="m11 12 10 9-7 3-3-12Zm42-1L43 21l7 3 3-13Z" fill="#D96743"/>
    <path d="M14 30c5 1 9 5 12 11 2 4 5 7 6 7s4-3 6-7c3-6 7-10 12-11-2 13-8 20-18 20s-16-7-18-20Z" fill="#FFE8CF"/>
    <path d="M21 31c2-3 5-4 8-2m6 0c3-2 6-1 8 2" stroke="#351D2A" strokeWidth="2.6" strokeLinecap="round"/>
    <path d="M29 40c2-2 4-2 6 0l-3 3-3-3Z" fill="#512638"/><path d="M27 44c2 2 8 2 10 0" stroke="#A34C45" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="m16 42 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" fill="#FFE3A5"/>
  </svg>;
}

export function MouseAvatar({ bow = true, ...props }: SVGProps<SVGSVGElement> & { bow?: boolean }) {
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" data-mascot="leni-mouse" {...props}>
    <circle cx="15" cy="21" r="12" fill="#EF9BAA" stroke="#503044" strokeWidth="2.4"/><circle cx="49" cy="21" r="12" fill="#EF9BAA" stroke="#503044" strokeWidth="2.4"/>
    <circle cx="15" cy="21" r="6.4" fill="#FFE0E2"/><circle cx="49" cy="21" r="6.4" fill="#FFE0E2"/>
    <path d="M11 38c0-13 9-22 21-22s21 9 21 22c0 12-8 20-21 20S11 50 11 38Z" fill="#F3A0AE" stroke="#503044" strokeWidth="2.4"/>
    <path d="M16 39c0-7 6-12 16-12s16 5 16 12c0 9-6 14-16 14s-16-5-16-14Z" fill="#FFF0DC"/>
    <path d="M23 37c1.6-2 4.2-2 5.8 0m6.4 0c1.6-2 4.2-2 5.8 0" stroke="#503044" strokeWidth="2.4" strokeLinecap="round"/>
    <ellipse cx="32" cy="43" rx="3.2" ry="2.4" fill="#B65470"/><path d="M29 47c1.4 1.8 4.6 1.8 6 0" stroke="#A65268" strokeWidth="1.6" strokeLinecap="round"/>
    <circle cx="20" cy="43" r="2.1" fill="#F3A0AE"/><circle cx="44" cy="43" r="2.1" fill="#F3A0AE"/>
    {bow && <g stroke="#8F405B" strokeWidth="1.5" strokeLinejoin="round"><path d="M43 14c-6-6-11 0-5 5-6 5-1 11 5 5 6 6 11 0 5-5 6-5 1-11-5-5Z" fill="#FFCFD9"/><circle cx="43" cy="19" r="2.2" fill="#D66F88"/></g>}
  </svg>;
}

export function ChildAvatar({ tone = "emma", ...props }: SVGProps<SVGSVGElement> & { tone?: MascotTone }) {
  return tone === "leni" ? <MouseAvatar {...props} /> : <FoxAvatar {...props} />;
}

export function FamilyMascots(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 176 112" fill="none" aria-hidden="true" {...props}>
    <path d="M88 96 30 55C5 36 28 7 52 21l36 23 36-23c24-14 47 15 22 34L88 96Z" fill="#3A263A" stroke="#FF827D" strokeWidth="3"/>
    <ellipse cx="89" cy="96" rx="55" ry="9" fill="#090D1B" opacity=".55"/>
    <svg x="37" y="23" width="83" height="83" viewBox="0 0 64 64"><FoxAvatar width="64" height="64"/></svg>
    <svg x="91" y="47" width="58" height="58" viewBox="0 0 64 64"><MouseAvatar width="64" height="64"/></svg>
    <path d="m148 39 2 4 5 2-5 2-2 5-2-5-5-2 5-2 2-4Z" fill="#FDBA75"/>
  </svg>;
}
