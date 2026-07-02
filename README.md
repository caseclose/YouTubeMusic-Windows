# YouTube Music for Windows

<p align="center"><strong>原生体验的 Windows 桌面客户端</strong></p>

<p align="center">完整网页功能 · 系统集成 · 开源自用</p>

<p align="center">
  <a href="https://github.com/caseclose">
    <img src="https://img.shields.io/badge/设计_&_开发-caseclose-181717?style=for-the-badge&logo=github&logoColor=white" alt="设计 & 开发" />
  </a>
  <a href="mailto:fengw2002@gmail.com">
    <img src="https://img.shields.io/badge/Gmail-fengw2002%40gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Gmail" />
  </a>
  <a href="mailto:fengwang@stu.pku.edu.cn">
    <img src="https://img.shields.io/badge/北大邮箱-fengwang%40stu.pku.edu.cn-8B0000?style=for-the-badge&logo=telegram&logoColor=white" alt="北大邮箱" />
  </a>
</p>

<p align="center">Electron 壳 · 媒体键 · 系统托盘 · 迷你播放器</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" />
  <img src="https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Windows-10%2B-0078D4?logo=windows&logoColor=white" alt="Windows" />
</p>

---

## 为什么选择这个项目？

| | |
|:---:|:---:|
| 🎵 **完整网页体验** | 加载 [music.youtube.com](https://music.youtube.com)，搜索、播放列表、歌词、登录等功能与浏览器一致 |
| 🖥️ **Windows 原生集成** | 系统托盘、任务栏媒体控制、全局快捷键、迷你播放器 |
| 🎧 **媒体控制** | 键盘/耳机媒体键、托盘菜单播放控制、任务栏缩略图按钮 |
| 🔐 **会话持久化** | Google 登录状态本地保存，重启后保持登录 |
| 📦 **轻量可构建** | Electron + TypeScript，一键打包 `.exe` 安装包 |

---

## 功能清单

| 类别 | 功能 |
|------|------|
| 播放 | 完整 YouTube Music 网页播放、歌词、队列 |
| 登录 | Google 账号登录，OAuth 弹窗，会话持久化 |
| 系统集成 | 媒体键、任务栏 Now Playing、系统托盘 |
| 窗口 | 关闭后保留在托盘，窗口位置记忆 |
| 托盘 | 播放 / 暂停 / 上一首 / 下一首、显示主窗口、设置、退出 |
| 快捷键 | `Ctrl+Shift+Y` 切换主窗口，`Ctrl+Shift+M` 迷你播放器，`Ctrl+Shift+L` 喜欢 |
| 打包 | electron-builder 生成 Windows NSIS 安装程序 |

---

## 快速开始

### 开发

```bash
git clone https://github.com/caseclose/YouTubeMusic-Windows.git
cd YouTubeMusic-Windows
npm install
npm run dev
```

### 构建安装包

```bash
npm run build        # 编译
npm run dist         # 打包 Windows 安装程序 → release/
```

便携版：

```bash
npm run dist:portable
```

---

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| 媒体键 播放/暂停 | 播放 / 暂停 |
| 媒体键 下一首 | 下一首 |
| 媒体键 上一首 | 上一首 |
| `Ctrl+Shift+Y` | 显示 / 隐藏主窗口 |
| `Ctrl+Shift+M` | 切换迷你播放器 |
| `Ctrl+Shift+L` | 喜欢当前歌曲 |

---

## Google 登录

应用采用与 [YouTubeMusic-MacOS](https://github.com/caseclose/YouTubeMusic-MacOS) 相同的登录策略：

1. 在应用内点击「登录」，会弹出 Google OAuth 窗口
2. 若出现「浏览器可能不安全」，请点击 **重试**
3. 登录成功后 Cookie 保存在本地，重启无需重新登录

若应用内登录仍失败，可使用备用方案：

- 系统托盘 → **浏览器登录**
- 设置 → **在浏览器中登录并同步**

在 Chrome / Edge 完成登录后，点击「同步登录」即可导入 Cookie。

---

## Windows SmartScreen

未签名的安装包可能触发 SmartScreen 警告，点击「更多信息」→「仍要运行」即可继续安装。

---

## 免责声明

本应用为非 Google 官方客户端，使用需遵守 [YouTube 服务条款](https://www.youtube.com/t/terms)。

---

## 相关项目

- [YouTubeMusic-MacOS](https://github.com/caseclose/YouTubeMusic-MacOS) — macOS 版本

---

## License

[MIT](LICENSE)
