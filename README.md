# OpenCode Context Limit Warning Plugin

TUI-плагин для OpenCode V2, который после завершения ответа LLM проверяет заполнение контекста текущей сессии и показывает постоянное предупреждение, если использовано **≥ 85%** контекстного окна.

Предупреждение:

- появляется в правом верхнем углу TUI;
- не блокирует ввод;
- закрывается по `Esc` или клику на `✕`;
- появляется снова после следующего ответа LLM, если контекст всё ещё ≥ 85%;
- не показывается для дочерних/субагентских сессий.

Требуется OpenCode V2 (проверено на `2.5.1`). Устанавливать npm-зависимости не нужно: OpenCode сам предоставляет `@opencode/plugin` и `solid-js` во время выполнения.

## Состав плагина

```text
context_limit_warning_plugin/
├── package.json
├── index.ts     # серверная часть-заглушка
├── tui.tsx      # TUI-часть: проверка контекста + постоянное предупреждение
└── README.md
```

## Установка на текущую машину

Исходная папка плагина:

```text
<path-to-directory>/context_limit_warning_plugin/
```

### Шаг 1. Проверьте исходные файлы

```sh
ls -la "<path-to-directory>/context_limit_warning_plugin"
```

Должны быть файлы:

```text
index.ts
package.json
README.md
tui.tsx
```

### Шаг 2. Скопируйте плагин в глобальную папку плагинов OpenCode

Создайте папку `~/.config/opencode/plugins`, если её ещё нет, и скопируйте туда плагин под именем `context-limit-warning`:

```sh
mkdir -p ~/.config/opencode/plugins
cp -a "<path-to-directory>/context_limit_warning_plugin" \
  ~/.config/opencode/plugins/context-limit-warning
```

Проверьте, что получилось:

```sh
ls -la ~/.config/opencode/plugins/context-limit-warning
```

Ожидаемые файлы:

```text
index.ts
package.json
README.md
tui.tsx
```

Итоговый путь:

```text
~/.config/opencode/plugins/context-limit-warning/
```

OpenCode автоматически сканирует эту папку, поэтому прописывать плагин в `opencode.json` / `opencode.jsonc` не обязательно.

### Шаг 3. Проверьте, что OpenCode видит плагин

Выполните в любом проекте, например в `/tmp`:

```sh
cd /tmp
opencode plugin list
```

В списке должна появиться строка с `local` и путём примерно таким:

```text
ID  VERSION  SOURCE
-   local    /<path-to-directory>/context_limit_warning_plugin
```

Если список пустой — плагин не найден, проверьте путь и наличие `package.json`.

### Шаг 4. Перезагрузите интерфейс OpenCode

Если TUI уже открыт, выполните внутри него:

```text
/reload
```

Если после `/reload` плагин не появился, закройте TUI и запустите заново:

```sh
opencode
```

Также можно открыть список плагинов в TUI командой `/plugins` и убедиться, что там есть `context-limit-warning`.

### Шаг 5. Проверьте настройку отключения автокомпакшена

Плагин только предупреждает, но сам компакшен не отключает. В конфиге OpenCode должно быть:

```json
"compaction": {
  "auto": false
}
```

Проверить можно так:

```sh
python3 - <<'PY'
import json
d = json.load(open('$HOME/.config/opencode/opencode.json'))
print(d.get('compaction'))
PY
```

Ожидаемый вывод:

```text
{'auto': False}
```

## Как проверить, что предупреждение работает

1. Запустите обычный полноэкранный TUI:

   ```sh
   opencode
   ```

2. Поработайте в сессии, пока заполнение контекста не достигнет 85%.
3. После завершения ответа LLM в правом верхнем углу должно появиться постоянное предупреждение:

   ```text
   Контекст сессии почти заполнен
   Использовано ...% (... / ... токенов)...
   ```

4. Закрыть его можно:
   - клавишей `Esc`;
   - кликом по `✕`.

5. Если после закрытия отправить ещё один запрос и контекст всё ещё ≥ 85%, предупреждение появится снова после ответа.

Плагин работает в интерактивном TUI (`opencode`), а не в `opencode run`.

## Установка на другую машину

Скопируйте папку `context_limit_warning_plugin` на другую машину, например в:

```text
/path/to/context_limit_warning_plugin
```

Затем выполните:

```sh
mkdir -p ~/.config/opencode/plugins
cp -a /path/to/context_limit_warning_plugin \
  ~/.config/opencode/plugins/context-limit-warning
cd /tmp
opencode plugin list
```

После этого запустите `opencode` и при необходимости выполните `/reload`.

## Формат конфигурации на текущей машине

На этой машине используется обычный JSON-файл:

```text
~/.config/opencode/opencode.json -> ./config.json
```

То есть OpenCode читает `~/.config/opencode/opencode.json`, который является симлинком на `~/.config/opencode/config.json`. Внутри — обычный JSON без комментариев, поэтому расширение `.json`, а не `.jsonc`.

`opencode.jsonc` в примерах ниже — это общий вариант из документации OpenCode. OpenCode поддерживает оба файла: `opencode.json` и `opencode.jsonc` (JSONC нужен для комментариев и висячих запятых). На текущей машине редактируйте именно `~/.config/opencode/opencode.json` / `config.json`, сохраняя остальные настройки.

## Альтернативный способ: явное подключение через конфиг

Если не хочется копировать плагин в `~/.config/opencode/plugins/`, его можно подключить явно.

Скопируйте папку, например, в `~/.config/opencode/plugins/context-limit-warning`, затем добавьте в `~/.config/opencode/opencode.json` (или `opencode.jsonc`, если используется он) поле `plugins`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": { "...": "..." },
  "compaction": { "auto": false },
  "plugins": ["./plugins/context-limit-warning"]
}
```

В примере `"provider": { "...": "..." }` означает: оставьте существующий блок `provider` без изменений. Не заменяйте весь файл этим примером.

Путь указывается относительно файла конфигурации. Для глобального конфига `~/.config/opencode/opencode.json` это `~/.config/opencode/plugins/context-limit-warning`.

После редактирования можно проверить, что JSON валиден:

```sh
python3 -m json.tool ~/.config/opencode/opencode.json > /dev/null && echo OK
```

## Как изменить порог 85% (пример для 90%)

По умолчанию используется `0.85` (85%). Допустим, нужен порог `90%` — для этого нужно указать `threshold: 0.9`.

Важно: `options` в `opencode.json` / `opencode.jsonc` передаются серверной части плагина. Наш плагин — TUI-плагин, и его `context.options` берутся из `~/.config/opencode/cli.json` (секция `plugins`). Поэтому кастомный `threshold` нужно задавать именно в `cli.json`.

### Шаг 1. Откройте `~/.config/opencode/cli.json`

Файл находится здесь:

```text
~/.config/opencode/cli.json
```

Если в нём уже есть настройки (`tabs`, `keybinds`, `session` и т.д.), не заменяйте файл целиком — просто добавьте в него top-level поле `plugins`.

### Шаг 2. Добавьте плагин с `threshold: 0.9`

Добавьте в `~/.config/opencode/cli.json`:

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

Если `cli.json` создаётся с нуля, он может выглядеть так:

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

Если в файле уже есть другие настройки, итоговая структура должна быть такой:

```text
{
  "$schema": "...",
  ... существующие настройки (tabs, keybinds, session) без изменений ...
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

Не забудьте запятую после предыдущего поля перед `"plugins"`, если `plugins` добавляется не первым полем.

Путь `./plugins/context-limit-warning` указывается относительно `cli.json`, то есть ведёт в `~/.config/opencode/plugins/context-limit-warning`.

`threshold` — доля от `0` до `1`: `0.9` = 90%, `0.6` = 60%, `0.85` = 85% (значение по умолчанию).

### Шаг 3. Проверьте, что JSON валиден

```sh
python3 -m json.tool ~/.config/opencode/cli.json > /dev/null && echo OK
```

### Шаг 4. Перезагрузите TUI

В TUI выполните:

```text
/reload
```

или закройте и заново откройте `opencode`.

### Шаг 5. Проверьте активный порог

В TUI выполните:

```text
/context-limit
```

Команда покажет toast с активным порогом и текущим заполнением контекста выбранной сессии. Для `threshold: 0.9` должно быть примерно так:

```text
Активный порог: 90%. Использовано: 61.2% (612 000 / 1 000 000 токенов).
```

В самом предупреждении порог тоже выводится в тексте: `Порог: 90%.`

Если `/context-limit` показывает `85%`, значит `threshold` из `cli.json` не подхватился: проверьте, что запись находится именно в `cli.json`, путь правильный, и выполнен `/reload`.

## Если что-то не работает

- Проверьте, что файлы лежат именно так:

  ```text
  ~/.config/opencode/plugins/context-limit-warning/package.json
  ~/.config/opencode/plugins/context-limit-warning/index.ts
  ~/.config/opencode/plugins/context-limit-warning/tui.tsx
  ```

- Проверьте список плагинов:

  ```sh
  cd /tmp
  opencode plugin list
  ```

- Посмотрите лог OpenCode:

  ```sh
  tail -n 100 ~/.local/share/opencode/log/opencode.log | grep -i plugin
  ```

- Убедитесь, что запущен именно интерактивный TUI `opencode`, а не `opencode run`.
- Убедитесь, что у выбранной модели известен лимит контекста (`limit.context` / `limit.input`); без него плагин не сможет посчитать процент заполнения.
- Если предупреждение не появляется, проверьте фактическое заполнение контекста в футере TUI (`% ctx`) или командой `/status`.

## Как удалить плагин

```sh
rm -rf ~/.config/opencode/plugins/context-limit-warning
```

После этого выполните `/reload` в TUI или перезапустите OpenCode. Настройка `compaction.auto: false` в конфиге при этом останется.
