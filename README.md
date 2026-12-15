# 晨杯 · 每日饮水

一个可以挂载到 GitHub Pages 的每日饮水提醒与记录页面。纯静态、零依赖、零构建，上传即用。

## 功能

**今日**
- 目标进度环：实时显示已饮净水 / 目标 ml
- 牛奶玻璃杯阵列：按真实倒水顺序逐层灌注，杯内液体颜色对应真实饮品，液面高度按含水量折算
- 四种记录入口：点空杯喝一杯、点快捷卡片、长按杯子换饮品、自定义任意用量
- 今日记录列表，支持删除与撤销
- 达标撒花 + 触感反馈
- 桌面端数字键 1-8 / 0 快速记录

**统计**
- 连续达标天数、日均饮水、达标率三张指标卡
- 每日饮水柱状图，7 天 / 30 天切换，虚线目标线，悬停查看明细
- 饮品构成占比分析
- 5 周饮水热力图（自然周网格，未来日期留空）

**设置**
- 每杯容量（50-1000 ml，步进 10）
- 每日杯数（1-20 杯）
- 饮品库：内置白水、苏打水、黑咖啡、茶、碳酸饮料、果汁、牛奶，可增删改
- 每种饮品单独设定含水量占比与单次默认容量，饮用量自动折算净水
- 饮水提醒：可开关，间隔 30 分 / 1 时 / 1.5 时 / 2 时，提醒时段早 / 全天 / 晚
- 浅色 / 深色 / 跟随系统
- 导出历史记录、清空记录、恢复默认设置

**数据规则**
- 每天凌晨 1:00 自动开启新的一天，记录按自然日归零
- 连续达标天数中「今天」未完成不算断签
- 所有数据保存在浏览器 localStorage，不上传服务器

## 关于提醒

提醒通过浏览器 Notification API 发送系统通知。

- 需要在设置页开启「定时提醒」并授予通知权限
- 若浏览器拒绝通知权限，提醒仍会开启，改为在页面内以横幅提示
- **页面关闭后不再提醒**。GitHub Pages 是纯静态站点，没有后台推送能力；
  如需关页面也能收到提醒，需要额外的 Service Worker + Push 服务
- 目标已达成、处于提醒时段之外、或距上次提醒未到间隔时都不会打扰

## 部署到 GitHub Pages

```bash
# 1. 新建仓库（假设叫 aqua-cup）
git init
git add .
git commit -m "init: 晨杯饮水记录"

# 2. 关联你的 GitHub 仓库并推送
git remote add origin https://github.com/<你的用户名>/aqua-cup.git
git branch -M main
git push -u origin main
```

然后在仓库页面：

1. 进入 **Settings → Pages**
2. Source 选择 **Deploy from a branch**
3. Branch 选择 **main**、目录选择 **/ (root)**
4. 保存，等待一两分钟

访问 `https://<你的用户名>.github.io/aqua-cup/` 即可。

> 如果你的仓库名是 `<你的用户名>.github.io`，站点会挂在根域名 `https://<你的用户名>.github.io/`。

## 文件结构

```
index.html      今日页面
stats.html      统计页面
settings.html   设置页面
styles.css      设计系统与通用样式
extra.css       导航栏与统计图表样式
core.js         数据层：设置、记录、跨日逻辑、统计聚合、通知
app.js          今日页逻辑：玻璃杯渲染、交互、撒花、提醒
stats.js        统计页逻辑
settings.js     设置页逻辑
tabs.js         底部导航
manifest.json   PWA 配置
icon.svg        应用图标
```

## 自定义

- **换配色**：改 `styles.css` 顶部的 `:root` 变量，深色模式在 `html[data-theme="dark"]` 中
- **改内置饮品**：改 `core.js` 里的 `DEFAULT_DRINKS`
- **改玻璃杯形状**：改 `app.js` 里的 `OUTER_PATH` / `INNER_PATH`
- **改提醒默认时段**：改 `core.js` 里 `defaults().reminder`

## 浏览器支持

Chrome / Edge / Safari / Firefox 现代版本。iOS Safari 支持添加到主屏幕获得全屏体验。
