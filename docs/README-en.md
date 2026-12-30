# OpenCode Context Limit Warning Plugin

> **Русская инструкция:** см. [README-ru.md](README-ru.md).

A TUI plugin for OpenCode V2 that, after an LLM finishes answering a user request, checks how full the current session's context window is and shows a persistent warning when **≥ 85%** of the context window is used.

The warning:

- appears in the top-right corner of the TUI;
- does not block input;
- is closed with `Esc` or by clicking `✕`;
- appears again after the next LLM response if the context is still ≥ 85% full;
- is shown only in TUI windows where this session is open in the tabs (or is the currently active session);
- is not shown for child/subagent sessions.

Requires OpenCode V2 (tested on `2.5.1`). No npm dependencies need to be installed: OpenCode provides `@opencode/plugin` and `solid-js` at runtime.

## Plugin layout

```text
context_limit_warning_plugin/
├── context_limit_warning_plugin/
│   ├── package.json
│   ├── index.ts     # server-side stub
│   └── tui.tsx      # TUI part: context check + persistent warning
├── docs/
│   ├── README-ru.md
│   └── README-en.md
├── README.md
├── LICENSE
└── .gitignore
```

## Installation

These instructions assume a machine with a standard OpenCode installation whose global config is located in `~/.config/opencode`.

### Step 1. Copy the plugin to the global OpenCode plugins directory

Create the `~/.config/opencode/plugins` directory if it does not exist, and copy the plugin folder there under the name `context-limit-warning`:

```sh
mkdir -p ~/.config/opencode/plugins
```

```sh
git clone https://github.com/ned8800/OpenCode-context-limit-warning-plugin.git && cd OpenCode-context-limit-warning-plugin/
cp -a ./context_limit_warning_plugin ~/.config/opencode/plugins/context-limit-warning
```

Replace `/path/to/context_limit_warning_plugin` with the actual path to the plugin folder.

Verify the result:

```sh
ls -la ~/.config/opencode/plugins/context-limit-warning
```

Expected files:

```text
index.ts
package.json
tui.tsx
```

Final path:

```text
~/.config/opencode/plugins/context-limit-warning/
```

OpenCode scans this directory automatically, so adding the plugin to `opencode.json` / `opencode.jsonc` is optional.

### Step 2. Check that OpenCode sees the plugin

Run this in any project, for example in `/tmp`:

```sh
cd /tmp
opencode plugin list
```

The list should contain a line with `local` and the path to the installed plugin:

```text
ID  VERSION  SOURCE
-   local    /home/USER/.config/opencode/plugins/context-limit-warning
```

If the list is empty, the plugin was not found — check the path and make sure `package.json` exists.

### Step 3. Reload the OpenCode interface

If the TUI is already open, run this inside it:

```text
/reload
```

If the plugin does not appear after `/reload`, close the TUI and start it again:

```sh
opencode
```

You can also open the plugin list in the TUI with the `/plugins` command and make sure `context-limit-warning` is listed there.

### Step 4. (Optional) Disable automatic compaction

The plugin only warns and does not disable compaction itself. If you want OpenCode not to compact the context automatically, add this to `~/.config/opencode/opencode.json` or `~/.config/opencode/opencode.jsonc` (use whichever file you have):

```json
"compaction": {
  "auto": false
}
```

Do not replace the whole config file — add the `compaction` field to the existing JSON and keep all other settings.

## Quick update after a new release

1. Get the new version:
   - from the git repository:
     ```sh
     cd /path/to/OpenCode-context-limit-warning-plugin
     git pull
     ```
   - or download the release zip asset from GitHub Releases and extract it.

2. Copy the plugin files over the installed folder:
   ```sh
   mkdir -p ~/.config/opencode/plugins/context-limit-warning
   cp -a /path/to/context_limit_warning_plugin/. \
     ~/.config/opencode/plugins/context-limit-warning/
   ```
   Here `/path/to/context_limit_warning_plugin` is the folder containing `package.json`, `index.ts`, `tui.tsx`, and `version.ts`. After `git pull` it is the `context_limit_warning_plugin` folder in the repository root; after extracting the zip it is the extracted `context_limit_warning_plugin` folder.

3. Restart OpenCode: close the TUI and start it again:
   ```sh
   opencode
   ```

4. Check the version: in the TUI, run:
   ```text
   /context-limit
   ```
   The bottom of the notification should show the version matching the latest release tag, for example:
   ```text
   Версия плагина: v0.2.2
   ```

## How to verify that the warning works

1. Start the regular full-screen TUI:

   ```sh
   opencode
   ```

2. Work in a session until context usage reaches the threshold (85% by default).
3. After the LLM finishes its response, a persistent warning should appear in the top-right corner:

   ```text
   Контекст сессии почти заполнен
   Использовано ...%. | Порог: 85%.
   ```

4. You can close it with:
   - the `Esc` key;
   - clicking `✕`.

5. If you send another request after closing it and the context is still above the threshold, the warning will appear again after the response.

The plugin works in the interactive TUI (`opencode`), not in `opencode run`.

## How to change the 85% threshold (90% example)

The default is `0.85` (85%). Suppose you want a `90%` threshold — set `threshold: 0.9`.

Important: `options` in `opencode.json` / `opencode.jsonc` are passed to the server side of the plugin. Our plugin is a TUI plugin, and its `context.options` come from `~/.config/opencode/cli.json` (the `plugins` section). Therefore, the custom `threshold` must be set in `cli.json`.

### Step 1. Open `~/.config/opencode/cli.json`

The file is located here:

```text
~/.config/opencode/cli.json
```

### Step 2. Add the plugin with `threshold: 0.9`

Add this to `~/.config/opencode/cli.json`:

```json
"plugins": [
  {
    "package": "./plugins/context-limit-warning",
    "options": {
      "threshold": 0.9
    }
  }
]
```

If `cli.json` is created from scratch, its contents should be:

```json
{
  "$schema": "https://opencode.ai/v2/cli.json",
  "plugins": [
    {
      "package": "./plugins/context-limit-warning",
      "options": {
        "threshold": 0.9
      }
    }
  ]
}
```

If the file already contains other settings, the final structure should look like this:

```text
{
  "$schema": "...", 
  "something": {
    ... existing settings (tabs, keybinds, session) unchanged ...
  }, # the comma before "plugins" is required
  "plugins": [
    {
      "package": "./plugins/context-limit-warning",
      "options": {
        "threshold": 0.9
      }
    }
  ]
}
```

The `./plugins/context-limit-warning` path is relative to `cli.json`, so it points to `~/.config/opencode/plugins/context-limit-warning`.

`threshold` is a fraction from `0` to `1`: `0.9` = 90%, `0.6` = 60%, `0.85` = 85% (default).

### Step 3. Verify that the JSON is valid

```sh
python3 -m json.tool ~/.config/opencode/cli.json > /dev/null && echo OK
```

### Step 4. Reload the TUI

In the TUI, run:

```text
opencode
/reload
```

Or close and reopen `opencode`.

### Step 5. Check the active threshold

In the TUI, run:

```text
/context-limit
```

The command shows a toast with the active threshold and the current session's context usage. With `threshold: 0.9`, it should look approximately like this:

```text
Активный порог: 90%. Использовано: 61.2% (612 000 / 1 000 000 токенов).
```

The warning text also shows the threshold: `Порог: 90%.`

If `/context-limit` shows `85%`, the `threshold` from `cli.json` was not picked up: check that the entry is in `cli.json`, that the path is correct, and that `/reload` was run.

## Alternative: explicit configuration

If you do not want to rely on automatic discovery from `~/.config/opencode/plugins/`, you can connect the plugin explicitly.

Copy the folder, for example, to `~/.config/opencode/plugins/context-limit-warning`, then add a `plugins` field to `~/.config/opencode/opencode.json` or `opencode.jsonc`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./plugins/context-limit-warning"]
}
```

Do not replace the whole file with this example — add the `plugins` field to the existing config and keep all other settings.

The path is relative to the config file. For the global config `~/.config/opencode/opencode.json`, this points to `~/.config/opencode/plugins/context-limit-warning`.

After editing, you can verify that the JSON is valid:

```sh
python3 -m json.tool ~/.config/opencode/opencode.json > /dev/null && echo OK
```

If you use `opencode.jsonc`, validate that file instead.

## Troubleshooting

- Check that the files are located exactly like this:

  ```text
  ~/.config/opencode/plugins/context-limit-warning/package.json
  ~/.config/opencode/plugins/context-limit-warning/index.ts
  ~/.config/opencode/plugins/context-limit-warning/tui.tsx
  ```

- Check the plugin list:

  ```sh
  cd /tmp
  opencode plugin list
  ```

- Check the OpenCode log:

  ```sh
  tail -n 100 ~/.local/share/opencode/log/opencode.log | grep -i plugin
  ```

- Make sure you are running the interactive TUI (`opencode`), not `opencode run`.
- Make sure the selected model has a known context limit (`limit.context` / `limit.input`); without it the plugin cannot calculate the fill percentage.
- If the warning does not appear, check the actual context usage in the TUI footer (`% ctx`) or with the `/status` command.
- Check the active threshold with the `/context-limit` command in the TUI.

## How to uninstall the plugin

```sh
rm -rf ~/.config/opencode/plugins/context-limit-warning
```

Also remove the plugin entries from `cli.json` and `config.json`.

After that, run `/reload` in the TUI or restart OpenCode. The `compaction.auto: false` setting in the config remains unchanged.
