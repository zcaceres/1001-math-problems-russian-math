import type { CSSProperties } from 'react'

export type IconName = 'tile' | 'sound' | 'muted' | 'ear' | 'arrow-left' | 'arrow-right' | 'lock' | 'close' | 'check' | 'more'

const paths: Record<IconName, React.ReactNode> = {
  tile: (
    <>
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5" fill="currentColor" fillOpacity="0.1" />
      <path d="M7 15.2h10" strokeOpacity="0.45" />
      <circle cx="12.6" cy="10.2" r="3" strokeWidth="1.9" />
      <path d="M9.6 7.2v9.4" strokeWidth="1.9" />
    </>
  ),
  sound: <><path d="m11 5-6 4H2v6h3l6 4V5Z" /><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>,
  muted: <><path d="m11 5-6 4H2v6h3l6 4V5Z" /><path d="m16 9 6 6m0-6-6 6" /></>,
  ear: (
    <>
      <path d="M6.5 9.5a5.5 5.5 0 0 1 11 0c0 3.2-2.2 4.4-3.1 6.2-.5 1-.7 1.8-1.4 2.5a2.6 2.6 0 0 1-4.3-1.2" />
      <path d="M10 9.5a2 2 0 0 1 4 0c0 1.4-1.2 2-1.8 3" />
      <path d="M3.8 7.5a9.5 9.5 0 0 0 0 7" strokeOpacity="0.6" />
    </>
  ),
  'arrow-left': <><path d="m14 5-7 7 7 7M7 12h13" /></>,
  'arrow-right': <><path d="m10 5 7 7-7 7M17 12H4" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12 4 4L19 6" />,
  more: <><circle cx="5" cy="12" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /><circle cx="19" cy="12" r="1.2" fill="currentColor" /></>,
}

export function Icon({ name, size = 20, className, style }: {
  name: IconName
  size?: number
  className?: string
  style?: CSSProperties
}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={style}>{paths[name]}</svg>
}
