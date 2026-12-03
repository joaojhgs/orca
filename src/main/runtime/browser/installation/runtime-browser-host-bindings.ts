import type { AgentBrowserBridge } from '../../../browser/agent-browser/agent-browser-bridge'
import type { BrowserBackend } from '../../../browser/browser-backend'
import { RuntimeWorkspaceNavigation } from '../../workspaces/startup/runtime-workspace-navigation'
import type { BrowserNetworkExecutionHost } from '../../../../shared/browser/client-hosting/browser-network-execution-host'
import type { ResolvedWorktree } from '../../workspaces/catalog/runtime-worktree-path-identity'

export abstract class RuntimeBrowserHostBindings extends RuntimeWorkspaceNavigation {
  protected abstract resolveBrowserWorkspace(selector: string): Promise<ResolvedWorktree>
  protected abstract resolveBrowserNetworkExecutionHostForWorktree(
    worktree: ResolvedWorktree
  ): BrowserNetworkExecutionHost | Promise<BrowserNetworkExecutionHost>

  async resolveOffscreenBrowserSshRoute(
    worktreeId?: string
  ): Promise<{ targetId: string; skipProbe: boolean } | null> {
    if (!worktreeId) {
      return null
    }
    const workspace = await this.resolveBrowserWorkspace(`id:${worktreeId}`)
    const host = await this.resolveBrowserNetworkExecutionHostForWorktree(workspace)
    const settings = this.requireStore().getSettings()
    if (
      host.kind !== 'ssh' ||
      settings.browserSshWorkspaceRoutingDisabledTargetIds?.includes(host.targetId)
    ) {
      return null
    }
    return {
      targetId: host.targetId,
      skipProbe:
        settings.browserSshWorkspaceRoutingProbeSkippedTargetIds?.includes(host.targetId) === true
    }
  }

  // Why: browser profiles change in main's session registry, outside runtime methods.
  notifyBrowserProfilesChanged(): void {
    this.notifier?.browserProfilesChanged?.()
    this.emitClientEvent({ type: 'browserProfilesChanged' })
  }

  setAgentBrowserBridge(bridge: AgentBrowserBridge | null): void {
    this.agentBrowserBridge = bridge
  }

  getAgentBrowserBridge(): AgentBrowserBridge | null {
    return this.agentBrowserBridge
  }

  setOffscreenBrowserBackend(backend: BrowserBackend | null): void {
    this.offscreenBrowserBackend = backend
  }

  getOffscreenBrowserBackend(): BrowserBackend | null {
    return this.offscreenBrowserBackend
  }
}
