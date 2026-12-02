# Muse 多账号指挥台 v0.15.5（GitHub Actions 双端自动打包版）

## 一键在云端同时编译 Windows (.exe) 和 macOS (.dmg) 独立安装包
使用本仓库模板，不需要本机有 Windows 电脑，分发给别人时对方也**无需安装 Node.js 或任何环境**。

### 使用步骤
1. 在 GitHub 上新建一个 **Private（私有）仓库**（代码不公开）。
2. 把本文件夹里的全部文件上传到该仓库（确保 `.github/workflows/build.yml` 在仓库根目录里）。
3. 打开仓库顶部的 **Actions** 标签页 → 左侧点击 **Build Windows & macOS Desktop Apps** → 点击右侧 **Run workflow** 按钮。
4. 等待约 3～5 分钟，任务变绿后点进去，在页面最底部的 **Artifacts** 区域即可直接下载：
   - `Muse-Console-Windows`：包含 Windows 安装版 `.exe` + 绿色免安装便携版 `.exe`
   - `Muse-Console-macOS`：包含 Apple 芯片（M1/M2/M3/M4）和 Intel 芯片的 `.dmg` 安装包

### 进阶：自动生成 Release 下载页
如果你用 Git 推送一个版本标签（如 `git tag v0.15.5 && git push origin v0.15.5`），GitHub Actions 会自动创建一个 Release 页面并把所有安装包挂上去。
