# opencodify-claude

Make the Claude Code terminal UI look like OpenCode.

<p align="center">
<img src="screenshots/conversation.png" alt="Conversation with the theme"/>
</p>

Your prompts are shown in a dark panel with a blue bar on the left, replies and tool calls line up in one column, and the colors are taken from OpenCode. It also adds a status line that shows the model, context used and your usage limits.

## Install
It works on macOS, Linux and Windows.

1. Start `claude` and install the mod from this repo. Press `y` to add the marketplace, then pick a scope.
    ```
    /plugin install opencodify-claude --marketplace amitness/opencodify-claude
    ```
    From a shell, you can run the same with:
    ```shell
    claude plugin install opencodify-claude --marketplace amitness/opencodify-claude
    ```

2. Run `/theme` in Claude Code and pick **OpenCode**. The color theme comes with the plugin, so there is nothing else to download.

Start a new session and you will see the new look.

## How it works
This was built using Claude Code itself. I had it run the same prompts in both Claude Code and OpenCode and compare how the UI looked. Then, it prepared the theme and the mod, took screenshots again, and kept iterating until the look was close to OpenCode.

There are three parts:

1. **Mod** (`opencodify-claude/`): Changes the layout and draws the status line. Before drawing a row in the transcript, it calls the plugin's `ui.render` hook for that row. The hook can either draw the row on its own or call `next(e)` to keep the default. It only changes what you see in the terminal. The conversation and what the model sees stay the same.
2. **Theme** (`opencodify-claude/themes/opencode.json`): Changes the colors. The plugin ships it, so it shows up in `/theme` once the plugin is installed. It's a Claude Code custom theme that starts from the built-in `dark` theme and replaces some colors with the ones from OpenCode.
3. **Marketplace** (`.claude-plugin/marketplace.json`): Lists the mod so that `/plugin install` can find it in this repo.

## Before and After
The screenshots below compare stock Claude Code (built-in `dark` theme, no mod) with this theme for the same prompts.

### Logo
The logo uses the blue accent `#7699fe` instead of the default orange (theme key `clawd_body`).

#### Before
![Logo, stock](screenshots/logo-before.png)

#### After
![Logo, themed](screenshots/logo.png)

### Prompt
Your prompt is shown in a `#141414` panel with a blue bar on the left and a blank line above and below it. The text starts at column 5, same as OpenCode (mod hook `UserMessage`). Notifications and messages from other agents keep the default look.

#### Before
![Prompt panel, stock](screenshots/prompt-panel-before.png)

#### After
![Prompt panel, themed](screenshots/prompt-panel.png)

### Replies
The `●` bullet is removed and the reply is indented by 5 columns so that it lines up with your prompt (mod hook `AssistantMessage`). Claude Code still renders the markdown, so code blocks, lists and links look the same.

#### Before
![Reply, stock](screenshots/reply-before.png)

#### After
![Reply, themed](screenshots/reply.png)

### Spinner
The "Working…" row gets 3 columns of padding so that the text starts at column 5 (mod hook `Spinner`). The blue comes from the theme's `claude` key.

#### Before
![Spinner, stock](screenshots/spinner-before.png)

#### After
![Spinner, themed](screenshots/spinner.png)

### End of turn
The "Cooked for 9s · done" line gets the same padding so that it lines up with the reply (mod hook `TurnDuration`).

#### Before
![End-of-turn line, stock](screenshots/turn-duration-before.png)

#### After
![End-of-turn line, themed](screenshots/turn-duration.png)

### Tool calls
Each tool call and its `⎿` result get 3 columns of padding. The `●` sits at column 3 and the text starts at column 5, same as replies (mod hooks `ToolUse` and `ToolResult`).

#### Before
![Tool calls and results, stock](screenshots/tool-rows-before.png)

#### After
![Tool calls and results, themed](screenshots/tool-rows.png)

### Folded tool groups
Claude Code folds a run of reads, searches and listings into one line such as "Read 1 file". This line gets the same padding (mod hook `ToolGroup`).

#### Before
![Folded tool group, stock](screenshots/tool-group-before.png)

#### After
![Folded tool group, themed](screenshots/tool-group.png)

### Diffs
Diffs use OpenCode's background colors: `#37222c` for removed lines and `#20303b` for added lines, with `#2d1f26` and `#1b2b34` for the dimmed variants. The theme also sets `claude`, `suggestion` and `rate_limit_fill` to the blue `#7699fe`, and `userMessageBackground` to `#141414`.

#### Before
![Diff colors, stock](screenshots/theme-diff-before.png)

#### After
![Diff colors, themed](screenshots/theme-diff.png)

### Auto mode
The auto mode indicator uses a muted amber `#96672b` instead of the bright orange. This is the same color OpenCode uses for its "Thought:" label. Since it's the `warning` key, other warnings look softer too.

#### Before
![Auto mode indicator, stock](screenshots/theme-auto-mode-before.png)

#### After
![Auto mode indicator, themed](screenshots/theme-auto-mode.png)

### Status line
Claude Code doesn't show a status line by default. This one shows:
- Git branch (when inside a repo), model, and context tokens with the percentage used.
- 5-hour and 7-day usage bars. They turn orange at 70% and red at 90%.
- `/ 43%`: How much of the 7-day limit you can use by the end of today if you spread it evenly over the week. For example, on day 3 of 7, it's 3/7 = 43%. The week is counted as the 7 days before `resets_at`.
- `↻`: The date when the 7-day limit resets.

<p align="center">
<img src="screenshots/status-line.png" alt="Status line, themed"/>
</p>

The mod draws it with a `StatusLine` hook. It reads the context and usage numbers from `$.session.usage()` and the branch from `git branch --show-current`, so there is no script or `jq` to install.

## Limitations
1. Mods can't change the input box, thinking text, list bullet and inline-code colors, or the page background yet. These keep the default look.
2. The look only applies to the terminal. The Claude desktop app keeps its own look.

## Development
Clone the repo and load the mod from your local folder instead of the marketplace. Don't install it from the marketplace at the same time, or every hook runs twice.

```shell
git clone https://github.com/amitness/opencodify-claude
cd opencodify-claude
claude --plugin-dir ./opencodify-claude
```

After making changes, check and test the mod with:

```shell
claude plugin validate .
claude plugin test opencodify-claude
```

Then, start a new Claude Code session to see the changes.
