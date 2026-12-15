import type { Register } from 'claude-code'

const ACCENT_BLUE = '#7699fe'
const PANEL_GREY = '#141414'
const USER_TEXT_WHITE = '#ffffff'
// Taller than any prompt panel; the bar's Box clips it to the panel's height.
const PROMPT_BAR_LINES = Array(500).fill('┃').join('\n')

const STATUS_GREY = '128;128;128'
const STATUS_DIM = '96;96;96'
const STATUS_WHITE = '255;255;255'
const BAR_EMPTY = '68;68;68'
const BAR_BLUE = '118;153;254'
const BAR_ORANGE = '245;167;66'
const BAR_RED = '239;108;108'
const SECONDS_PER_DAY = 86400
const BRANCH_REFRESH_MS = 5000
const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const colored = (rgb: string, text: string) => `\x1b[38;2;${rgb}m${text}\x1b[0m`
const SEPARATOR = ` ${colored(STATUS_GREY, '·')} `

/** Turns a model id such as `claude-opus-5-5` into `Opus 5.5`; other names pass through. */
function readableModelName(model: string): string {
  const match = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(model)
  const [, family, major, minor] = match ?? []
  if (!family) return model
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${major}.${minor}`
}

/** Draws `5h ▰▰▰▱▱▱▱▱ 40%`, turning orange at 70% and red at 90%. */
function usageBar(label: string, percentUsed: number): string {
  const width = 8
  const wholePercent = Math.floor(percentUsed)
  const filled = Math.min(width, Math.floor((wholePercent * width + 50) / 100))
  let barColor = BAR_BLUE
  if (wholePercent >= 70) barColor = BAR_ORANGE
  if (wholePercent >= 90) barColor = BAR_RED
  return (
    colored(STATUS_GREY, `${label} `) +
    colored(barColor, '▰'.repeat(filled)) +
    colored(BAR_EMPTY, '▱'.repeat(width - filled)) +
    colored(STATUS_GREY, ` ${Math.round(percentUsed)}%`)
  )
}

/** Share of the 7-day limit you can use by the end of today if you spread usage evenly. */
function sevenDayAllowedPercent(resetsAtMs: number, nowMs: number): number {
  const windowStartMs = resetsAtMs - 7 * SECONDS_PER_DAY * 1000
  const elapsedSeconds = Math.floor((nowMs - windowStartMs) / 1000)
  const currentDay = Math.min(7, Math.ceil(elapsedSeconds / SECONDS_PER_DAY))
  return Math.round((currentDay * 100) / 7)
}

function formatResetDate(resetsAtMs: number): string {
  const date = new Date(resetsAtMs)
  return `${WEEKDAY_NAMES[date.getDay()]} ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`
}

let cachedBranch: string | null = null
let branchCheckedAtMs = -Infinity

export const register: Register = on => {
  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.origin.kind !== 'composer') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="row" marginTop={1} marginLeft={2}>
        <Box
          position="absolute"
          top={0}
          bottom={0}
          left={0}
          width={1}
          overflow="hidden"
          backgroundColor={PANEL_GREY}
        >
          <Text color={ACCENT_BLUE}>{PROMPT_BAR_LINES}</Text>
        </Box>
        <Box flexGrow={1} marginLeft={1} backgroundColor={PANEL_GREY} paddingX={2} paddingY={1}>
          <Text color={USER_TEXT_WHITE}>{e.props.text}</Text>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isSummary) {
      return next(e)
    }
    const { Box, Markdown } = $.ui.resolve(e)

    return (
      <Box paddingLeft={5} marginTop={1}>
        <Markdown text={e.props.text} />
      </Box>
    )
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingLeft={3}>{await next(e)}</Box>
  })

  on('ui.render', { component: 'TurnDuration' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingLeft={3}>{await next(e)}</Box>
  })

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingLeft={3}>{await next(e)}</Box>
  })

  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingLeft={3}>{await next(e)}</Box>
  })

  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box } = $.ui.resolve(e)

    return <Box paddingLeft={3}>{await next(e)}</Box>
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isManaged) {
      return next(e)
    }
    const nowMs = await $.clock.now()
    if (nowMs - branchCheckedAtMs > BRANCH_REFRESH_MS) {
      branchCheckedAtMs = nowMs
      const result = await $.process
        .run(['git', 'branch', '--show-current'], { cwd: await $.session.cwd(), timeoutMs: 2000 })
        .catch(() => null)
      cachedBranch = result?.exitCode === 0 ? result.stdout.trim() || null : null
    }
    const usage = await $.session.usage()
    const parts: string[] = []
    if (cachedBranch) parts.push(colored(STATUS_GREY, cachedBranch))
    parts.push(colored(STATUS_WHITE, readableModelName(await $.session.model())))
    if (usage.context.tokens !== undefined) {
      const contextPercent = usage.context.percent ?? 0
      parts.push(colored(STATUS_GREY, `${Math.round(usage.context.tokens / 1000)}K (${contextPercent}%)`))
    }
    const fiveHour = usage.rateLimits.find(limit => limit.kind === 'five_hour')
    const sevenDay = usage.rateLimits.find(limit => limit.kind === 'seven_day')
    if (fiveHour) parts.push(usageBar('5h', fiveHour.percentUsed))
    if (sevenDay) parts.push(usageBar('7d', sevenDay.percentUsed))
    let line = parts.join(SEPARATOR)
    const sevenDayResetsAtMs = sevenDay?.resetsAt ? Date.parse(sevenDay.resetsAt) : NaN
    if (!Number.isNaN(sevenDayResetsAtMs)) {
      const allowedPercent = sevenDayAllowedPercent(sevenDayResetsAtMs, nowMs)
      line += ' ' + colored(STATUS_DIM, `/ ${allowedPercent}% · ↻ ${formatResetDate(sevenDayResetsAtMs)}`)
    }
    return next({ ...e, props: { ...e.props, text: line } })
  })
}
