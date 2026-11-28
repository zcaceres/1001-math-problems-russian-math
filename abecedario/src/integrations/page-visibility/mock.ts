import type { PageVisibility } from '../../explore/ports.ts'

export type PageVisibilityMock = {
  hide(): void
  show(): void
  state(): PageVisibility
}

export const createPageVisibilityMock = (): PageVisibilityMock => {
  let visibility: PageVisibility = 'visible'

  return {
    hide: () => {
      visibility = 'hidden'
    },
    show: () => {
      visibility = 'visible'
    },
    state: () => visibility,
  }
}
