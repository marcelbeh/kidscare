import type { SVGProps } from "react";

type FoxTone = "emma" | "leni";

export const foxToneForChild = (name: string): FoxTone => name.trim().toLowerCase() === "leni" ? "leni" : "emma";

export function FoxAvatar({ tone = "emma", ...props }: { tone?: FoxTone } & SVGProps<SVGSVGElement>) {
  const leni = tone === "leni";
  const fur = leni ? "#F28DA3" : "#F79445";
  const ear = leni ? "#D96F8A" : "#D96743";
  const line = "#351D2A";
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" data-fox={leni ? "leni" : "emma"} {...props}>
    <path d="M10 29 7 8c0-2 2-3 4-1l14 11a28 28 0 0 1 14 0L53 7c2-1 4 0 4 2l-3 21c-1 16-10 26-22 26S11 45 10 29Z" fill={fur} stroke={line} strokeWidth="2.5" strokeLinejoin="round"/>
    <path d={leni ? "m12 13 9 8-7 3-2-11Zm40 0-9 8 7 3 2-11Z" : "m11 12 10 9-7 3-3-12Zm42-1-10 10 7 3 3-13Z"} fill={ear}/>
    <path d="M14 30c5 1 9 5 12 11 2 4 5 7 6 7s4-3 6-7c3-6 7-10 12-11-2 13-8 20-18 20s-16-7-18-20Z" fill="#FFE8CF"/>
    {leni ? <path d="M20 31c2-3 5-3 8 0m7 0c3-3 6-3 8 0" stroke={line} strokeWidth="2.5" strokeLinecap="round"/> : <path d="M21 31c2-3 5-4 8-2m6 0c3-2 6-1 8 2" stroke={line} strokeWidth="2.6" strokeLinecap="round"/>}
    <path d="M29 40c2-2 4-2 6 0l-3 3-3-3Z" fill="#512638"/>
    <path d="M27 44c2 2 8 2 10 0" stroke={leni ? "#B8516A" : "#A34C45"} strokeWidth="1.8" strokeLinecap="round"/>
    {leni ? <g stroke="#8D405B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M46 15c2-5 8-4 8 0 0 4-6 7-8 9-2-2-8-5-8-9 0-4 6-5 8 0Z" fill="#FFD3DE"/><path d="M45 15h2"/></g> : <path d="m16 42 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" fill="#FFE3A5"/>}
  </svg>;
}

export function FoxPair(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 176 112" fill="none" aria-hidden="true" {...props}>
    <path d="M88 96 30 55C5 36 28 7 52 21l36 23 36-23c24-14 47 15 22 34L88 96Z" fill="#3A263A" stroke="#FF827D" strokeWidth="3"/>
    <ellipse cx="89" cy="91" rx="48" ry="10" fill="#090D1B" opacity=".55"/>
    <path d="M42 84c-3-21 7-31 22-33 10-1 20 4 25 14-1 16-12 25-28 25-8 0-14-2-19-6Z" fill="#D96C43" stroke="#351D2A" strokeWidth="2"/>
    <path d="M49 73c-1-21 7-36 22-39 14-2 24 11 24 25-1 14-9 23-22 24-11 0-19-3-24-10Z" fill="#F79445" stroke="#351D2A" strokeWidth="2.5"/>
    <path d="m52 57-1-20c0-2 2-3 4-1l12 9m25 10 2-19c0-2-2-3-4-1L78 45" fill="#F79445" stroke="#351D2A" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="m55 42 8 7-8 2v-9Zm34 0-8 7 8 2v-9Z" fill="#D96743"/>
    <path d="M55 59c5 0 10 4 13 10 2 4 5 7 7 7s5-3 7-7c3-6 8-10 13-10-2 13-9 21-20 21S57 72 55 59Z" fill="#FFE8CF"/>
    <path d="M63 59c2-3 5-3 8-1m8 0c3-2 6-2 8 1" stroke="#351D2A" strokeWidth="2.4" strokeLinecap="round"/>
    <path d="m73 69 4 3 4-3c-1-3-7-3-8 0Z" fill="#512638"/>
    <path d="M78 83c-2 8 0 13 9 13 11 0 20-8 22-18-2-12-10-18-22-17-10 1-15 9-14 18l5 4Z" fill="#D95F5B" stroke="#351D2A" strokeWidth="2.5"/>
    <path d="M82 75c0-14 7-27 19-28 14-1 23 11 22 25-1 13-8 21-20 21-11 0-18-6-21-18Z" fill="#F47F70" stroke="#351D2A" strokeWidth="2.5"/>
    <path d="m85 59-1-17c0-2 2-3 4-1l11 8m21 8 2-18c0-2-2-3-4-1l-11 8" fill="#F47F70" stroke="#351D2A" strokeWidth="2.5" strokeLinejoin="round"/>
    <path d="m88 46 7 7-7 2v-9Zm30 0-8 7 8 2v-9Z" fill="#C95C5C"/>
    <path d="M88 65c5 0 9 4 12 9 2 4 4 6 6 6s4-2 6-6c3-5 7-9 12-9-2 12-8 19-18 19s-16-7-18-19Z" fill="#FFE8CF"/>
    <path d="M96 65c2-2 5-3 7-1m8 0c3-2 5-1 7 1" stroke="#351D2A" strokeWidth="2.3" strokeLinecap="round"/>
    <path d="m106 74 4 3 4-3c-1-3-7-3-8 0Z" fill="#512638"/>
    <path d="m29 80 3 6 6 2-6 2-3 6-2-6-6-2 6-2 2-6Zm119-25 2 4 5 2-5 2-2 5-2-5-5-2 5-2 2-4Z" fill="#FDBA75"/>
  </svg>;
}
