# Velo X Windows 全内置「绿色整合包」一键打包脚本
# 用法：在已配置好环境的 Windows 电脑上右键 -> 使用 PowerShell 运行，或在终端执行：
#   powershell -ExecutionPolicy Bypass -File .\scripts\pack-win-green-bundle.ps1

param(
  [string]$VideoKitDir = "C:\Users\Elena\VideoKit-Web",
  [string]$OutDir = "$env:USERPROFILE\Desktop\Velo-X-Win-GreenBundle"
)

$ErrorActionPreference = "Stop"
Write-Host "=== 开始制作 Windows 全内置绿色分发包 ===" -ForegroundColor Cyan

# 1. 确认便携版 Velo X .exe
$portableExe = Get-ChildItem -Path ".\dist" -Filter "*Velo*X*.exe" -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch "Setup" } | Select-Object -First 1
if (-not $portableExe) {
  Write-Host "未在 dist\ 找到便携版 exe，正在自动打包..." -ForegroundColor Yellow
  npm install
  npm run dist:win
  $portableExe = Get-ChildItem -Path ".\dist" -Filter "*Velo*X*.exe" | Where-Object { $_.Name -notmatch "Setup" } | Select-Object -First 1
}
if (-not $portableExe) { throw "打包失败：未找到便携版 Velo X .exe" }

# 2. 创建输出目录结构
if (Test-Path $OutDir) { Remove-Item -Path $OutDir -Recurse -Force }
New-Item -ItemType Directory -Path "$OutDir\runtime\bin" -Force | Out-Null
New-Item -ItemType Directory -Path "$OutDir\runtime\presets" -Force | Out-Null

# 3. 复制 Velo X 便携版主程序
Copy-Item -Path $portableExe.FullName -Destination "$OutDir\Velo-X.exe" -Force
Write-Host "[1/5] 已复制 Velo-X.exe" -ForegroundColor Green

# 4. 复制内置 node.exe 与 ffmpeg.exe / ffprobe.exe
$nodeCmd = (Get-Command node -ErrorAction Stop).Source
$ffmpegCmd = (Get-Command ffmpeg -ErrorAction Stop).Source
$ffprobeCmd = (Get-Command ffprobe -ErrorAction SilentlyContinue).Source
Copy-Item -Path $nodeCmd -Destination "$OutDir\runtime\bin\node.exe" -Force
Copy-Item -Path $ffmpegCmd -Destination "$OutDir\runtime\bin\ffmpeg.exe" -Force
if ($ffprobeCmd) { Copy-Item -Path $ffprobeCmd -Destination "$OutDir\runtime\bin\ffprobe.exe" -Force }
Write-Host "[2/5] 已内置 node.exe + ffmpeg.exe + ffprobe.exe" -ForegroundColor Green

# 5. 复制完整的 VideoKit-Web（含 electron 与 assets\fonts）
if (-not (Test-Path "$VideoKitDir\bin\videokit-web-server.cjs")) {
  throw "未找到 $VideoKitDir\bin\videokit-web-server.cjs，请先确认 VideoKitDir 参数"
}
Copy-Item -Path $VideoKitDir -Destination "$OutDir\runtime\VideoKit-Web" -Recurse -Force
Write-Host "[3/5] 已内置 VideoKit-Web（含完整字体库）" -ForegroundColor Green

# 6. 复制团队自建预设（T字幕 + 覆层组 + 覆层素材）
$presetSrc = "$env:APPDATA\videokit\videokit-presets"
if (Test-Path $presetSrc) {
  Copy-Item -Path "$presetSrc\*" -Destination "$OutDir\runtime\presets" -Recurse -Force
  Write-Host "[4/5] 已打包本机 VideoKit 自建预设与覆层素材" -ForegroundColor Green
} else {
  Write-Host "[4/5] 未检测到本机预设目录（可稍后将 local-storage-presets.json 放入 runtime\presets）" -ForegroundColor Yellow
}

# 7. 生成同事使用说明
@"
Velo X 绿色整合包（Windows 免安装版）
====================================
1. 将本文件夹解压到 D 盘（路径尽量不要含特殊符号）。
2. 直接双击 Velo-X.exe 打开软件（无需安装 Node.js 或 FFmpeg）。
3. 进入「🎬 VideoKit剪辑」：
   - 点击「▶ 一键启动本地服务」（软件会自动识别同级 runtime 绿色环境）
   - 在「3 监控文件夹全自动出片」中选中你的 Google Drive 同步目录并保存。
"@ | Set-Content -Path "$OutDir\使用说明.txt" -Encoding UTF8

Write-Host "[5/5] 全部完成！输出目录：$OutDir" -ForegroundColor Cyan
Write-Host "直接把该文件夹右键压缩为 .zip 发给同事即可！" -ForegroundColor Cyan
