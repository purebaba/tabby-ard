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

`npm pack` 会自动构建并生成 `tabby-ard-0.1.0.tgz`。在本机的 Tabby 插件目录中安装，再重启 Tabby。

```sh
npm install /absolute/path/to/tabby-ard-0.1.0.tgz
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
4. 打开配置后会进入桌面标签页。可切换只读模式，或在 ARD 配置中选择共享 Mac 当前显示器或使用虚拟显示器。工具栏提供断开和手动传送文本剪贴板的按钮。

要连接标准 VNC 服务器，将配置中的协议设置为 **VNC**。如果已经通过 SSH 将目标屏幕共享端口转发到本机，在配置中填入 `127.0.0.1` 和转发后的本地端口。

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
| `src/clipboard` | Tabby 与远程桌面之间的手动文本剪贴板 |

插件内 SSH 隧道、UDP 媒体传输及 HEVC 高性能模式属于后续阶段。

## 上游

- Tabby 插件接入参考 [tabby-rdp](https://github.com/meanaverage/tabby-rdp)。
- ARD 和 VNC 实现来自固定版本的 [noVNC-ARD 源码](https://github.com/peetinc/noVNC-ARD/tree/d699293635083c9e0c30c8f9480993865653772a) 及其 [noVNC 子模块源码](https://github.com/novnc/noVNC/tree/8e1ebdffba02e651c399dacef841f8941f6ad6e4)。插件包中的 `dist/runtime` 包含上游运行时代码和许可证。
