# Claude Theme for VS Code & Visual Studio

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

### Visual Studio 2022 / 2026 (`vs-themes/` & `vs-vsix/`)
Includes **Claude Light** and **Claude Dark** with unified editor/tool-window backgrounds (`#FAF9F5` / `#1F1E1C`) and boosted comment/text contrast for ClearType rendering.

## Installation

### VS Code
Download `claude-theme-0.2.1.vsix` (from Releases or build locally) and run:
```powershell
code --install-extension claude-theme-0.2.1.vsix --force
```
Press `Ctrl+K Ctrl+T` and pick any **Claude** variant.

### Visual Studio (IDE)
1. Close Visual Studio.
2. Double-click `claudetheme.VS-0.1.2.vsix` to install.
3. Reopen Visual Studio and select **Claude Dark** or **Claude Light** under **Tools → Theme**.

## Build from Source

### VS Code (Node.js, zero runtime dependencies)
```powershell
npm run build
npx @vscode/vsce package --allow-missing-repository
```
Edit `src/palette.mjs` to tweak any color token and re-run `npm run build` to regenerate all 6 themes.

### Visual Studio (MSBuild + Microsoft.VSSDK.BuildTools)
```powershell
& "C:\Program Files\Microsoft Visual Studio\18\Community\MSBuild\Current\Bin\MSBuild.exe" vs-vsix\ClaudeTheme.VS.csproj /restore /t:Rebuild /p:Configuration=Release
```

## Credits & Disclaimer
- Workbench & syntax template adapted from [ayu-theme/vscode-ayu](https://github.com/ayu-theme/vscode-ayu) (MIT License, Copyright (c) 2016 Ike Kurghinyan).
- Visual Studio `.pkgdef` conversion powered by [microsoft/theme-converter-for-vs](https://github.com/microsoft/theme-converter-for-vs).
- This is an unofficial community theme inspired by Claude's visual design and is not affiliated with or endorsed by Anthropic.
