import type { BrowserBackendCreateTab } from '../browser-backend'
import { ORCA_BROWSER_PARTITION } from '../../../shared/browser/browser-session-partition'
import { browserSessionRegistry } from '../sessions/profiles/browser-session-registry'
import { whenBrowserExtensionsStartFor } from '../extensions/profile-sessions/browser-extension-page-start'

export type OffscreenPagePartitionPreparation = (
  params: Pick<BrowserBackendCreateTab, 'worktreeId' | 'profileId'>
) => Promise<string | null>

export function createOffscreenPagePartitionPreparation(
  resolveRoute: (worktreeId?: string) => Promise<{ targetId: string; skipProbe: boolean } | null>
): OffscreenPagePartitionPreparation {
  return async ({ worktreeId, profileId }) => {
    const route = await resolveRoute(worktreeId)
    if (!route) {
      return null
    }
    const { prepareLocalSshBrowserPartition } =
      await import('../routing/local-host-partitions/local-ssh-browser-partitions.js')
    return (
      await prepareLocalSshBrowserPartition({ ...route, browserProfileId: profileId ?? 'default' })
    ).partition
  }
}

export async function prepareOffscreenPageSession(
  params: BrowserBackendCreateTab,
  preparePartition?: OffscreenPagePartitionPreparation
) {
  const profile = params.profileId
    ? browserSessionRegistry.getProfile(params.profileId)
    : browserSessionRegistry.getDefaultProfile()
  const routedPartition = await preparePartition?.({
    worktreeId: params.worktreeId,
    profileId: profile?.id
  })
  if (profile) {
    browserSessionRegistry.attachExtensions(profile.id)
  }
  return {
    profile,
    partition: routedPartition ?? profile?.partition ?? ORCA_BROWSER_PARTITION,
    extensionsReady: profile ? whenBrowserExtensionsStartFor(profile.id) : null
  }
}
