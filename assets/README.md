# 美术和音效

## 可直接替换的素材

| 文件 | 用途 |
| --- | --- |
| [portraits/billy.png](portraits/billy.png) · [portraits/anby.png](portraits/anby.png) · [portraits/manato.png](portraits/manato.png) | 战斗状态栏的角色立绘。裁切参数分别在比利安装脚本、以骸模块的 HUD 和真斗 HUD 中 |
| [audio/foley.mp3](audio/foley.mp3) | 66 段音效，包含独立的武器破风、生物甲壳受击与破裂、格挡、脚步和怪物动作，切片与增益见 [audio.js](../work/hd/arena/audio.js) |
| [audio/combat.mp3](audio/combat.mp3) | 草地风声和虫鸣。两段独立循环在战斗时自动减弱，播放设置见 [audio.js](../work/hd/arena/audio.js) |
| [field/grass.rgb](field/grass.rgb) | 草地明暗色表，宽 105、高 44，按行存放 8 位 RGB 三通道，无文件头。草叶由 [grass.js](../work/hd/arena/grass.js) 绘制 |

## 动作

[motions.json](motions.json) 保存真斗和安比的第 7 版格式动作备份。构建时只嵌入各角色的动作轨道，保留站姿起手、连招起手和各方向的独立修改。

## 像素部件与模型

[pixels.json](pixels.json) 保存比利的三张脸和真斗的五个头部朝向。两人的正脸都带有自定义尺寸和锚点。合并其他备份时按角色和部件（`hero`、`id`）匹配，保留未涉及的部件。

原始数据和绘制逻辑放在对应角色的目录里。编辑默认外观后运行 `npm run build` 预览。

- [基础部件](../work/hd/kit/parts.json) 和 [部件映射](../work/hd/kit/parts-map.json) 保存像素、尺寸和锚点。
- [比利](../work/hd/billy) 的头部在 `art.cjs` 和 `stand-3d/turn-head.cjs` 中。默认的 3D 身体由 `stand-3d/model.mjs` 建模，`project.mjs` 绘制。可选的像素服装在 `limbs.cjs` 中，`cels.mjs` 根据关节投影组合部件。两种外观共用头部修改，`stand-3d/arena.mjs` 计算关节和枪口，`gait.mjs` 和 `scarf-live.mjs` 分别控制步态与围巾。
- [安比](../work/hd/silver) 的头部、上衣、下装和武器分别在 `head.cjs`、`upper.cjs`、`lower.cjs`、`steel.cjs` 中。
- [狛野真斗](../work/hd/manato) 的头部、身体、鞋与披风分别在 `head.cjs`、`parts.cjs`、`boot-parts.cjs`、`cloak.cjs` 中。
- [以骸](../work/hd/ether) 的普通与重型外观见 `crystal.js` 和 `heavy-art.js`。

音效所用的原始片段与生成记录见 [sources.json](audio/sources.json)。其中 `bio_` 音源用厚皮、肌肉冲击、硬角碰撞、干甲片及低吼组成，以骸的普通格挡和霸体不使用金属响声。参考视频、背景音乐和对照帧没有随素材打包。
