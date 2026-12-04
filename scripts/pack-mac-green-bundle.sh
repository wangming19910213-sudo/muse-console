#!/bin/bash
# Velo X macOS 全内置「绿色整合包」一键打包脚本
# 用法：chmod +x scripts/pack-mac-green-bundle.sh && ./scripts/pack-mac-green-bundle.sh

set -e
VIDEOKIT_DIR="${1:-$HOME/Downloads/VideoKit-4.7.10}"
OUT_DIR="${2:-$HOME/Desktop/Velo-X-Mac-GreenBundle}"

echo "=== 开始制作 macOS 全内置绿色分发包 ==="

# 1. 找到或打包 Velo X.app
APP_SRC="$(find ./dist -maxdepth 2 -name "Velo X.app" 2>/dev/null | head -n 1)"
if [ -z "$APP_SRC" ]; then
  echo "未在 dist/ 找到 Velo X.app，正在自动打包..."
  npm install
  npm run dist:mac
  APP_SRC="$(find ./dist -maxdepth 2 -name "Velo X.app" 2>/dev/null | head -n 1)"
fi
if [ -z "$APP_SRC" ]; then
  echo "❌ 未找到 Velo X.app"
  exit 1
fi

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR/runtime/bin" "$OUT_DIR/runtime/presets"

# 2. 复制 Velo X.app
cp -R "$APP_SRC" "$OUT_DIR/Velo X.app"
echo "[1/5] 已复制 Velo X.app"

# 3. 复制 node 与 ffmpeg-full
NODE_BIN="$(command -v node)"
FFMPEG_BIN="/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg"
FFPROBE_BIN="/opt/homebrew/opt/ffmpeg-full/bin/ffprobe"
[ ! -f "$FFMPEG_BIN" ] && FFMPEG_BIN="$(command -v ffmpeg)"
[ ! -f "$FFPROBE_BIN" ] && FFPROBE_BIN="$(command -v ffprobe || true)"

cp "$NODE_BIN" "$OUT_DIR/runtime/bin/node"
cp "$FFMPEG_BIN" "$OUT_DIR/runtime/bin/ffmpeg"
[ -n "$FFPROBE_BIN" ] && [ -f "$FFPROBE_BIN" ] && cp "$FFPROBE_BIN" "$OUT_DIR/runtime/bin/ffprobe"
chmod +x "$OUT_DIR/runtime/bin/"*
echo "[2/5] 已内置 node + ffmpeg"

# 4. 复制 VideoKit-4.7.10
if [ ! -f "$VIDEOKIT_DIR/bin/videokit-web-server.cjs" ]; then
  echo "❌ 未找到 $VIDEOKIT_DIR/bin/videokit-web-server.cjs"
  exit 1
fi
cp -R "$VIDEOKIT_DIR" "$OUT_DIR/runtime/VideoKit-Web"
echo "[3/5] 已内置 VideoKit-Web"

# 5. 复制团队自建预设（T字幕 + 覆层组 + 覆层素材）
PRESET_SRC="$HOME/Library/Application Support/videokit/videokit-presets"
if [ -d "$PRESET_SRC" ]; then
  cp -R "$PRESET_SRC/"* "$OUT_DIR/runtime/presets/" 2>/dev/null || true
  echo "[4/5] 已打包自建预设与覆层素材"
fi

cat > "$OUT_DIR/使用说明.txt" << 'EOF'
Velo X 绿色整合包（macOS 免配置版）
==================================
1. 将整个文件夹放到本地目录（不要把 Velo X.app 和 runtime 拆开）。
2. 双击 Velo X.app 打开（首次如遇系统提示无法验证开发者，右键点「打开」即可）。
3. 进入「🎬 VideoKit剪辑」直接点「▶ 一键启动本地服务」，选择 Google Drive 监控目录即可使用。
EOF

echo "[5/5] 全部完成！输出目录：$OUT_DIR"
echo "把该文件夹右键压缩为 .zip 发给同事即可！"
