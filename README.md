# Project-PixelZ

俯视角像素动作游戏原型。演武场包含比利的双枪、安比的单手剑和狛野真斗的大剑。画板可以编辑像素部件和骨骼关键帧，并把修改应用到战斗中。

![比利的转身、行走和疾跑](docs/billy-motion.gif)

## 本地运行

需要 Node.js 20 或更新版本和 npm。首次安装依赖时需要联网。

```sh
git clone https://github.com/AAAAyl0n/PixelZZZ.git
cd PixelZZZ
npm ci
npm run build
```

用 Chrome 或 Edge 打开生成的 **`dist/index.html`**。游戏和画板都在这个文件里，可以离线运行。修改源码或素材后，重新运行 `npm run build` 并刷新页面。直接打开源码模板不会启动游戏。

## 操作

| 操作 | 按键 |
| --- | --- |
| 移动和瞄准 | WASD 或方向键移动，鼠标独立瞄准 |
| 攻击 | 左键或 J，按住连续射击或连招 |
| 闪步和疾跑 | 按一次 Shift 闪步，保持移动进入疾跑，松开移动键结束 |
| 切换角色 | C |
| 画板与骨骼动画 | E 打开，Esc 关闭 |
| 音效、特效、全屏、复位 | M、V、F、R |

战斗模拟 A 先生成两只普通以骸，清场后出现一只重型以骸。战斗模拟 B 会在重型以骸被击败后刷新一只。

## 编辑和备份

画板的像素改动和动作记录保存在当前浏览器。换电脑、浏览器或文件地址前，分别从画板「文件」菜单和骨骼动画「动作工程」导出备份。Git 仓库保存游戏的默认素材和动作，个人修改需要另外导入。

在骨骼动画里选好动作、方向和帧，拖动关节或武器控制点，按 Ctrl + Enter 应用到战斗。修改单个朝向前，先选「仅修改当前方向」。

## 目录

| 路径 | 内容 |
| --- | --- |
| [assets](assets/README.md) | 立绘、战斗音效、草地色表及像素美术索引 |
| [work/hd/arena](work/hd/arena) | 页面模板、战斗循环、动态草地、音效和交互 |
| [work/hd/rig.js](work/hd/rig.js) · [kit](work/hd/kit) | 基础骨骼、像素部件和锚点 |
| [billy](work/hd/billy) · [silver](work/hd/silver) · [manato](work/hd/manato) | 比利、安比和狛野真斗的美术、角色动作与装配逻辑 |
| [ether](work/hd/ether) · [burst](work/hd/burst) | 以骸、战斗模拟、受击反馈与闪步 |
| [dance](work/hd/dance) · [tempo](work/hd/tempo) | 近战步法、武器轨迹和连段节奏 |
| [painter](work/hd/painter) · [author](work/hd/author) | 画板、时间轴、关键帧、插值及存档 |
| [tools](tools) | 构建和单页完整性检查 |

`tools/build.cjs` 先加载模板和基础骨骼，再按角色和工具模块装配页面。部分装配步骤按源码片段定位插入位置，修改这些片段时需同步更新对应的安装脚本。仓库通过 `.gitattributes` 固定文本文件的换行格式。

## 验证

- `npm test` 重新构建游戏，检查内嵌资源和存档键，并对比利运行姿势、枪口与碰撞检查。
- `npm run test:browser` 使用本机安装的 Google Chrome，在构建完成后离线检查移动、射击、切换角色、战斗模拟、画板与旧存档兼容性。

## 素材说明

这是非官方游戏原型。角色形象与立绘等第三方素材的权利归各自权利人所有。仓库未为这些素材授予额外许可。构建使用 Three.js 和 esbuild，生成页面保留 Three.js 的许可声明。
