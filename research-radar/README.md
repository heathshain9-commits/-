# 研习雷达

国内交互设计、人机交互、用户研究、XR 与 AI 科研实习机会。可按办公方式、城市、学历、方向、状态和截止日期筛选，也可在浏览器内收藏岗位。

[打开网站](https://heathshain9-commits.github.io/-/research-radar/)

## 数据更新

每日任务完成原站核验后，将公开岗位和本轮核验记录同步到 `data/opportunities.json`。网页从 GitHub Pages 自身读取这份数据。岗位的优先级参考艺术与科技本科生的作品和公告要求。

在本目录运行 `node scripts/sync-feed.mjs` 可从原站读取最新公开数据，并检查岗位标识及核验时间。日常更新只需提交这一个数据文件。该脚本使用 Node.js 22 或更高版本。

## 前端构建

在本目录运行 `npm ci` 和 `npm run build` 可重新生成 `assets/radar.js`。界面源文件在 `src/`，样式在 `radar.css`。网页使用相对资源路径，可作为项目子目录部署。
