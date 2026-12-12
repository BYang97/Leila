## Leila 简体中文版

此分支基于 [tshadofr/Leila v2.1.0](https://github.com/tshadofr/Leila/tree/v2.1.0)，于 2026 年 12 月 12 日加入简体中文界面。感谢原作者 tshado 和所有上游贡献者。以下英文说明中的下载链接与校验值属于原版，中文程序需要从本分支构建，文件哈希会不同。

### 使用

- 中文版覆盖启动页、游戏库、快捷设置、运行环境检查、设置、备份和启动器产生的进度及错误提示。引擎、游戏内菜单、字幕和外部组件的原始报错保留原样。
- 请先退出游戏和其他 Leila 实例。打开中文版后，已有设置可直接沿用。首次使用时选中包含 `game_scarlett_master.exe` 的目录，点击左侧卡片上的“启动游戏”。首次编译着色器和管线需要时间。
- 中文版与同版本原版共用 `%APPDATA%\Leila\config.json` 以及原有安装目录、缓存和存档。在任一版本修改设置都会影响另一版本。切回英文时先退出中文版，再打开原版即可。
- 本分支不提供游戏文件，也不向原作者发布的英文程序推送更新。请使用自己的游戏副本。

### 从源码构建

在 Windows 上准备下文 Building 一节列出的开发工具。在仓库根目录打开 PowerShell，确认当前分支为 `feat/zh-cn`。先检查引擎构建脚本，执行时它会下载上游依赖并重建引擎资源目录。

```powershell
powershell -NoProfile -File .\engine\build.ps1
if ($LASTEXITCODE -ne 0) { throw '引擎构建失败' }
Set-Location launcher
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw '前端依赖安装失败' }
npm.cmd run release -- -- --locked
if ($LASTEXITCODE -ne 0) { throw '启动器构建失败' }
Copy-Item -LiteralPath .\src-tauri\target\release\leila.exe -Destination .\src-tauri\target\release\Leila-zh-CN.exe
Get-FileHash .\src-tauri\target\release\Leila-zh-CN.exe -Algorithm SHA256
```

### 更新与发布

本 fork 的默认分支是 `feat/zh-cn`。[GitHub Actions](https://github.com/BYang97/Leila/actions/workflows/leila-zh.yml) 每天北京时间 09:17 检查上游标记为 Latest 的正式版，接受 `v主版本.次版本.修订号`。GitHub 可能延迟执行。公开仓库若连续 60 天没有活动，GitHub 可能停用定时工作流，届时可在 Actions 中重新启用。手动运行时，勾选 `verify_current` 只验证当前版本，取消勾选会立即检查更新。

1. 以 `.github/zh/base.json` 中的版本和提交为基线做三方比较，在本仓库创建 `sync/zh-cn-vX.Y.Z` 到 `feat/zh-cn` 的 PR。不会更新 `main`。同一版本已有 PR 时不会重复创建。关闭 PR 表示跳过该版本，需要继续时请重新打开。
2. 发生冲突时会创建草稿。按基线文件中的清单逐项解决并清空 `conflicts`，推送到同一个更新分支即可重新验证。涉及上游工作流、Git 属性、子模块或符号链接的改动需要人工检查。上游新增文案也需要审校，自动合并会保留已有译文，无法保证新增界面已翻译。
3. 核对差异、依赖、启动行为和中文界面，等待 PR 最新提交的 **Leila / zh-CN** 检查成功。只有仓库所有者合并该更新 PR 才表示批准发版。请使用合并提交或压缩合并。未合并、检查未通过或合并版本不匹配时不会发布。
4. 合并后在独立的 Windows 环境重新编译引擎、执行前端构建和 Rust 测试、打包并核对引擎。发布任务仅取本次构建的程序，上传到 [Releases](https://github.com/BYang97/Leila/releases) 草稿，核对 GitHub 返回的 SHA-256 后公开 `vX.Y.Z-zh-CN`。不覆盖同名标签或已有发布。下载后请对照 `SHA256SUMS.txt`。更新不会自动替换本机程序。

如构建失败，在 Actions 查看失败步骤并修复后重试。如果发现同名草稿，请先核对附件和校验值，避免误发布。上游原有的 `scripts/release.ps1` 指向原作者仓库，不能用于本分支发布。

---


<p align="center">
  <img src="launcher/src-tauri/icons/icon.png" width="140" alt="Leila Winter Update">
</p>

<h1 align="center">Leila Winter Update</h1>

<h2 align="center">Now runs on AMD and NVIDIA cards</h2>

<p align="center">
  <b>Your game on PC with one click.</b><br>
  By tshado.
</p>

<p align="center">
  <a href="https://github.com/tshadofr/Leila/releases/latest"><img src="https://img.shields.io/badge/Download-leila.exe-111111?style=for-the-badge&logo=windows&logoColor=white" alt="Download leila.exe"></a>
  <a href="https://discord.gg/5TTPDJ26z"><img src="https://img.shields.io/badge/Discord-Join%20the%20Leila%20server-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join the Leila Discord"></a>
</p>

<p align="center">
  Leila Winter Update is built on the best public work, all in one place, with our own work on top.
</p>

## How to use

1. Download `leila.exe` from [Releases](https://github.com/tshadofr/Leila/releases/latest). Only get it there, and check its SHA-256 (see [Check your download](#check-your-download)).
2. Open it and pick your game folder.
3. Press Play.

That's all. Leila picks good starting settings for your PC the first time it opens. The first start builds the shaders, with progress shown. Everything else can be changed in the launcher.

Leila does not include the game or any of its files. You need your own copy.

## Features

**Launcher**

- One portable exe, no installer.
- Starting settings picked for your PC, so the first start already looks and runs its best.
- Quick settings on the Play page: graphics, upscaling, frame generation and frame rate, one click each.
- NVIDIA DLSS on RTX cards, AMD FSR upscaling and FSR frame generation on every other card.
- DLSS frame generation on RTX 30 cards through [MFG Unlocker](https://github.com/dashdogy/MFG-Unlocker), set up for you (experimental).
- Shaders built before the first start, and again only when an update changes them.
- A check of what your PC needs (Visual C++ runtime, drivers, memory, page file, free space) with one-click fixes where possible.
- A frame rate estimate from your own past runs.
- Winter look: ice theme, frost background and a winter poster on the Play page.
- Choice of upscaler (DLSS or FSR) and DLSS look (newest or classic), plus 1080p output and both console profiles.
- Texture detail setting, for cards that run short of video memory.
- Frame pacing setting, smooth by default with frame generation.
- HDR, Reflex and first-person view, shared with the game's own menu.
- Graphics settings (detail distance, grass, shadows, reflections and more) applied in the game.
- Export and import of settings and saves.
- Shaders built on most CPU threads, with the time left shown, and built again when the game finds new ones.
- One launch at a time: a restart from the game's menu waits for the last one to close.
- NVIDIA shader cache size set once on the first launch, to stop crashes when going back into the game.
- Extra crash data saved for the next launch after a graphics crash, to help fix it.
- The logo intro when the game starts.

**In the game**

- Leila's own look for every in-game box, the frame rate line and the stats panel.
- **Mod menu** (F4): heal and armour, wanted level, time of day, weather and more. It can be switched off in Settings.
- **F1**: save export and import, key bindings, the frame rate line and the stats panel.
- Story saves also written as readable JSON.
- Ray-traced lighting for fast PCs (off by default).
- Fixes for AMD cards: no driver crash when the pipeline cache loads, no device resets from copy work.
- Leila's name and icon on the game window and the taskbar.

## Requirements

- Windows 10 or 11, 64-bit
- A CPU with AVX2
- A Direct3D 12 graphics card with a recent driver (NVIDIA, AMD or Intel)
- 16 GB of RAM at least (32 GB recommended), and a page file of 24 GB or more on 16 GB
- An SSD with room for the shader cache

## Building

Only needed if you build Leila yourself. Players just download `leila.exe`.

You need Windows, Git, [Rust](https://rustup.rs), [Node.js](https://nodejs.org) 20.19 or newer, [Python](https://www.python.org) 3, and the Visual Studio Build Tools with "Desktop development with C++" and a Windows SDK.

```powershell
git clone https://github.com/tshadofr/Leila
cd Leila
powershell -ExecutionPolicy Bypass -File engine\build.ps1
cd launcher
npm ci
npm run release
```

`engine\build.ps1` downloads the larp version named in `engine\BASE`, applies the patches in `engine\patches` in order, and builds the engine.

The exe ends up in `launcher\src-tauri\target\release\leila.exe`.

## Credits

Leila is made by tshado.

- **miz** ([mizzied](https://github.com/mizzied)): lots of the texture fixes.
- Based on L and every fork of it, all in one, with our own patches on top, found in the [patches folder](engine/patches).
- DLSS frame generation on RTX 30: [MFG Unlocker](https://github.com/dashdogy/MFG-Unlocker) by dashdogy, brought into Leila by nexpid.
- Downloaded or bundled, each under its own licence: NVIDIA DLSS (Streamline), AMD FidelityFX, Microsoft's Direct3D 12 Agility SDK and MFG Unlocker.

## Check your download

Each release's notes give the SHA-256 of its `leila.exe`. In PowerShell, in the folder you downloaded it to:

```powershell
Get-FileHash .\leila.exe -Algorithm SHA256
```

If the hash is not the one in the release notes, do not run the file. Leila is only released here.

## Community and bugs

- Discord: **https://discord.gg/5TTPDJ26z**
- Bugs: open an [issue](https://github.com/tshadofr/Leila/issues) with what happened, your PC (CPU, GPU, RAM, Windows version), your Leila version and the newest log (Settings, Engine, Open logs).

## License

GNU General Public License v3.0. See `LICENSE`.

## Disclaimer

Leila does not provide the game or any of its files, and is not affiliated with or endorsed by the game's publisher.
