# OpenCode Context Limit Warning Plugin

> **English instruction:** see [README-en.md](README-en.md).

TUI-плагин для OpenCode V2, который после завершения ответа LLM проверяет заполнение контекста текущей сессии и показывает постоянное предупреждение, если использовано **≥ 85%** контекстного окна.

Предупреждение:

- появляется в правом верхнем углу TUI;
- не блокирует ввод;
- закрывается по `Esc` или клику на `✕`;
- появляется снова после следующего ответа LLM, если контекст всё ещё ≥ 85%;
- показывается только в тех окнах TUI, где эта сессия открыта во вкладках (или является текущей активной сессией);
- не показывается для дочерних/субагентских сессий.

Требуется OpenCode V2 (проверено на `2.5.1`). Устанавливать npm-зависимости не нужно: OpenCode сам предоставляет `@opencode/plugin` и `solid-js` во время выполнения.

## Состав плагина

```text
context_limit_warning_plugin/
├── context_limit_warning_plugin/
│   ├── package.json
│   ├── index.ts     # серверная часть-заглушка
│   └── tui.tsx      # TUI-часть: проверка контекста + постоянное предупреждение
├── docs/
│   ├── README-ru.md
│   └── README-en.md
├── README.md
├── LICENSE
└── .gitignore
```

## Установка

Инструкция подходит для машины со стандартным OpenCode, у которого глобальный конфиг находится в `~/.config/opencode`.

### Шаг 1. Скопируйте плагин в глобальную папку плагинов OpenCode

Создайте папку `~/.config/opencode/plugins`, если её ещё нет, и скопируйте туда папку плагина под именем `context-limit-warning`:

```sh
mkdir -p ~/.config/opencode/plugins
cp -a /path/to/context_limit_warning_plugin \
  ~/.config/opencode/plugins/context-limit-warning
```

Замените `/path/to/context_limit_warning_plugin` на фактический путь к папке плагина.

Проверьте, что получилось:

```sh
ls -la ~/.config/opencode/plugins/context-limit-warning
```

Ожидаемые файлы:

```text
index.ts
package.json
tui.tsx
```

Итоговый путь:

```text
~/.config/opencode/plugins/context-limit-warning/
```

OpenCode автоматически сканирует эту папку, поэтому прописывать плагин в `opencode.json` / `opencode.jsonc` не обязательно.

### Шаг 2. Проверьте, что OpenCode видит плагин

Выполните в любом проекте, например в `/tmp`:

```sh
opencode plugin list
```

В списке должна появиться строка с `local` и путём к установленному плагину:

```text
ID  VERSION  SOURCE
-   local    /home/USER/.config/opencode/plugins/context-limit-warning
```

Если список пустой — плагин не найден, проверьте путь и наличие `package.json`.

### Шаг 3. Перезагрузите интерфейс OpenCode

Если TUI уже открыт, выполните внутри него:

```text
/reload
```

Если после `/reload` плагин не появился, закройте TUI и запустите заново:

```sh
opencode
```

Также можно открыть список плагинов в TUI командой `/plugins` и убедиться, что там есть `context-limit-warning`.

### Шаг 4. (Опционально) Отключите автоматический компакшен

Плагин только предупреждает, но сам компакшен не отключает. Если нужно, чтобы OpenCode не сжимал контекст автоматически, добавьте в `~/.config/opencode/opencode.json` или `~/.config/opencode/opencode.jsonc` (используйте тот файл, который есть у вас):

```json
"compaction": {
  "auto": false
}
```

Не заменяйте весь файл конфигурации — добавьте поле `compaction` в существующий JSON, сохранив остальные настройки.

## Быстрое обновление после новой версии

1. Получите новую версию:
   - из git-репозитория:
     ```sh
     cd /path/to/OpenCode-context-limit-warning-plugin
     git pull
     ```
   - или скачайте zip-архив релиза со страницы GitHub Releases и распакуйте его.

2. Скопируйте файлы плагина поверх установленной папки:
   ```sh
   mkdir -p ~/.config/opencode/plugins/context-limit-warning
   cp -a /path/to/context_limit_warning_plugin/. \
     ~/.config/opencode/plugins/context-limit-warning/
   ```
   Здесь `/path/to/context_limit_warning_plugin` — папка с `package.json`, `index.ts`, `tui.tsx` и `version.ts`. После `git pull` это папка `context_limit_warning_plugin` в корне репозитория, после распаковки zip — распакованная папка `context_limit_warning_plugin`.

3. Перезапустите OpenCode: закройте TUI и запустите заново:
   ```sh
   opencode
   ```

4. Проверьте версию: в TUI выполните:
   ```text
   /context-limit
   ```
   Внизу уведомления должна отображаться версия, совпадающая с последним тегом релиза, например:
   ```text
   Версия плагина: v0.2.2
   ```

## Как проверить, что предупреждение работает

1. Запустите обычный полноэкранный TUI:

   ```sh
   opencode
   ```

2. Поработайте в сессии, пока заполнение контекста не достигнет порога (по умолчанию 85%).
3. После завершения ответа LLM в правом верхнем углу должно появиться постоянное предупреждение:

   ```text
   Контекст сессии почти заполнен
   Использовано ...%. | Порог: 85%.
   ```

4. Закрыть его можно:
   - клавишей `Esc`;
   - кликом по `✕`.

5. Если после закрытия отправить ещё один запрос и контекст всё ещё выше порога, предупреждение появится снова после ответа.

Плагин работает в интерактивном TUI (`opencode`), а не в `opencode run`.

## Как изменить порог 85% (пример для 90%)

По умолчанию используется `0.85` (85%). Допустим, нужен порог `90%` — для этого нужно указать `threshold: 0.9`.

Важно: `options` в `opencode.json` / `opencode.jsonc` передаются серверной части плагина. Наш плагин — TUI-плагин, и его `context.options` берутся из `~/.config/opencode/cli.json` (секция `plugins`). Поэтому кастомный `threshold` нужно задавать именно в `cli.json`.

### Шаг 1. Откройте `~/.config/opencode/cli.json`

Файл находится здесь:

```text
~/.config/opencode/cli.json
```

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

Если `cli.json` создаётся с нуля, то его содержание должно быть таким:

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
  "something": {
    ... существующие настройки (tabs, keybinds, session) без изменений ...
  }, # запятая перед "plugins" обязательна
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

Путь `./plugins/context-limit-warning` указывается относительно `cli.json`, то есть ведёт в `~/.config/opencode/plugins/context-limit-warning`.

`threshold` — доля от `0` до `1`: `0.9` = 90%, `0.6` = 60%, `0.85` = 85% (значение по умолчанию).

### Шаг 3. Проверьте, что JSON валиден

```sh
python3 -m json.tool ~/.config/opencode/cli.json > /dev/null && echo OK
```

### Шаг 4. Перезагрузите TUI

В TUI выполните:

```text
opencode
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

## Альтернативный способ: явное подключение через конфиг

Если не хочется полагаться на автоподключение из `~/.config/opencode/plugins/`, плагин можно подключить явно.

Скопируйте папку, например, в `~/.config/opencode/plugins/context-limit-warning`, затем добавьте в `~/.config/opencode/opencode.json` или `opencode.jsonc` поле `plugins`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./plugins/context-limit-warning"]
}
```

Не заменяйте весь файл этим примером — добавьте поле `plugins` в существующий конфиг, сохранив остальные настройки.

Путь указывается относительно файла конфигурации. Для глобального конфига `~/.config/opencode/opencode.json` это `~/.config/opencode/plugins/context-limit-warning`.

После редактирования можно проверить, что JSON валиден:

```sh
python3 -m json.tool ~/.config/opencode/opencode.json > /dev/null && echo OK
```

Если у вас используется `opencode.jsonc`, проверьте соответствующий файл.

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
- Проверьте активный порог командой `/context-limit` в TUI.

## Как удалить плагин

```sh
rm -rf ~/.config/opencode/plugins/context-limit-warning
```

И удалить строки подключение в cli.jsom и config.json.


После этого выполните `/reload` в TUI или перезапустите OpenCode. Настройка `compaction.auto: false` в конфиге при этом останется.
