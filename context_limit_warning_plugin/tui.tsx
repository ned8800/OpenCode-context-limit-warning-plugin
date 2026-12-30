import { Show } from "solid-js"
import { Plugin } from "@opencode/plugin/tui"
import { PLUGIN_VERSION } from "./version"

const DEFAULT_THRESHOLD = 0.85

function resolveThreshold(value: unknown): number {
  const threshold = typeof value === "number" ? value : DEFAULT_THRESHOLD
  return Number.isFinite(threshold) && threshold > 0 && threshold <= 1
    ? threshold
    : DEFAULT_THRESHOLD
}

function truncateSessionName(name: string): string {
  const chars = Array.from(name)
  if (chars.length <= 32) return name
  return chars.slice(0, 29).join("") + "..."
}

export default Plugin.define({
  id: "context-limit-warning.tui",
  setup(context) {
    const threshold = resolveThreshold(context.options?.threshold)

    const isSessionOpenInWindow = (sessionID: string) => {
      const route = context.ui.router.current()
      if (route?.type === "session" && route.sessionID === sessionID) return true
      if (!context.ui.tabs.enabled()) return false
      return context.ui.tabs.list().some((tab) => tab.sessionID === sessionID)
    }

    const [state, update] = context.storage.memory("warning-v2", {
      initial: {
        visible: false,
        sessionLine: "",
        usedLine: "",
        thresholdLine: "",
        details: "",
      },
    })

    const dismiss = () =>
      update((draft) => {
        draft.visible = false
      })

    const show = (content: {
      sessionLine: string
      usedLine: string
      thresholdLine: string
      details: string
    }) =>
      update((draft) => {
        draft.sessionLine = content.sessionLine
        draft.usedLine = content.usedLine
        draft.thresholdLine = content.thresholdLine
        draft.details = content.details
        draft.visible = true
      })

    let disposed = false
    const inFlight = new Set<string>()

    async function check(sessionID: string) {
      if (disposed || inFlight.has(sessionID)) return

      // Do not warn for child/subagent sessions.
      if (context.data.session.get(sessionID)?.parentID) return

      // Show the warning only in TUI windows where this session is open.
      if (!isSessionOpenInWindow(sessionID)) return

      inFlight.add(sessionID)

      try {
        const result = await context.client.experimental.session.contextUsage({
          sessionID,
        })
        // contextUsage() returns SessionContextUsage.Info directly.
        const usage =
          result && "data" in result
            ? (result as unknown as { data: typeof result }).data
            : result
        if (!usage) return

        const limit = usage.window.limit
        if (!limit) return

        const used = usage.estimatedTotal
        const ratio = used / limit

        if (ratio < threshold) return

        const percent = ratio * 100
        const left = Math.max(0, limit - used)

        const thresholdPercent = Math.round(threshold * 100)
        const sessionName = truncateSessionName(
          context.data.session.get(sessionID)?.title || sessionID,
        )

        show({
          sessionLine: `В сессии "${sessionName}":`,
          usedLine: `Использовано ${percent.toFixed(1)}%.`,
          thresholdLine: `Порог: ${thresholdPercent}%.`,
          details:
            `(${used.toLocaleString()} / ${limit.toLocaleString()} токенов).\n` +
            `Свободно ~${left.toLocaleString()} токенов.\n` +
            `Запустите /compact или начните новую сессию.`,
        })
      } catch {
        // Ignore transient errors while reading context usage.
      } finally {
        inFlight.delete(sessionID)
      }
    }

    const offEvent = context.data.on("session.execution.succeeded", (event) => {
      void check(event.data.sessionID)
    })

    // Esc closes the warning only while it is visible.
    context.keymap.layer(() => ({
      mode: "global",
      priority: 100,
      commands: [
        {
          id: "context-limit-warning.dismiss",
          title: "Dismiss context warning",
          bind: "escape",
          enabled: () => state.visible,
          run: dismiss,
        },
      ],
      bindings: state.visible ? ["context-limit-warning.dismiss"] : [],
    }))

    // /context-limit shows the active threshold and current session usage.
    context.keymap.layer(() => ({
      mode: "global",
      priority: 10,
      commands: [
        {
          id: "context-limit-warning.status",
          title: "Context limit warning: show status",
          slash: { name: "context-limit" },
          run: async () => {
            const thresholdText = `${Math.round(threshold * 100)}%`
            const versionLine = `\nВерсия плагина: ${PLUGIN_VERSION}`
            const route = context.ui.router.current()
            const sessionID = route?.type === "session" ? route.sessionID : undefined

            if (!sessionID) {
              context.ui.toast.show({
                title: "Context limit warning",
                message:
                  `Активный порог: ${thresholdText}. ` +
                  `Откройте сессию, чтобы проверить её контекст.${versionLine}`,
                variant: "info",
                duration: 10000,
              })
              return
            }

            try {
              const sessionName = truncateSessionName(
                context.data.session.get(sessionID)?.title || sessionID,
              )
              const result = await context.client.experimental.session.contextUsage({
                sessionID,
              })
              const usage =
                result && "data" in result
                  ? (result as unknown as { data: typeof result }).data
                  : result
              const limit = usage?.window.limit

              if (!usage || !limit) {
                context.ui.toast.show({
                  title: "Context limit warning",
                  message:
                    `В сессии "${sessionName}":\n` +
                    `Активный порог: ${thresholdText}. ` +
                    `Не удалось определить лимит контекста модели.${versionLine}`,
                  variant: "warning",
                  duration: 10000,
                })
                return
              }

              const percent = (usage.estimatedTotal / limit) * 100
              context.ui.toast.show({
                title: "Context limit warning",
                message:
                  `В сессии "${sessionName}":\n` +
                  `Активный порог: ${thresholdText}. ` +
                  `Использовано: ${percent.toFixed(1)}% ` +
                  `(${usage.estimatedTotal.toLocaleString()} / ${limit.toLocaleString()} токенов).${versionLine}`,
                variant: percent >= threshold * 100 ? "warning" : "info",
                duration: 10000,
              })
            } catch (error) {
              context.ui.toast.show({
                title: "Context limit warning",
                message: `Не удалось получить контекст сессии: ${String(error)}${versionLine}`,
                variant: "error",
                duration: 10000,
              })
            }
          },
        },
      ],
    }))

    const offSlot = context.ui.slot({
      append: "app",
      render: () => (
        <Show when={state.visible}>
          <box
            position="absolute"
            top={1}
            right={2}
            zIndex={2600}
            maxWidth={60}
            border
            borderColor={context.theme.text.feedback.warning.base}
            backgroundColor={context.theme.background.raised.high}
            paddingLeft={2}
            paddingRight={2}
            paddingTop={1}
            paddingBottom={1}
          >
            <box flexDirection="row" width="100%" marginBottom={1}>
              <text fg={context.theme.text.base}>
                Контекст сессии почти заполнен
              </text>
              <box flexGrow={1} />
              <text fg={context.theme.text.muted} onMouseUp={dismiss}>
                ✕
              </text>
            </box>

            <box flexDirection="column">
              <text fg={context.theme.text.base} wrapMode="word">
                {state.sessionLine}
              </text>
              <text fg={context.theme.text.base} wrapMode="word">
                <b>{state.usedLine}</b>
                {` | ${state.thresholdLine}`}
              </text>
              <text fg={context.theme.text.base} wrapMode="word">
                {state.details}
              </text>
            </box>
          </box>
        </Show>
      ),
    })

    return () => {
      disposed = true
      offEvent()
      offSlot?.()
    }
  },
})
