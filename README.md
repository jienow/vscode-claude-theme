# Claude Theme for VS Code, JetBrains, Visual Studio & OpenCode

Warm editorial UI inspired by **Claude** (parchment light, charcoal mirage, deep dark, and terracotta accents) paired with **Ayu** syntax highlighting for crisp, low-glare coding.

## Preview

### Claude Light
![Claude Light](assets/preview-light.jpg)

### Claude Mirage
![Claude Mirage](assets/preview-mirage.jpg)

### Claude Dark
![Claude Dark](assets/preview-dark.jpg)

## Variants

### VS Code (`themes/`)
Built on the `ayu-theme/vscode-ayu` 360+ workbench key template, with both **Bordered** (default) and **Unbordered** variants:

| Theme | Editor BG | UI BG | Accent | Syntax Palette |
| :--- | :--- | :--- | :--- | :--- |
| **Claude Light** / **Unbordered** | `#FAF9F5` | `#F4F2EC` | `#C6613F` | Ayu Light |
| **Claude Mirage** / **Unbordered** | `#262624` | `#22211F` | `#D97757` | Ayu Mirage |
| **Claude Dark** / **Unbordered** | `#1B1A18` | `#161513` | `#D97757` | Ayu Dark |

### JetBrains IDEs (`jetbrains/`)
Supports IntelliJ IDEA, PyCharm, WebStorm, CLion, GoLand, Rider, PhpStorm, DataGrip, and Android Studio (`2023.2+`, including New UI & Islands UI). Generated from the same `src/palette.mjs` color source as VS Code, providing **Claude Light**, **Claude Mirage**, and **Claude Dark** (UI theme + Editor Color Scheme).

### Visual Studio 2022 / 2026 (`vs-themes/` & `vs-vsix/`)
Includes **Claude Light** and **Claude Dark** with unified editor/tool-window backgrounds (`#FAF9F5` / `#1F1E1C`) and boosted comment/text contrast for ClearType rendering.

### OpenCode CLI / TUI & Desktop (`opencode/`)
Generated from the same `src/palette.mjs` color source:
- **CLI / TUI (`opencode/themes/`)** — Native OpenCode V2 themes (`base` + `light`/`dark` hue scales, `@dialog` surfaces, diff/find/syntax/markdown tokens):

| Theme (`cli.json` name) | Modes | Palette | Best For |
| :--- | :--- | :--- | :--- |
| **`claude`** (`claude.json`) | `light` + `dark` | Claude Light (`#FAF9F5`) / Claude Mirage (`#262624`) | Adaptive `mode: "system"` following terminal appearance |
| **`claude-light`** (`claude-light.json`) | `light` | Claude Light (`#FAF9F5`) | Always warm parchment light |
| **`claude-mirage`** (`claude-mirage.json`) | `dark` | Claude Mirage (`#262624`) | Always warm charcoal mirage |
| **`claude-dark`** (`claude-dark.json`) | `dark` | Claude Dark (`#1B1A18`) | Always deep charcoal dark |

- **Desktop GUI (`opencode/desktop-plugin/`)** — OpenCode GUI plugin (`./gui-experimental`) registering **Claude** (Light `#FAF9F5` + Mirage `#262624`, following Desktop's Light/Dark/System color scheme) in **Settings → Appearance → Theme** (`desktop-theme.json` format).

## Installation

### VS Code
Install from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=jienow.jienow-claude-theme) (`jienow.jienow-claude-theme`), or install a locally built `.vsix`:
```powershell
code --install-extension jienow-claude-theme-0.2.2.vsix --force
```
Press `Ctrl+K Ctrl+T` and pick any **Claude** variant.

### JetBrains IDEs
1. Build the plugin ZIP (`jetbrains/output/claude-theme-jetbrains-0.1.0.zip`) or download it from Releases.
2. Open **Settings → Plugins → ⚙️ → Install Plugin from Disk...** and select the `.zip` file.
3. Restart the IDE if prompted, then pick **Claude Light**, **Claude Mirage**, or **Claude Dark** under **Settings → Appearance & Behavior → Appearance → Theme**.

### Visual Studio (IDE)
1. Close Visual Studio.
2. Double-click `claudetheme.VS-0.1.2.vsix` to install.
3. Reopen Visual Studio and select **Claude Dark** or **Claude Light** under **Tools → Theme**.

### OpenCode CLI / TUI & Desktop
1. Generate and install both the TUI themes (`~/.config/opencode/themes/`) and the Desktop GUI plugin symlink (`~/.config/opencode/plugins/claude-theme` → `opencode/desktop-plugin`):
   ```powershell
   npm run install:opencode
   ```
   (Or copy `opencode/themes/*.json` manually for TUI, and symlink or reference `opencode/desktop-plugin` in `opencode.json` for Desktop.)
2. **CLI / TUI**: Press `Ctrl+P` → **Open settings** → **Theme**, or configure `~/.config/opencode/cli.json`:
   ```json
   {
     "theme": {
       "name": "claude",
       "mode": "system"
     }
   }
   ```
3. **Desktop GUI**: Open **Settings → Appearance → Theme** and pick **Claude** (switch Light / Dark / System via **Color scheme**; plugin toggle appears under **Settings → Extensions → Plugins**).

## Build from Source

### VS Code (Node.js, zero runtime dependencies)
```powershell
npm run build
npx @vscode/vsce package --allow-missing-repository
```
Edit `src/palette.mjs` to tweak any color token and re-run `npm run build` to regenerate all 6 themes.

### JetBrains IDEs (Node.js + JDK `jar`)
```powershell
npm run build:jetbrains
npm run validate:jetbrains
```
Outputs `jetbrains/output/claude-theme-jetbrains-0.1.0.zip`.

### Visual Studio (MSBuild + Microsoft.VSSDK.BuildTools)
```powershell
& "C:\Program Files\Microsoft Visual Studio\18\Community\MSBuild\Current\Bin\MSBuild.exe" vs-vsix\ClaudeTheme.VS.csproj /restore /t:Rebuild /p:Configuration=Release
```

### OpenCode CLI / TUI & Desktop (Node.js, zero runtime dependencies)
```powershell
npm run build:opencode
npm run validate:opencode
```
Outputs TUI themes to `opencode/themes/claude*.json` and the Desktop GUI plugin to `opencode/desktop-plugin/`. Run `npm run install:opencode` to sync TUI themes to `~/.config/opencode/themes/` and link the Desktop plugin into `~/.config/opencode/plugins/claude-theme`.

## Credits & Disclaimer
- Workbench & syntax template adapted from [ayu-theme/vscode-ayu](https://github.com/ayu-theme/vscode-ayu) (MIT License, Copyright (c) 2016 Ike Kurghinyan).
- Visual Studio `.pkgdef` conversion powered by [microsoft/theme-converter-for-vs](https://github.com/microsoft/theme-converter-for-vs).
- This is an unofficial community theme inspired by Claude's visual design and is not affiliated with or endorsed by Anthropic.
