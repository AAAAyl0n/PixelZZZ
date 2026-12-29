# 美术和音效

## 可直接替换的素材

| 文件 | 用途 |
| --- | --- |
| [portraits/billy.png](portraits/billy.png) · [portraits/anby.png](portraits/anby.png) · [portraits/manato.png](portraits/manato.png) | 战斗状态栏的角色立绘。裁切参数分别在比利安装脚本、以骸模块的 HUD 和真斗 HUD 中 |
| [audio/combat.mp3](audio/combat.mp3) | 战斗音效合辑。各段的起点和时长见 [audio.js](../work/hd/arena/audio.js)，枪声处理见 [report.js](../work/hd/billy/report.js) |
| [field/grass.rgb](field/grass.rgb) | 草地明暗色表，宽 105、高 44，按行存放 8 位 RGB 三通道，无文件头。草叶由 [grass.js](../work/hd/arena/grass.js) 绘制 |

## 像素部件与模型

这些数据和绘制逻辑放在对应角色的目录里。编辑默认外观后运行 `npm run build` 预览。

- [基础部件](../work/hd/kit/parts.json) 和 [部件映射](../work/hd/kit/parts-map.json) 保存像素、尺寸和锚点。
- [比利](../work/hd/billy) 的头部在 `art.cjs` 和 `stand-3d/turn-head.cjs` 中。身体由 `stand-3d/model.mjs` 建模，`project.mjs` 负责像素投影，`gait.mjs` 和 `scarf-live.mjs` 分别控制步态与围巾。
- [安比](../work/hd/silver) 的头部、上衣、下装和武器分别在 `head.cjs`、`upper.cjs`、`lower.cjs`、`steel.cjs` 中。
- [狛野真斗](../work/hd/manato) 的头部、身体、鞋与披风分别在 `head.cjs`、`parts.cjs`、`boot-parts.cjs`、`cloak.cjs` 中。
- [以骸](../work/hd/ether) 的普通与重型外观见 `crystal.js` 和 `heavy-art.js`。

当前试玩版只使用战斗音效。参考视频、背景音乐、对照帧与个人编辑记录没有随素材打包。
