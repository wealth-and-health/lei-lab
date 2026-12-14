# 雷中方教授实验室网站 · LEI Zhongfang Lab

纯静态网站（HTML/CSS/JS，无需构建），引用数每天自动从 Google Scholar 同步。

## 目录
```
index.html                 页面
css/style.css              样式
js/main.js                 交互：引用计数、图表、科研滚动叙事、论文检索、中英切换
js/lab3d.js                3D 互动实验室（Three.js，程序化建模）
data/scholar.js / .json    Google Scholar 数据（自动生成，勿手改）
scripts/update_scholar.py  抓取脚本（仅用 Python 标准库）
.github/workflows/update-scholar.yml   每天 06:17（日本时间）自动更新
img/lab/                   实验室照片（3D 实验室面板中显示）
scripts/make_qr.py         生成网站二维码
```

## 本地预览
```powershell
python -m http.server 8000
```
浏览器打开 http://localhost:8000

## 上线 + 引用数自动更新（GitHub Pages，免费）
1. 在 GitHub 新建仓库，把整个文件夹推上去。
2. 仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`、目录 `/ (root)`。
3. Settings → Actions → General → Workflow permissions 选 **Read and write**。
4. Actions 页面手动运行一次 “Update Google Scholar data” 测试。之后每天自动跑：抓到新数据就提交，网站随之更新；抓取失败则保留旧数据，网站不会出错。
5. （可选，更稳）Google 有时会拦截 GitHub 服务器的请求。注册 [SerpAPI](https://serpapi.com)（免费额度够每天一次），把 key 存为仓库 Secret `SERPAPI_KEY`，脚本会自动用它兜底。

## 3D 实验室（A104 + A105，按真实照片建模）
- 两间相邻的实验室并排展示；★ 为 A104 的两台**母反应器**（金色光环、颗粒和气泡有动画）。
- 可点击的 9 个设备点：母反应器、柱式反应器实验台、窗边水槽分析台、通风橱与马弗炉、厌氧反应器与离心机、气相色谱、微藻培养与显微观察、LED 植物培养架、学生工位；点击地面可查看房间概览。
- **改文字**：`js/lab3d.js` 顶部的 `ROOMS` / `STATIONS`（中英各一份）。
- **换照片**：直接替换 `img/lab/` 中同名文件（mother、mother2、photobench、sink、hood、anaerobic、farm、gc、algae、desks、a104、a105.jpg）。照片已裁掉能认出人脸的部分。
- 设备位置是根据照片判断的；若与实际有出入（比如两间房左右顺序），改 `lab3d.js` 里对应坐标即可。

## 手机端
主要使用场景是扫码后用手机看：
- 奖章移到标题上方，点一下就会翻面，背面是引用数；数据卡片在手机上改成单列。
- 3D 实验室：左右滑动旋转，上下滑动照常滚动页面；点数字或底部横向滚动的按钮，就会飞到对应设备，介绍从底部弹出。
- 手机上的渲染精度和阴影都调低了，更省电、更流畅。

## 二维码
二维码里只存网址。之后改内容、换照片、引用数自动更新，**二维码都不用重印**，前提是网址不变。
```powershell
python -m pip install segno pillow
python scripts/make_qr.py https://<你的GitHub用户名>.github.io/<仓库名>/
```
生成到 `qr/` 目录：
- `qr-gold.png`：黑金卡片，用于 PPT 或手机展示
- `qr-print.png`：黑白大图，用于打印
- `qr.svg`：矢量图，用于海报

## 之后怎么更新网站
网站放在 GitHub 上：在 GitHub 网页直接编辑文件或上传新照片，提交后 1–2 分钟内生效。引用数由 Actions 每天自动更新。

## 视觉风格（v2：诺贝尔金）
- 黑底 + 金色渐变流光文字，Cormorant Garamond 衬线字体（诺贝尔/学院感），细金线分隔。
- Hero：Three.js 物理材质金质奖章（`js/hero3d.js`），正面是藻菌颗粒浮雕 + 月桂枝，背面是实时引用数；鼠标倾斜、滚动翻面、双击翻面，周围有金色微尘。
- 动效：Lenis 平滑滚动 + GSAP ScrollTrigger（标题遮罩升起、交错入场、时间线进度光、期刊跑马灯随滚速倾斜）、开场金色计数加载、磁吸按钮与金色光标、卡片随鼠标的聚光。

## 设计调研摘要
参考 Awwwards（Bright Biotech、MicrobeXplorer、Centogene 等生物科技站）、Codrops 等距 3D 房间作品集、Impact Media Lab 的学术实验室网站榜单，以及 2026 网页设计趋势文章，采用：
- **动态大字标题**：Hero 区标题逐行升起，只用于标题，正文保持可读。
- **Bento 网格**：每块只讲一个数据，总引用数做最大、最醒目的一块。
- **滚动叙事 + 固定视觉**：颗粒剖面图固定不动，文字滚动时切换高亮层，解释藻菌共生原理；不劫持滚动。
- **等距 3D 剖切视角**：近侧墙体压低，点击房间镜头飞入，同时打开信息面板。
- **有意义的动效**：背景漂浮的是“藻菌颗粒”，反应器里有颗粒翻滚和气泡，培养室灯光呼吸，动效都和研究内容有关。
- **无障碍**：支持 `prefers-reduced-motion`（减少动效）、中英双语切换。

## Granule cross-section images (Codex)
The research story uses 5 generated images in `img/granule/`. The prompts and exact file names are in
`docs/codex-granule-prompts.md`. Until `img/granule/cutaway.png` exists, the page shows the original SVG granule.
To adjust where each scroll step zooms, edit `FOCUS` at the top of `js/granule.js`.

## Portrait (ink & gold leaf)
The portrait is a drawing made with Codex (`img/portrait/nobel-drawn.png`, prompt in `docs/codex-portrait-prompt.md`).
`python scripts/split_portrait_layers.py img/portrait/nobel-drawn.png` makes `nobel.png` (About section) and the two
layers the homepage animates, `nobel-ink.png` and `nobel-gold.png`. To use a new drawing, replace the file and run it again.
(`scripts/make_nobel_portrait.py` is the older automatic version; running it overwrites the three files.)

## Lab equipment list
Edit `INVENTORY` in `js/lab3d.js`. Each row's `id` links it to a numbered station in the 3D model (`STATIONS`).
