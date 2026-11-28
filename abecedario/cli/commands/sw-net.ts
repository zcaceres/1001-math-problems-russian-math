import { err, ok } from '../../src/shared/types.ts'
import type { Command } from '../command.ts'

const SW_NET_USAGE = 'sw-net <online|offline|fail-asset <path>>'

export const swNet: Command = {
  kind: 'world',
  usage: SW_NET_USAGE,
  summary: 'control mock network availability and precache fetch failures',
  run: async ([sub, assetPath, extra], world) => {
    switch (sub) {
      case 'online':
        if (assetPath !== undefined) return err(`usage: ${SW_NET_USAGE}`)
        world.swCache.setOnline(true)
        return ok(['network: online'])
      case 'offline':
        if (assetPath !== undefined) return err(`usage: ${SW_NET_USAGE}`)
        world.swCache.setOnline(false)
        return ok(['network: offline'])
      case 'fail-asset':
        if (assetPath === undefined || extra !== undefined) return err(`usage: ${SW_NET_USAGE}`)
        world.swCache.failNextAsset(assetPath)
        return ok([`network will fail next fetch for ${assetPath}`])
      default:
        return err(`usage: ${SW_NET_USAGE}`)
    }
  },
}
