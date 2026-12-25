# Tabby ARD

在 Tabby 标签页中连接 macOS 屏幕共享，也可连接标准 VNC 服务器。初版使用 noVNC-ARD 的标准 ARD 会话，默认直连 TCP 5900。

## 构建和本地安装

需要 Git、Node.js 20 或更新版本，以及桌面版 Tabby。

```sh
git submodule update --init --recursive
npm ci
npm run typecheck
npm pack
```

`npm pack` 会自动构建并生成 `tabby-ard-0.3.0.tgz`。在本机的 Tabby 插件目录中安装，再重启 Tabby。

```sh
npm install /absolute/path/to/tabby-ard-0.3.0.tgz
```

| 系统 | Tabby 插件目录 |
| --- | --- |
| macOS | `~/Library/Application Support/tabby/plugins` |
| Linux | `~/.config/tabby/plugins` |
| Windows | `%APPDATA%\tabby\plugins` |

### Windows 手动安装

如果使用 ZIP 安装包，先退出 Tabby。解压 ZIP 后，将里面的 `tabby-ard` 文件夹复制到 `%APPDATA%\tabby\plugins\node_modules`。安装完成后应能在 `node_modules\tabby-ard` 下看到 `package.json` 和 `dist` 文件夹。重新打开 Tabby，即可新建 **Remote Desktop (ARD / VNC)** 配置。

## 连接 macOS

1. 在目标 Mac 的「系统设置 → 通用 → 共享」中启用「屏幕共享」或「远程管理」，并授予登录账号访问权限。Mac 应通过局域网、VPN 或 SSH 本地端口转发可达。
2. 在 Tabby 中打开「Settings → Profiles & connections → New profile」，选择 **Remote Desktop (ARD / VNC)**。
3. 保持 ARD 协议，填写 Mac 的主机名或 IP，端口默认是 `5900`。可预填用户名，密码在远程服务器要求时输入。
4. 打开配置后会进入桌面标签页。可切换只读模式，或在 ARD 配置中选择共享 Mac 当前显示器或使用虚拟显示器。连接后，右键标签页标题可找到会话操作。把鼠标从远程画面向下移入黑边，可触发远程 Mac 屏幕底边的自动隐藏 Dock。

要连接标准 VNC 服务器，将配置中的协议设置为 **VNC**。如果已经通过 SSH 将目标屏幕共享端口转发到本机，在配置中填入 `127.0.0.1` 和转发后的本地端口。

### 虚拟显示器分辨率

将 **Display** 设为 **Virtual display** 后，**Virtual display resolution** 默认在连接时按 Tabby 远程画布的设备像素请求分辨率。如果此时窗口还没有可测量的尺寸，使用 1920×1080。也可以选 **1920 × 1080** 固定请求这个尺寸，或选 **Mac default** 由服务端决定。

请求在每次连接时发送一次。macOS 决定最终尺寸，底层库也可能按支持的范围调整尺寸。诊断面板中的 **Virtual display target** 显示目标，**Remote framebuffer** 显示收到的实际大小。

### 画质和连接诊断

ARD 配置中的 **ARD quality** 可选 **Adaptive**（默认）或 **Millions (full color)**。连接后，在 Tabby 标签页标题上右键，打开 **ARD quality** 可临时切换当前会话的画质。保存到配置中的档位会在下次连接时生效。

连接后，右键标签页标题，选择 **Show connection diagnostics**。面板每秒显示一次远端帧缓冲尺寸、本地画布的设备像素尺寸、缩放比例、下行速率和完成的帧缓冲更新次数。ARD 会话还会显示当前画质档位。下行速率包含 TCP 应用数据，帧缓冲更新次数按 RFB 消息计数。

### 滚动、快捷键和剪贴板

- 在 ARD 配置的 **Scroll direction** 中可以选择 **Standard** 或 **Natural (reversed)**。标准模式沿用原滚动方向。
- Windows 上的 ARD 配置默认启用 **Map Ctrl to Command for Windows shortcuts**。远程画面获得焦点时，Windows 的 Ctrl 映射到 Mac 的 Command，Windows 键映射到 Mac 的 Control。可以在连接配置中关闭映射。Windows 自己拦截的系统快捷键仍由 Windows 处理。
- **Sync clipboard text while the remote desktop is focused** 默认开启。正常复制、粘贴即可传输文本，标签页右键菜单仍提供手动操作。只读会话关闭自动同步。

### 文件传输

在 ARD 配置中启用 **Transfer files over SFTP**，并填写 Mac 用户名。Mac 需要打开「系统设置 → 通用 → 共享 → 远程登录」。客户端需能通过 OpenSSH 的密钥或代理登录，且已验证 Mac 的 SSH 主机密钥。SFTP 使用同一主机，SSH 端口跟随客户端 OpenSSH 配置。

- 将 Windows 文件拖到远程画面上，文件会上传到 Mac 主目录下新建的 `tabby-upload-…` 文件夹。
- 右键标签页标题，选 **Paste copied files…**，在输入框中粘贴系统剪贴板提供的文件。系统只提供文本或路径时，可直接拖入文件。
- 右键标签页标题，选 **Download remote file…**，填写 Mac 上的文件路径（例如 `Desktop/report.pdf`），再选 Windows 保存目录。文件会保存到新建的 `tabby-download-…` 子目录。

## 源码结构

| 目录 | 职责 |
| --- | --- |
| `src/plugin` | Tabby 插件入口、桌面标签页和标签页恢复 |
| `src/profiles` | 连接配置、编辑表单和配置类型注册 |
| `src/session` | 会话建立、登录、断开和资源清理 |
| `src/transport` | TCP 直连，预留 UDP 与插件内 SSH 隧道 |
| `src/engines/vnc` | 标准 noVNC 客户端接口 |
| `src/engines/ard` | noVNC-ARD 加载和会话选项 |
| `src/engines/highperf` | 预留高性能模式 |
| `src/renderer` | 加载浏览器模块、配置桌面画布 |
| `src/input` | 远程画布和 Tabby 标签页的输入焦点 |
| `src/clipboard` | Tabby 与远程桌面之间的文本剪贴板同步 |

插件内 SSH 隧道、UDP 媒体传输及 HEVC 高性能模式属于后续阶段。

## 上游

- Tabby 插件接入参考 [tabby-rdp](https://github.com/meanaverage/tabby-rdp)。
- ARD 和 VNC 实现来自固定版本的 [noVNC-ARD 源码](https://github.com/peetinc/noVNC-ARD/tree/d699293635083c9e0c30c8f9480993865653772a) 及其 [noVNC 子模块源码](https://github.com/novnc/noVNC/tree/8e1ebdffba02e651c399dacef841f8941f6ad6e4)。插件包中的 `dist/runtime` 包含上游运行时代码和许可证。
