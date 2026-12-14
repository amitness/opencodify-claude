import { expect, test } from 'claude-code/testing'

const RESETS_AT = '2026-12-19T06:30:00Z'
const NOW_MS = Date.parse(RESETS_AT) - 4.5 * 86400 * 1000

test('status line shows branch, model, context, usage bars and weekly pace', async ($, on) => {
  on('clock.now', () => ({ value: NOW_MS }))
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: 'main\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { tokens: 43210, window: 400000, percent: 11 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 67.4 },
        { kind: 'seven_day', percentUsed: 15, resetsAt: RESETS_AT },
      ],
    },
  }))
  let drawnText: string | null = null
  on('ui.render', { plugin: '*', component: 'StatusLine' }, ($, e) => {
    drawnText = e.props.text
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  const ui = await $.ui.mount({
    plugin: 'opencodify-claude',
    surface: 'terminal',
    component: 'StatusLine',
    props: { text: null, isManaged: false, isWorking: false, maxRows: 5, columns: 120 },
  })
  const plain = String(drawnText).replace(/\x1b\[[0-9;]*m/g, '')
  expect(plain).toBe('main · Opus 5.5 · 43K (11%) · 5h ▰▰▰▰▰▱▱▱ 67% · 7d ▰▱▱▱▱▱▱▱ 15% / 43% · ↻ Sat 19 Dec')
  await ui.unmount()
})
