/* Interactive 3D model of the LEI Lab — rooms A104 & A105 (side by side), built procedurally from photos.
 *
 * ✎ To edit the texts: change ROOMS / STATIONS below (en + zh).
 * ✎ To change a photo: replace img/lab/<name>.jpg (names are listed in each item's `photos`).
 * Units ≈ metres. North (−z) = window wall, south (+z) = corridor & doors.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const ROOMS = {
  A104: {
    rect: [-8, -5.5, 8, 11], photos: ['a104'],
    en: { tag: 'ROOM A104', t: 'A104 · Reactor & Process Lab', d: 'Where the granules live. The two mother reactors and a long bench of column photobioreactors run continuously here, alongside the wet-lab sinks, a fume hood with muffle furnace, a centrifuge and the hydrothermal reactor used to make hydrochar.', l: ['Mother reactors (seed granules)', 'Column photobioreactor bench', 'Fume hood & muffle furnace', 'Hydrothermal reactor (hydrochar)', 'Centrifuge · chemical cabinets · sinks'] },
    zh: { tag: 'A104 房间', t: 'A104 · 反应器与工艺实验室', d: '颗粒污泥的“家”。两台母反应器和一整排柱式光生物反应器在这里长期运行；另有水槽分析台、通风橱与马弗炉、离心机，以及用来制备水热炭的水热反应仪。', l: ['母反应器（种泥来源）', '柱式光生物反应器实验台', '通风橱与马弗炉', '水热反应仪（水热炭）', '离心机 · 药品柜 · 水槽'] },
  },
  A105: {
    rect: [0, -5.5, 8, 11], photos: ['a105'],
    en: { tag: 'ROOM A105', t: 'A105 · Analytical & Culture Lab', d: 'The analytical heart of the group: two GC-MS systems, a Shimadzu HPLC, a Shimadzu ion chromatograph and a gas chromatograph, plus a UV-Vis spectrophotometer, microscopy, microalgae culture and an LED plant-growth rack.', l: ['GC-MS ×2 · HPLC · IC · GC', 'UV-Vis spectrophotometer', 'Microalgae culture & microscopy', 'LED plant-growth rack', 'Consumables storage & student desks'] },
    zh: { tag: 'A105 房间', t: 'A105 · 分析与培养实验室', d: '课题组的分析核心：两台 GC-MS、岛津 HPLC、岛津离子色谱和气相色谱，另有紫外-可见分光光度计、显微观察、微藻培养和 LED 植物培养架。', l: ['GC-MS ×2 · HPLC · IC · GC', '紫外-可见分光光度计', '微藻培养与显微观察', 'LED 植物培养架', '耗材橱柜与学生工位'] },
  },
};

const STATIONS = {
  mother: {
    room: 'A104', star: true, at: [-7.55, 2.55, -4.65], photos: ['mother-3d.webp'],
    en: { tag: 'A104 · ★ CORE', t: 'The Mother Reactors', d: 'Two large column reactors that keep the lab’s algal-bacterial granular sludge running long-term. Granules grown here seed the smaller experimental reactors across the lab.', l: ['Long-term cultivation of algal-bacterial granular sludge', 'Seed granules for downstream experiments', 'Air pumps, peristaltic pumps and timers drive the cycle', 'Light-shield covers control illumination'] },
    zh: { tag: 'A104 · ★ 核心', t: '母反应器', d: '两台大型柱式反应器，长期稳定运行着实验室的藻菌共生颗粒污泥。这里培养出的颗粒，是实验室各个小型实验反应器的种泥来源。', l: ['藻菌共生颗粒污泥长期培养', '为后续实验提供种泥', '气泵、蠕动泵与定时器驱动运行周期', '遮光罩控制光照条件'] },
  },
  photobench: {
    view: [-12, 20, 30], room: 'A104', at: [-5.1, 2.35, -1.2], photos: ['photobench-3d.webp?v=2'],
    en: { tag: 'A104 · BIOREACTORS', t: 'Column Photobioreactor Bench', d: 'A long island bench of glass column reactors under LED lighting. AGS and ABGS are run in parallel here to compare light, loading and operating strategies.', l: ['Parallel glass column SBRs', 'LED illumination for algal growth', 'Peristaltic pumps & aeration', 'Reagent shelving overhead'] },
    zh: { tag: 'A104 · 反应器', t: '柱式光生物反应器实验台', d: '一条长岛台，排列着带 LED 光源的玻璃柱式反应器。AGS 与 ABGS 在这里平行运行，比较光照、负荷与运行策略。', l: ['多组平行玻璃柱式 SBR', 'LED 光照促进藻类生长', '蠕动泵与曝气系统', '上方试剂架'] },
  },
  sink: {
    room: 'A104', at: [-3.6, 1.75, -5.05], photos: ['sink'],
    en: { tag: 'A104 · WET LAB', t: 'Window Sink & Analysis Bench', d: 'Stainless sinks for sampling and washing, with water baths, stirrers and portable meters for routine water-quality measurements.', l: ['Sampling & glassware washing', 'Water bath and magnetic stirrers', 'pH / DO / conductivity meters'] },
    zh: { tag: 'A104 · 湿化学', t: '窗边水槽与分析台', d: '不锈钢水槽用于取样和清洗，另有水浴锅、磁力搅拌器和便携式仪表，做日常水质测定。', l: ['取样与玻璃器皿清洗', '水浴锅与磁力搅拌器', 'pH / DO / 电导率测定仪'] },
  },
  hood: {
    view: [-26, 25, 12], room: 'A104', at: [-0.5, 2.75, -3.05], photos: ['hood'],
    en: { tag: 'A104 · SAMPLE PREP', t: 'Fume Hood & Muffle Furnace', d: 'A muffle furnace inside the fume hood is used for ash and volatile-solids analysis of sludge and hydrochar, next to a desiccator and a labelled glassware cabinet.', l: ['Muffle furnace (TSS / VSS, ash)', 'Desiccator & drying', 'Ventilated wet chemistry'] },
    zh: { tag: 'A104 · 样品前处理', t: '通风橱与马弗炉', d: '通风橱内的马弗炉用于污泥和水热炭的灰分 / 挥发性固体测定，旁边是干燥器和分类玻璃器皿柜。', l: ['马弗炉（TSS / VSS、灰分）', '干燥器与烘干', '通风条件下的湿化学操作'] },
  },
  centrifuge: {
    view: [-26, 25, 12], room: 'A104', at: [-0.45, 1.5, 0.3], photos: [],
    en: { tag: 'A104 · SAMPLE PREP', t: 'Centrifuge', d: 'Floor-standing centrifuge for separating sludge, granules and liquids, and for extracellular polymeric substance (EPS) extraction.', l: ['Solid–liquid separation', 'EPS extraction', 'Sample pre-treatment'] },
    zh: { tag: 'A104 · 样品前处理', t: '离心机', d: '落地式离心机，用于污泥、颗粒与液体的分离，以及胞外聚合物（EPS）提取。', l: ['固液分离', 'EPS 提取', '样品前处理'] },
  },
  hydro: {
    view: [-26, 25, 12], room: 'A104', at: [-0.6, 1.7, 3.6], photos: [],
    en: { tag: 'A104 · HYDROTHERMAL', t: 'Hydrothermal Reactor', d: 'A high-pressure hydrothermal reactor that converts sewage sludge and biomass in hot, pressurised (subcritical) water into hydrochar and a nutrient-rich liquor — the lab’s route from waste sludge to carbon materials.', l: ['Hydrothermal carbonisation → hydrochar', 'Subcritical-water sludge treatment', 'Heavy-metal immobilisation & nutrient release', 'Coupling with anaerobic digestion'] },
    zh: { tag: 'A104 · 水热', t: '水热反应仪', d: '高压水热反应仪：在高温高压（亚临界）水中，把污泥和生物质转化为水热炭和富含营养的液相——这是课题组把剩余污泥变成碳材料的路线。', l: ['水热碳化 → 水热炭', '亚临界水处理污泥', '重金属固定与营养物释放', '与厌氧消化耦合'] },
  },
  chem: {
    room: 'A104', at: [-7.6, 2.4, 1.0], photos: [],
    en: { tag: 'A104 · STORAGE', t: 'Chemical Cabinets', d: 'Glass-fronted cabinets along the west wall holding the reagents used for nutrient, COD and EPS analyses.', l: ['Analytical reagents', 'Standards & buffers', 'Organised by hazard class'] },
    zh: { tag: 'A104 · 储存', t: '药品柜', d: '西墙一排玻璃门药品柜，存放氮磷、COD、EPS 等分析所用的试剂。', l: ['分析试剂', '标准品与缓冲液', '按危险类别分类存放'] },
  },
  gcms: {
    room: 'A105', at: [2.4, 2.1, -2.6], photos: [],
    en: { tag: 'A105 · CHROMATOGRAPHY', t: 'GC-MS ×2', d: 'Two gas chromatograph–mass spectrometers back-to-back at the north end of island 1, by the red gas cylinder, for identifying and quantifying organic compounds such as volatile fatty acids, micropollutants and hydrothermal liquid products.', l: ['Two GC-MS systems', 'Organic compound identification', 'VFAs, micropollutants, HTT products'] },
    zh: { tag: 'A105 · 色谱', t: 'GC-MS ×2', d: '两台气相色谱-质谱联用仪，背靠背放在 1 号岛台北端、红色气瓶旁，用于鉴定和定量有机物，例如挥发性脂肪酸、微污染物和水热液相产物。', l: ['两台 GC-MS', '有机物定性定量', 'VFA、微污染物、水热产物'] },
  },
  hplc: {
    view: [-26, 25, 12], room: 'A105', at: [1.9, 2.0, 1.25], photos: [],
    en: { tag: 'A105 · CHROMATOGRAPHY', t: 'HPLC (Shimadzu)', d: 'Shimadzu high-performance liquid chromatograph, back-to-back with the ion chromatograph on the same island, for organic acids, sugars and antibiotics in water and sludge samples.', l: ['Organic acids & sugars', 'Antibiotics & micropollutants', 'Shimadzu'] },
    zh: { tag: 'A105 · 色谱', t: 'HPLC（岛津）', d: '岛津高效液相色谱，与离子色谱背靠背放在同一张岛台上，用于测定水样和污泥中的有机酸、糖类和抗生素。', l: ['有机酸与糖类', '抗生素与微污染物', '岛津'] },
  },
  ic: {
    room: 'A105', at: [2.9, 1.75, 1.95], photos: [],
    en: { tag: 'A105 · CHROMATOGRAPHY', t: 'Ion Chromatograph (Shimadzu)', d: 'Shimadzu ion chromatograph for the anions and cations that track nitrogen and phosphorus removal: NO₃⁻, NO₂⁻, PO₄³⁻, SO₄²⁻, NH₄⁺ and more.', l: ['NO₃⁻ / NO₂⁻ / PO₄³⁻ / SO₄²⁻', 'NH₄⁺ and other cations', 'Shimadzu'] },
    zh: { tag: 'A105 · 色谱', t: '离子色谱仪（岛津）', d: '岛津离子色谱，测定反映脱氮除磷效果的阴阳离子：NO₃⁻、NO₂⁻、PO₄³⁻、SO₄²⁻、NH₄⁺ 等。', l: ['NO₃⁻ / NO₂⁻ / PO₄³⁻ / SO₄²⁻', 'NH₄⁺ 等阳离子', '岛津'] },
  },
  gc: {
    view: [-26, 25, 12], room: 'A105', at: [4.6, 2.0, 2.3], photos: ['gc'],
    en: { tag: 'A105 · CHROMATOGRAPHY', t: 'Gas Chromatograph (Shimadzu)', d: 'Shimadzu gas chromatograph for gas composition from reactors and digesters, such as CH₄, CO₂, H₂ and N₂O.', l: ['Biogas & greenhouse-gas analysis', 'CH₄ / CO₂ / H₂ / N₂O', 'Shimadzu GC-8A'] },
    zh: { tag: 'A105 · 色谱', t: '气相色谱仪（岛津）', d: '岛津气相色谱仪，用于分析反应器和消化罐的气体组分，例如 CH₄、CO₂、H₂ 和 N₂O。', l: ['沼气与温室气体分析', 'CH₄ / CO₂ / H₂ / N₂O', '岛津 GC-8A'] },
  },
  spectro: {
    room: 'A105', at: [5.35, 1.5, -5.05], photos: [],
    en: { tag: 'A105 · SPECTROSCOPY', t: 'UV-Vis Spectrophotometer', d: 'Next to the black sample fridge on the window bench: the workhorse for COD, nutrient, chlorophyll and EPS colorimetric assays.', l: ['COD · N · P assays', 'Chlorophyll & pigments', 'EPS (protein / polysaccharide)'] },
    zh: { tag: 'A105 · 光谱', t: '紫外-可见分光光度计', d: '位于窗边台、黑色样品冰箱旁边，是 COD、氮磷、叶绿素和 EPS 比色测定的主力仪器。', l: ['COD · 氮 · 磷测定', '叶绿素与色素', 'EPS（蛋白 / 多糖）'] },
  },
  algae: {
    room: 'A105', at: [4.6, 1.75, -0.6], photos: ['algae'],
    en: { tag: 'A105 · CULTURE', t: 'Microalgae Culture & Microscopy', d: 'Flasks of microalgae on the island bench and a stereo microscope connected to a PC for observing granule morphology.', l: ['Microalgae flask cultures', 'Stereo microscope + imaging PC', 'Sample fridge & ice maker'] },
    zh: { tag: 'A105 · 培养', t: '微藻培养与显微观察', d: '岛台上的微藻培养瓶，以及连着电脑的体视显微镜，用来观察颗粒形态。', l: ['微藻锥形瓶培养', '体视显微镜 + 成像电脑', '样品冰箱与制冰机'] },
  },
  farm: {
    room: 'A105', at: [7.45, 2.55, -0.6], photos: ['farm'],
    en: { tag: 'A105 · CULTURE', t: 'LED Plant-Growth Rack', d: 'A steel shelving unit under full-spectrum pink LEDs, wrapped in a clear curtain, with rows of soil columns and seedling trays for testing nutrients recovered from wastewater and sludge.', l: ['Full-spectrum LED lighting', 'Soil-column & seedling-tray experiments', 'Recovered nutrients / hydrochar as fertiliser'] },
    zh: { tag: 'A105 · 培养', t: 'LED 植物培养架', d: '全光谱粉色 LED 照明的钢制培养架，外罩透明帘子，里面是一排排土柱和育苗盘，用来测试从污水和污泥中回收的营养物质。', l: ['全光谱 LED 光照', '土柱与育苗盘实验', '回收营养物 / 水热炭作肥料'] },
  },
  store: {
    room: 'A105', at: [0.4, 2.3, 0.2], photos: [],
    en: { tag: 'A105 · STORAGE', t: 'Consumables Cabinets', d: 'A run of cabinets along the wall, from the door to the red gas cylinder, holding the lab’s consumables: tubes, filters, glassware, tips and columns.', l: ['Tubes, tips & filters', 'Glassware & columns', 'Spare reactor parts'] },
    zh: { tag: 'A105 · 储存', t: '耗材橱柜', d: '从门口一直到红色气瓶的一排橱柜，存放实验耗材：离心管、枪头、滤膜、玻璃器皿和色谱柱等。', l: ['离心管、枪头与滤膜', '玻璃器皿与色谱柱', '反应器备件'] },
  },
  desks: {
    room: 'A105', at: [2.0, 1.7, 4.95], photos: ['desks'],
    en: { tag: 'A105', t: 'Student Workstations', d: 'Computer desks where students process data, write papers and prepare presentations.', l: ['Data analysis', 'Paper writing', 'Seminar preparation'] },
    zh: { tag: 'A105', t: '学生工位', d: '学生们在这里处理数据、撰写论文、准备组会报告。', l: ['数据分析', '论文写作', '组会准备'] },
  },
};
const ORDER = ['mother', 'photobench', 'sink', 'hood', 'centrifuge', 'hydro', 'chem', 'gcms', 'hplc', 'ic', 'gc', 'spectro', 'algae', 'farm', 'store', 'desks'];
const ITEMS = { ...ROOMS, ...STATIONS };

// Equipment inventory shown beside the model (✎ edit freely; `id` links a row to a station in the 3D model)
const INVENTORY = [
  { en: 'Bioreactors', zh: '反应器', items: [
    { id: 'mother', en: 'Mother reactors · ABGS', zh: '母反应器 · ABGS', n: '×2' },
    { id: 'photobench', en: 'Column photobioreactors · AGS / ABGS', zh: '柱式光生物反应器 · AGS / ABGS' },
  ] },
  { en: 'Chromatography & mass spectrometry', zh: '色谱与质谱', items: [
    { id: 'gcms', en: 'GC-MS', zh: '气相色谱-质谱联用仪', n: '×2' },
    { id: 'hplc', en: 'HPLC · Shimadzu', zh: '高效液相色谱 · 岛津' },
    { id: 'ic', en: 'Ion chromatograph · Shimadzu', zh: '离子色谱 · 岛津' },
    { id: 'gc', en: 'Gas chromatograph · Shimadzu', zh: '气相色谱 · 岛津' },
  ] },
  { en: 'Spectroscopy & imaging', zh: '光谱与成像', items: [
    { id: 'spectro', en: 'UV-Vis spectrophotometer', zh: '紫外-可见分光光度计' },
    { id: 'algae', en: 'Stereo microscope + imaging', zh: '体视显微镜 + 成像' },
  ] },
  { en: 'Thermal conversion & sample prep', zh: '热转化与样品前处理', items: [
    { id: 'hydro', en: 'Hydrothermal reactor (hydrochar)', zh: '水热反应仪（水热炭）' },
    { id: 'hood', en: 'Muffle furnace & fume hood', zh: '马弗炉与通风橱' },
    { id: 'centrifuge', en: 'Centrifuge', zh: '离心机' },
    { id: 'farm', en: 'Autoclave', zh: '高压灭菌锅' },
  ] },
  { en: 'Cultivation', zh: '培养', items: [
    { id: 'algae', en: 'Microalgae culture', zh: '微藻培养' },
    { id: 'farm', en: 'LED plant-growth rack', zh: 'LED 植物培养架' },
  ] },
  { en: 'Wet lab & storage', zh: '湿化学与储存', items: [
    { id: 'sink', en: 'Sinks · pH / DO meters · water bath', zh: '水槽 · pH / DO 仪 · 水浴锅' },
    { id: 'chem', en: 'Chemical cabinets', zh: '药品柜' },
    { id: 'store', en: 'Consumables cabinets', zh: '耗材橱柜' },
  ] },
];

const host = document.getElementById('lab3d');
const stage = document.getElementById('labStage');
const TOUCH = matchMedia('(hover:none)').matches;
const LITE = TOUCH || matchMedia('(max-width:860px)').matches;   // phones & small tablets: lighter rendering
let started = false;
// the page's own scrolling: the lab pauses drawing (and postpones heavy setup work) while the visitor scrolls
let lastScroll = 0;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
const scrollIdle = () => new Promise(res => {
  (function check() {
    if (performance.now() - lastScroll < 220) return setTimeout(check, 120);
    (window.requestIdleCallback || (f => setTimeout(f, 1)))(() => res(), { timeout: 400 });
  })();
});
new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !started) { started = true; o.disconnect(); init(); } }, { rootMargin: '400px' }).observe(stage);

async function init() {
  const lang = () => (window.LAB_LANG ? window.LAB_LANG() : 'en');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio));   // fill-rate bound: higher ratios cost a lot of smoothness
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // cheaper than PCFSoft per pixel; edges softened with shadow.radius
  renderer.shadowMap.autoUpdate = false;   // the room is static: shadows are re-rendered only when something changes
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .88;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = .75;
  let paintBg = () => {};
  // backdrop: deep black with a warm golden glow behind the model (matches the page)
  (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
    paintBg = mint => {
      const gr = g.createRadialGradient(256, 230, 10, 256, 256, 360);
      if (mint) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#e6f4eb'); gr.addColorStop(1, '#f5faf6'); }
      else { gr.addColorStop(0, '#2a2114'); gr.addColorStop(.45, '#14110c'); gr.addColorStop(1, '#08080a'); }
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512); t.needsUpdate = true;
    };
  })();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const HOME = { pos: new THREE.Vector3(24, 26, 26), target: new THREE.Vector3(-.4, 0, -1.9), zoom: 1 };
  cam.position.copy(HOME.pos);

  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.enablePan = false;
  controls.minPolarAngle = .4; controls.maxPolarAngle = 1.2;
  controls.minZoom = .7; controls.maxZoom = 5;
  controls.target.copy(HOME.target);
  // phones: vertical swipe scrolls the page, horizontal swipe rotates the model
  renderer.domElement.style.touchAction = 'pan-y';

  scene.add(new THREE.HemisphereLight(0xe3eeff, 0xd49a62, 1.0));
  const sun = new THREE.DirectionalLight(0xffdcab, 3.3);
  sun.position.set(-15, 22, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(TOUCH ? 2048 : 4096, TOUCH ? 2048 : 4096); sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .6); fill.position.set(14, 10, -10); scene.add(fill);   // cool daylight from the windows

  /* ---------- helpers ---------- */
  const matCache = {};
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o })); };
  const mat = c => (typeof c === 'object' ? c : M(c));
  // rounded boxes everywhere: soft bevels catch the light and read as real, manufactured objects
  const geoCache = {};
  function boxGeo(w, h, d) {
    const k = w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
    if (geoCache[k]) return geoCache[k];
    const m = Math.min(w, h, d);
    return geoCache[k] = m < .03 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.05, m * .3));
  }
  function box(w, h, d, c, x, y, z, p) { const m = new THREE.Mesh(boxGeo(w, h, d), mat(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  function cyl(rt, rb, h, c, x, y, z, p, seg = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
  const glow = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
  // flexible tubing along a curve
  function tube(p, pts, c = '#f1efe6', r = .008, opacity = 1) {
    const curve = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 10), r, 6), opacity < 1 ? new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity, roughness: .25 }) : mat(c));
    m.castShadow = true; p.add(m); return m;
  }

  const STEEL = M('#c3c7cc', { metalness: .9, roughness: .32 });
  const CHROME = M('#e2e5e9', { metalness: 1, roughness: .16 });
  const BLACKTOP = new THREE.MeshPhysicalMaterial({ color: 0x18191b, roughness: .42, clearcoat: .6, clearcoatRoughness: .25 });
  const CAB = M('#f6eddb', { roughness: .5 }), CAB2 = M('#efe0c2', { roughness: .5 });
  const GLASS = new THREE.MeshPhysicalMaterial({ color: 0xeefbff, transparent: true, opacity: .2, roughness: .03, metalness: 0, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false });
  const WINDOW = new THREE.MeshStandardMaterial({ color: 0xbcd4dc, emissive: 0xd8eef5, emissiveIntensity: .75, roughness: .08, metalness: .1 });
  const GOLD = new THREE.MeshStandardMaterial({ color: 0xe0b84a, metalness: 1, roughness: .25, emissive: 0x6b4c10, emissiveIntensity: .35 });
  GOLD.userData.skinGold = true;
  const BLUE = M('#2c64b8', { roughness: .45 }), WHITE = M('#f3f3f0', { roughness: .5 });
  const HANDLE = M('#b9bec4', { metalness: .9, roughness: .25 });

  function tileTex(base, grout, n = 4, speck = .07) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) { g.globalAlpha = speck * Math.random(); g.fillStyle = Math.random() > .5 ? '#000' : '#fff'; const s = 1 + Math.random() * 2; g.fillRect(Math.random() * 256, Math.random() * 256, s, s); }
    const s = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.globalAlpha = .035; g.fillStyle = (i + j) % 2 ? '#fff' : '#000'; g.fillRect(i * s, j * s, s, s); }
    g.globalAlpha = .7; g.fillStyle = grout;
    for (let i = 0; i <= n; i++) { g.fillRect(i * s - .75, 0, 1.5, 256); g.fillRect(0, i * s - .75, 256, 1.5); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  const world = new THREE.Group(); scene.add(world);
  const pickables = [], floors = {}, groups = {}, fadeSets = [], anim = [];
  const TRIM = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: .3 });
  function group(id) { const g = new THREE.Group(); g.userData.item = id; world.add(g); groups[id] = g; pickables.push(g); return g; }

  /* ---------- the lab model: models/lab.glb (built by Codex from the photos), procedural model as fallback ----------
     ✎ To update the model: export a new .glb with the same node names and compress it with
       npx @gltf-transform/cli meshopt <input>.glb models/lab.glb
     Node names → the station they belong to (clicking a node opens that station): */
  const MODEL_URL = 'models/lab.glb?v=1';
  const NODE_STATION = {
    mother: ['A104_MotherRack', 'A104_Mother_Lit', 'A104_Mother_Shielded', 'A104_SmallRack', 'A104_Drum'],
    photobench: ['A104_Photobioreactors', 'A104_Wash'],
    sink: ['WindowBench_-4.6', 'WindowBench_-1.75'],
    chem: ['A104_Reagents0', 'A104_Reagents1', 'A104_Reagents2', 'A104_PeriodicTable'],
    hood: ['A104_FumeHood', 'A104_Glassware'],
    centrifuge: ['A104_Centrifuge'],
    hydro: ['A104_Hydrothermal', 'A104_SouthCabinet', 'A104_Coats'],
    gcms: ['A105_GCMS_West', 'A105_GCMS_East'],
    hplc: ['A105_HPLC'],
    ic: ['A105_IC'],
    gc: ['A105_GC8A'],
    spectro: ['A105_UV1900'],
    algae: ['WindowBench_2.2', 'WindowBench_4.6', 'A105_Fridge', 'A105_Stock', 'A105_Chromatography', 'A105_Microscopy', 'A105_Culture', 'A105_StereoMicroscope', 'A105_AnalysisStation'],
    farm: ['A105_GrowRack', 'A105_Autoclave', 'A105_Incubator'],
    store: ['A105_Consumables_1', 'A105_Consumables_2', 'A105_Consumables_3', 'A105_Consumables_4', 'A105_Consumables_5', 'A105_Consumables_6'],
    desks: ['A105_Desk_1.425', 'A105_Desk_2.575'],
  };
  function buildFromGLB(root) {
    const byName = {}; root.children.slice().forEach(o => byName[o.name] = o);
    const used = new Set();
    Object.entries(NODE_STATION).forEach(([id, names]) => {
      const g = group(id);
      names.forEach(n => { if (byName[n]) { g.add(byName[n]); used.add(n); } });
    });
    // split the architecture into: west wall, north wall (+ windows), everything else — so the two tall walls can fade
    const arch = byName.Architecture; used.add('Architecture');
    const west = [], north = [];
    if (arch) {
      arch.updateMatrixWorld(true);
      const parts = arch.isMesh ? [arch] : arch.children.filter(c => c.isMesh);
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      parts.forEach(m => {
        const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
        const P = src.attributes.position, N = src.attributes.normal;
        const bins = { w: [[], []], n: [[], []], r: [[], []] };
        for (let t = 0; t < P.count; t += 3) {
          for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, t + k).applyMatrix4(m.matrixWorld);
          const cx = (v[0].x + v[1].x + v[2].x) / 3, cy = (v[0].y + v[1].y + v[2].y) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3;
          const bin = cy > .03 && cz < -5.08 ? 'n' : cy > .03 && cx < -7.8 ? 'w' : 'r';
          for (let k = 0; k < 3; k++) {
            bins[bin][0].push(v[k].x, v[k].y, v[k].z);
            if (N) { const nn = new THREE.Vector3().fromBufferAttribute(N, t + k).transformDirection(m.matrixWorld); bins[bin][1].push(nn.x, nn.y, nn.z); }
          }
        }
        Object.entries(bins).forEach(([b, [pos, nor]]) => {
          if (!pos.length) return;
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          if (nor.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
          const mesh = new THREE.Mesh(g, b === 'r' ? m.material : m.material.clone());
          world.add(mesh);
          if (b === 'w') west.push(mesh); else if (b === 'n') north.push(mesh);
        });
      });
    }
    fadeSets.push({ n: new THREE.Vector3(-1, 0, 0), meshes: west, k: 1 }, { n: new THREE.Vector3(0, 0, -1), meshes: north, k: 1 });
    fadeSets.forEach(f => f.meshes.forEach(m => { m.material.transparent = true; m.userData.op0 = m.material.opacity; }));
    // everything else (stools, buckets, clocks, plants, gas cylinders...) is scenery
    Object.keys(byName).forEach(n => { if (!used.has(n)) world.add(byName[n]); });
    // materials: shadows, glass, skin-aware gold trim, gentle pulses on heaters and grow lights
    const pulse = {};
    world.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      o.castShadow = o.receiveShadow = !m.transparent;
      if (m.transparent) m.depthWrite = false;
      if (m.name === 'd4af37') m.userData.skinGold = true;
      if (m.name === 'ff7824' || m.name === 'ff5fd8') { pulse[m.name] = m; m.userData.e0 = m.emissiveIntensity; }
    });
    anim.push(t => {
      if (pulse.ff7824) pulse.ff7824.emissiveIntensity = pulse.ff7824.userData.e0 * (.8 + Math.sin(t * .0018) * .25);
      if (pulse.ff5fd8) pulse.ff5fd8.emissiveIntensity = pulse.ff5fd8.userData.e0 * (1 + Math.sin(t * .0016) * .15);
    });
    // the star: a soft green glow and a breathing gold ring around the mother reactors
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.07, 64), new THREE.MeshBasicMaterial({ color: 0xf6e3a1, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(-7.4, .02, -4.62); groups.mother.add(ring);
    const lamp = new THREE.PointLight(0x9be36b, 3, 3.2, 1.6); lamp.position.set(-7.0, 1.0, -4.6); groups.mother.add(lamp);
    anim.push(t => { const s = 1 + Math.sin(t * .003) * .06; ring.scale.set(s, s, s); ring.material.opacity = .55 + Math.sin(t * .003) * .35; lamp.intensity = 2.4 + Math.sin(t * .002) * .8; });
  }

  let glb = null;
  try { glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL); }
  catch (e) { console.warn('Lab model could not be loaded; using the built-in model.', e); }
  if (glb) { await scrollIdle(); buildFromGLB(glb.scene); }
  else {
  box(16.7, .62, 11.7, M('#7b5536', { roughness: .75 }), 0, -.74, 0, world);          // slab
  box(16.62, .16, 11.62, M('#e0d3b6', { roughness: .8 }), 0, -.16, 0, world);           // floor build-up, visible on the edge
  box(16.9, .06, 11.9, TRIM, 0, -.8, 0, world);

  function floor(rect, base, grout, id, rough = .55) {
    const [x, z, w, d] = rect;
    const tex = tileTex(base, grout); tex.repeat.set(w / 1.8, d / 1.8);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), new THREE.MeshStandardMaterial({ map: tex, roughness: rough, envMapIntensity: .6, emissive: 0xd4af37, emissiveIntensity: 0 }));
    m.position.set(x + w / 2, -.05, z + d / 2); m.receiveShadow = true; world.add(m);
    if (id) { m.userData.item = id; pickables.push(m); floors[id] = m; }
    return m;
  }
  // grey-beige vinyl tiles (as in the photos)
  floor(ROOMS.A104.rect, '#d9c39c', '#bfa57c', 'A104');
  floor(ROOMS.A105.rect, '#d6c19b', '#bca37b', 'A105');

  const WALL = M('#f3e6cf', { roughness: .8 });
  const WT = .26;
  function wall(x1, z1, x2, z2, h, gaps = []) {
    const len = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / len, dz = (z2 - z1) / len;
    const segs = []; let s = 0;
    gaps.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a > s) segs.push([s, a]); s = b; });
    if (s < len) segs.push([s, len]);
    segs.forEach(([a, b]) => {
      const l = b - a, cx = x1 + dx * (a + l / 2), cz = z1 + dz * (a + l / 2);
      const W = Math.abs(dx) > .5 ? l + WT : WT, D = Math.abs(dz) > .5 ? l + WT : WT;
      box(W, h, D, WALL, cx, 0, cz, world);
      box(W + .01, .1, D + .01, M('#5b4a3c', { roughness: .6 }), cx, 0, cz, world);     // skirting
      const t = box(W + .02, .05, D + .02, GOLD, cx, h, cz, world); t.castShadow = false;
    });
  }
  const H = 2.55;
  const mark = () => world.children.length;
  let i0 = mark(); wall(-8, -5.5, 8, -5.5, H);              // north (windows)
  const northA = [i0, mark()];
  i0 = mark(); wall(-8, -5.5, -8, 5.5, H);                  // west
  fadeSets.push({ n: new THREE.Vector3(-1, 0, 0), range: [i0, mark()] });
  wall(0, -5.5, 0, 5.5, 1.05);             // shared wall A104 | A105 (kept low to see inside)
  wall(8, -5.5, 8, 5.5, .35);              // east — cut for dollhouse view
  wall(-8, 5.5, 8, 5.5, .35, [[3.4, 4.6], [11.4, 12.6]]); // south / corridor side, a door in the middle of each room
  // windows on the north wall: bright daylight glass, aluminium frames, vertical blinds, maroon sill
  const slatGeo = new THREE.BoxGeometry(.085, 1.18, .008), slatMat = M('#f2f1ec', { roughness: .8 });
  [[-7.6, -.4], [.4, 7.6]].forEach(([a, b]) => {
    const w = b - a, cx = (a + b) / 2;
    const pane = box(w, 1.25, .04, WINDOW, cx, 1.0, -5.42, world); pane.castShadow = false;
    for (let x = a; x <= b + .01; x += w / 6) box(.05, 1.3, .07, '#c9ccd0', x, .98, -5.38, world);
    box(w, .05, .08, '#c9ccd0', cx, 1.0, -5.38, world); box(w, .05, .08, '#c9ccd0', cx, 2.25, -5.38, world);
    box(w, .07, .32, '#5a2a22', cx, .92, -5.27, world);           // window sill (maroon, as in the photos)
    const n = Math.floor(w / .1), slats = new THREE.InstancedMesh(slatGeo, slatMat, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { o.position.set(a + .05 + i * .1, 1.62, -5.33); o.rotation.y = .9; o.scale.y = (i % 18 < 11) ? 1 : .35; o.position.y = 2.22 - 1.18 * o.scale.y / 2; o.updateMatrix(); slats.setMatrixAt(i, o.matrix); }
    slats.castShadow = true; world.add(slats);
  });
  fadeSets.push({ n: new THREE.Vector3(0, 0, -1), range: northA, extra: [fadeSets[0].range[1], mark()] });
  // door leaves (open)
  [[-4, 'A104'], [4, 'A105']].forEach(([x]) => {
    const d = box(.05, 2.0, 1.0, '#d9c7a6', x - .5, 0, 5.05, world); d.rotation.y = -.7;
  });

  // walls between the camera and the room fade out, so instruments facing them can be seen
  fadeSets.forEach(f => {
    f.meshes = [];
    [f.range, f.extra].filter(Boolean).forEach(([a, b]) => { for (let i = a; i < b; i++) f.meshes.push(world.children[i]); });
    f.meshes.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; m.userData.op0 = m.material.opacity; });
    f.k = 1;
  });

  /* ---------- reusable furniture ---------- */
  function bench(p, x, z, w, d, top = BLACKTOP, rot = 0) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rot; p.add(b);
    box(w - .06, .1, d - .12, '#3a3632', 0, 0, 0, b);                     // recessed toe kick
    box(w, .72, d, CAB, 0, .1, 0, b);
    // door / drawer fronts with chrome bar handles on both long sides
    [-1, 1].forEach(sd => {
      const n = Math.max(1, Math.round(w / .6)), dw = w / n;
      for (let i = 0; i < n; i++) {
        const cx = -w / 2 + dw * (i + .5);
        box(dw - .03, .66, .012, CAB2, cx, .13, sd * (d / 2 + .004), b);
        box(.14, .015, .02, HANDLE, cx, .7, sd * (d / 2 + .016), b);
      }
    });
    box(w + .04, .05, d + .04, top, 0, .82, 0, b);
    return b;
  }
  function reagentShelf(p, x, z, len, rot = 0) {
    // central reagent shelf on an island bench: white steel uprights, glass shelves, mixed bottles, LED strip
    const s = new THREE.Group(); s.position.set(x, .87, z); s.rotation.y = rot; p.add(s);
    for (let a = -len / 2; a <= len / 2 + .01; a += len / 4) box(.04, 1.3, .32, M('#eceae4', { roughness: .5 }), a, 0, 0, s);
    box(len, .03, .36, CAB, 0, .3, 0, s);
    for (let i = 0; i < 2; i++) box(len, .02, .36, GLASS, 0, .74 + i * .48, 0, s).castShadow = false;
    const cols = [0xf0ead8, 0x7a4a1f, 0xf3f3f3, 0x5a3416, 0xdfe8f0, 0x2e5fa8];
    const count = Math.floor(len * 6), bottles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .046, .2, 12), M('#ffffff', { roughness: .3 }), count);
    const o = new THREE.Object3D(), col = new THREE.Color(); let k = 0;
    for (let tier = 0; tier < 3; tier++) for (let a = -len / 2 + .1; a < len / 2 - .05 && k < count; a += .3 + Math.random() * .35) {
      o.position.set(a, .42 + tier * .46, (k % 2 ? .08 : -.07)); o.scale.set(1, .7 + Math.random() * .7, 1); o.updateMatrix(); bottles.setMatrixAt(k, o.matrix);
      bottles.setColorAt(k, col.setHex(cols[(k * 7 + tier) % cols.length])); k++;
    }
    bottles.count = k; bottles.castShadow = true; s.add(bottles);
    const led = box(len - .1, .015, .05, glow(0xfff4dc, 2.4), 0, .28, 0, s); led.castShadow = false;
    return s;
  }
  function wireRack(p, x, z, w, d, h, levels, rot = 0) {
    const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = rot; p.add(r);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cyl(.014, .014, h, CHROME, a * w / 2, 0, b * d / 2, r, 10));
    const wm = M('#d5d9de', { metalness: .9, roughness: .3 });
    levels.forEach(y => {
      [-1, 1].forEach(a => { box(w, .016, .016, wm, 0, y, a * d / 2, r); box(.016, .016, d, wm, a * w / 2, y, 0, r); });
      const wires = new THREE.InstancedMesh(new THREE.BoxGeometry(.006, .006, d), wm, Math.floor(w / .04)), o = new THREE.Object3D();
      for (let i = 0; i < wires.count; i++) { o.position.set(-w / 2 + .02 + i * .04, y + .008, 0); o.updateMatrix(); wires.setMatrixAt(i, o.matrix); }
      r.add(wires);
    });
    return r;
  }
  function bucket(p, x, z, c = BLUE, s = 1) { cyl(.17 * s, .14 * s, .32 * s, c, x, 0, z, p, 20); cyl(.175 * s, .175 * s, .02 * s, c, x, .32 * s, z, p, 20); }
  function stool(p, x, z, c = '#2f63a8') {
    cyl(.17, .16, .06, M(c, { roughness: .5 }), x, .6, z, p, 24);
    cyl(.022, .022, .58, CHROME, x, .03, z, p, 10);
    cyl(.09, .11, .1, M('#333'), x, .5, z, p, 12);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = box(.26, .025, .03, CHROME, x + Math.cos(a) * .12, .02, z + Math.sin(a) * .12, p); l.rotation.y = -a; }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.15, .008, 6, 24), CHROME); ring.rotation.x = Math.PI / 2; ring.position.set(x, .3, z); p.add(ring);
  }
  function cabinet(p, x, z, w, d, h, rot = 0, glassDoors = true) {
    // cream lab cabinet: glass-fronted upper part with items, solid lower doors, chrome handles
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; p.add(c);
    box(w, h, d, CAB2, 0, 0, 0, c);
    const fz = d / 2 + .006, split = glassDoors ? h * .42 : h;
    const n = Math.max(1, Math.round(w / .5)), dw = w / n;
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + dw * (i + .5);
      box(dw - .03, split - .06, .012, CAB, cx, .04, fz, c);
      box(.015, .1, .02, HANDLE, cx + (i % 2 ? -1 : 1) * (dw / 2 - .06), split - .17, fz + .01, c);
      if (glassDoors) {
        box(dw - .03, h - split - .06, .012, M('#dcd6c4'), cx, split + .02, fz, c);          // door frame
        box(dw - .09, h - split - .12, .014, GLASS, cx, split + .05, fz + .002, c).castShadow = false;
      }
    }
    if (glassDoors) {
      const shelfN = 3, itemCols = ['#f2ede0', '#8b5a2b', '#f6f6f6', '#c9d8e6', '#d9b26a', '#5c7a4a'];
      for (let s = 0; s < shelfN; s++) {
        const y = split + .06 + s * (h - split - .1) / shelfN;
        box(w - .06, .015, d - .06, '#d5cfbd', 0, y, 0, c);
        for (let a = -w / 2 + .1; a < w / 2 - .08; a += .1 + Math.random() * .12) {
          const ih = .08 + Math.random() * .12, col = itemCols[Math.floor(Math.random() * itemCols.length)];
          Math.random() > .5 ? cyl(.035, .035, ih, col, a, y + .015, (Math.random() - .5) * (d - .2), c, 10) : box(.07, ih, .06, col, a, y + .015, (Math.random() - .5) * (d - .2), c);
        }
      }
    }
    return c;
  }
  // granular sludge inside a glass column: instanced granules + rising bubbles
  const GRAN =[M('#6aa84f', { roughness: .5 }), M('#9a7a3a', { roughness: .5 }), M('#3f8a3a', { roughness: .5 })];
  const BUBBLE = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: .1 });
  const dm = new THREE.Object3D();
  function column(p, x, y, z, r, h, liquid, nGran, nBub, granSize = .03) {
    cyl(r, r, h, GLASS, x, y, z, p, 32).castShadow = false;
    const lq = cyl(r * .92, r * .92, h * .9, new THREE.MeshStandardMaterial({ color: liquid, transparent: true, opacity: .42, roughness: .15, depthWrite: false }), x, y + .01, z, p, 32); lq.castShadow = false;
    cyl(r * 1.08, r * 1.08, .05, '#2b3532', x, y + h, z, p); cyl(r * 1.1, r * 1.1, .04, '#3a4542', x, y - .01, z, p);
    cyl(.012, .012, h * .95, M('#f2f2f2', { transparent: true, opacity: .7 }), x + r * .5, y + .05, z, p, 6);
    const gr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(granSize, 1), GRAN[Math.floor(Math.random() * 3)], nGran);
    const seeds = Array.from({ length: nGran }, () => ({ a: Math.random() * 6.28, r: Math.sqrt(Math.random()) * r * .78, y: Math.random(), s: .5 + Math.random(), sp: .5 + Math.random() }));
    p.add(gr);
    const bb = new THREE.InstancedMesh(new THREE.SphereGeometry(granSize * .7, 6, 4), BUBBLE, nBub);
    const bs = Array.from({ length: nBub }, () => ({ a: Math.random() * 6.28, r: Math.random() * r * .6, y: Math.random(), sp: .7 + Math.random() * .6 }));
    p.add(bb);
    const top = h * .86;
    anim.push(t => {
      seeds.forEach((s, k) => {
        const yy = .04 + ((Math.sin(t * .0005 * s.sp + s.y * 9) + 1) / 2) ** 1.6 * top * .85;
        dm.position.set(x + Math.cos(s.a + t * .0003 * s.sp) * s.r, y + yy, z + Math.sin(s.a + t * .0003 * s.sp) * s.r);
        dm.rotation.set(t * .001 * s.sp, s.a, 0); dm.scale.setScalar(s.s); dm.updateMatrix(); gr.setMatrixAt(k, dm.matrix);
      });
      gr.instanceMatrix.needsUpdate = true;
      bs.forEach((s, k) => {
        const yy = ((t * .00035 * s.sp + s.y) % 1) * top;
        dm.position.set(x + Math.cos(s.a + yy * 3) * s.r, y + .05 + yy, z + Math.sin(s.a + yy * 3) * s.r);
        dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); bb.setMatrixAt(k, dm.matrix);
      });
      bb.instanceMatrix.needsUpdate = true;
    });
  }
  function pump(p, x, y, z, rot = 0) {
    // peristaltic pump: warm-grey body, black front, red rotor head
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; p.add(g);
    box(.22, .15, .18, M('#e6e3da', { roughness: .45 }), 0, 0, 0, g);
    box(.2, .1, .01, M('#2a2c2f', { roughness: .35 }), 0, .025, .092, g);
    const head = cyl(.045, .045, .05, M('#c8372d', { roughness: .4 }), .04, .07, .11, g, 20); head.rotation.x = Math.PI / 2;
    box(.05, .022, .004, glow(0x7cff9a, 1.2), -.055, .09, .098, g);
    return g;
  }
  function monitor(p, x, z, rot = 0, c = 0x7fb7ff) {
    const g = new THREE.Group(); g.position.set(x, .87, z); g.rotation.y = rot; p.add(g);
    box(.22, .012, .16, '#1d1d1f', 0, 0, 0, g); box(.035, .2, .03, '#1d1d1f', 0, .01, -.04, g);
    box(.6, .36, .022, '#111214', 0, .17, -.02, g);
    box(.58, .34, .004, glow(c, .55), 0, .18, -.007, g);
    return g;
  }

  /* ---------- detailed instruments (shapes & colours follow the real models) ---------- */
  const SHI = M('#eeede8', { roughness: .4 }), SHI2 = M('#d9dad7', { roughness: .45 }), PANEL = M('#454b52', { roughness: .35, metalness: .25 });
  const ACCENT = M('#2e6db4', { roughness: .35 });
  const scr = (c = 0x8fd0ff, i = .9) => glow(c, i);
  function knob(p, x, y, z, r = .022, c = '#2b2b2b') { const k = cyl(r, r, .022, c, x, y - .011, z, p, 16); k.rotation.x = Math.PI / 2; return k; }
  const local = (p, x, y, z, rot) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; p.add(g); return g; };
  // all builders: local front = +z

  // Shimadzu GC-MS (GC with autosampler tower on the left, MS on the right, blue accent line)
  function gcmsUnit(p, x, z, rot) {
    const g = local(p, x, .87, z, rot);
    box(.46, .52, .42, SHI, -.25, 0, 0, g);
    box(.38, .3, .012, SHI2, -.25, .1, .212, g);                      // oven door
    box(.38, .02, .014, PANEL, -.25, .42, .213, g);
    box(.1, .06, .006, scr(), -.36, .44, .216, g);
    box(.52, .4, .42, SHI, .25, 0, 0, g);                            // MS
    box(.5, .1, .012, PANEL, .25, .04, .212, g);
    box(.52, .014, .014, ACCENT, .25, .3, .213, g);
    box(.08, .015, .006, glow(0x4fd1ff, 1.6), .42, .2, .216, g);
    // autosampler tower + sample carousel
    cyl(.06, .06, .3, SHI, -.32, .52, -.02, g, 20);
    cyl(.12, .12, .035, SHI2, -.2, .52, .06, g, 28);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; cyl(.008, .008, .04, M('#9fc6e8', { transparent: true, opacity: .8 }), -.2 + Math.cos(a) * .09, .555, .06 + Math.sin(a) * .09, g, 6); }
    box(.12, .1, .14, SHI2, -.32, .82, -.02, g);
    tube(g, [[-.05, .5, -.15], [0, .6, -.2], [.1, .45, -.19]], '#9aa0a6', .006);
  }

  // Shimadzu HPLC: stack of modules (pump, autosampler, column oven, detector, controller) + solvent tray
  function hplcStack(p, x, z, rot) {
    const g = local(p, x, .87, z, rot);
    const mods = [[.16, 'pump'], [.24, 'auto'], [.17, 'oven'], [.15, 'det'], [.12, 'cbm']];
    let y = 0;
    mods.forEach(([h, k], i) => {
      box(.32, h, .42, i % 2 ? SHI : M('#f3f2ee', { roughness: .4 }), 0, y, 0, g);
      box(.3, h * .55, .01, k === 'auto' ? M('#5d646c', { roughness: .2, transparent: true, opacity: .85 }) : SHI2, 0, y + h * .1, .212, g);
      box(.03, .01, .006, glow(i === 1 ? 0x46b8ff : 0x6dff8f, 1.6), .12, y + h - .03, .214, g);
      y += h + .005;
    });
    box(.34, .05, .4, SHI2, 0, y, 0, g);                                      // solvent tray
    const caps = ['#2d6cc0', '#c23b2f', '#e3c13c', '#3b9a4a'];
    caps.forEach((c, i) => {
      cyl(.04, .045, .17, GLASS, -.11 + i * .075, y + .05, -.02, g, 16).castShadow = false;
      cyl(.036, .04, .11, M('#e9f3f8', { transparent: true, opacity: .55, roughness: .1 }), -.11 + i * .075, y + .051, -.02, g, 16);
      cyl(.025, .025, .03, c, -.11 + i * .075, y + .22, -.02, g, 12);
      tube(g, [[-.11 + i * .075, y + .25, -.02], [-.11 + i * .075 + .02, y + .3, .05], [.17, y - .05, .12], [.17, .1, .15]], '#e9e6da', .004);
    });
  }

  // Shimadzu ion chromatograph: main unit with window door + autosampler
  function icUnit(p, x, z, rot) {
    const g = local(p, x, .87, z, rot);
    box(.4, .56, .44, SHI, -.1, 0, 0, g);
    box(.34, .3, .012, M('#3e454c', { roughness: .15, transparent: true, opacity: .8 }), -.1, .18, .222, g);
    box(.34, .06, .012, SHI2, -.1, .06, .222, g);
    box(.08, .05, .006, scr(0x9be3ff, 1), -.2, .5, .224, g);
    box(.22, .2, .32, SHI, .24, 0, .04, g);                                   // autosampler
    cyl(.09, .09, .03, SHI2, .24, .2, .04, g, 24);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cyl(.01, .01, .05, M('#f2f2f2'), .24 + Math.cos(a) * .065, .23, .04 + Math.sin(a) * .065, g, 6); }
    cyl(.06, .065, .2, M('#e8f0f5', { transparent: true, opacity: .6, roughness: .1 }), -.2, .56, -.06, g, 16);   // eluent bottle
    cyl(.03, .03, .03, '#2d6cc0', -.2, .76, -.06, g, 12);
  }

  // Shimadzu GC-8A: ivory body, red badge, knob row, injector ports on top + Chromatopac integrator
  function gc8a(p, x, z, rot) {
    const g = local(p, x, .87, z, rot);
    const IV = M('#e9dfc4', { roughness: .45 });
    box(.62, .82, .55, IV, 0, 0, 0, g);
    box(.58, .3, .012, M('#ddd2b4', { roughness: .45 }), 0, .06, .277, g);
    for (let i = 0; i < 5; i++) knob(g, -.22 + i * .11, .25, .29, .022);
    box(.16, .03, .01, M('#c0392b', { roughness: .4 }), -.18, .72, .278, g);
    box(.2, .05, .01, PANEL, .15, .6, .278, g); box(.07, .03, .005, glow(0xff4a2a, 1.4), .12, .61, .284, g);
    [-.12, .02, .16].forEach(a => { cyl(.035, .035, .06, CHROME, a, .82, -.05, g, 16); cyl(.02, .02, .03, M('#222'), a, .88, -.05, g, 12); });
    // integrator / recorder with paper
    box(.36, .12, .3, M('#ece8dc'), .55, 0, .05, g);
    box(.22, .005, .12, M('#ffffff', { roughness: .9 }), .55, .12, .02, g).rotation.x = -.5;
    box(.08, .03, .005, glow(0x8fffb0, 1.2), .48, .07, .202, g);
  }

  // Shimadzu UV-Vis spectrophotometer: low white body, grey sample lid, tilted touch screen
  function uvvis(p, x, z, rot) {
    const g = local(p, x, .87, z, rot);
    box(.62, .17, .45, SHI, 0, 0, 0, g);
    box(.32, .09, .3, SHI2, .1, .17, -.03, g);                          // sample compartment lid
    box(.3, .015, .28, M('#b9bcc0', { roughness: .3 }), .1, .26, -.03, g);
    const s = box(.2, .14, .02, '#222428', -.18, .17, .14, g); s.rotation.x = -.6;
    const sc = box(.18, .12, .005, scr(0x9fd8ff, .9), -.18, .175, .152, g); sc.rotation.x = -.6;
  }

  // fume hood with muffle furnace inside (local front = +z)
  function fumeHood(p, x, z, rot) {
    const g = local(p, x, 0, z, rot);
    const W = 1.9, D = .85, FR = M('#d7dade', { metalness: .3, roughness: .4 });
    box(W, .82, D, CAB, 0, 0, 0, g);
    for (let i = 0; i < 3; i++) { box(W / 3 - .03, .7, .012, CAB2, -W / 3 + i * W / 3, .07, D / 2 + .004, g); box(.12, .015, .02, HANDLE, -W / 3 + i * W / 3, .68, D / 2 + .016, g); }
    box(W, .05, D, M('#9ea3a8', { roughness: .4 }), 0, .82, 0, g);                         // work surface
    box(W, 1.25, .05, M('#f2f2ef'), 0, .87, -D / 2 + .025, g);                              // back
    [-1, 1].forEach(s => box(.06, 1.3, D, FR, s * (W / 2 - .03), .87, 0, g));               // side posts
    box(W, .45, D, FR, 0, 2.1, 0, g);                                                       // canopy
    box(W - .2, .12, .01, M('#2e3236'), 0, 2.25, D / 2 + .006, g);
    box(.16, .06, .005, scr(0x6dff8f, 1.2), .6, 2.28, D / 2 + .012, g);                     // airflow monitor
    // sash: aluminium frame + glass, lifted half way, with a handle bar
    box(W - .14, .7, .02, GLASS, 0, 1.38, D / 2 - .03, g).castShadow = false;
    box(W - .14, .04, .04, FR, 0, 1.36, D / 2 - .02, g); box(W - .14, .03, .03, FR, 0, 2.06, D / 2 - .02, g);
    box(W - .3, .025, .04, HANDLE, 0, 1.33, D / 2 + .01, g);
    cyl(.16, .16, .9, M('#cfd3d7', { metalness: .6, roughness: .35 }), -.5, 2.55, -.15, g, 24);    // exhaust duct
    // muffle furnace (pale green, red "600" display)
    box(.48, .44, .5, M('#dbe4c4', { roughness: .5 }), -.45, .87, -.05, g);
    box(.36, .26, .012, M('#cdd8b2', { roughness: .45 }), -.45, .95, .206, g);
    box(.12, .05, .006, glow(0xff3b2a, 1.8), -.36, 1.25, .21, g);
    knob(g, -.6, 1.27, .212, .015);
    // small drying oven + desiccator
    box(.34, .3, .36, M('#e9e7e1'), .2, .87, -.1, g); box(.26, .2, .01, GLASS, .2, .92, .085, g);
    cyl(.15, .17, .22, GLASS, .65, .87, .05, g, 24).castShadow = false; cyl(.17, .17, .03, GLASS, .65, 1.09, .05, g, 24);
  }

  // Kubota-style floor centrifuge
  function centrifuge(p, x, z, rot) {
    const g = local(p, x, 0, z, rot);
    box(.7, .66, .72, M('#f0efea', { roughness: .45 }), 0, 0, 0, g);
    box(.72, .05, .74, M('#7d848b', { roughness: .35, metalness: .3 }), 0, .66, 0, g);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 12, 0, 6.283, 0, Math.PI / 2.6), M('#5f666d', { roughness: .3, metalness: .3 }));
    lid.scale.y = .35; lid.position.set(0, .71, -.03); lid.castShadow = true; g.add(lid);
    const pn = box(.5, .14, .04, M('#e3e2dc'), 0, .58, .36, g); pn.rotation.x = -.5;
    const sc = box(.16, .06, .005, scr(0x7fd0ff, 1.1), -.1, .61, .385, g); sc.rotation.x = -.5;
    box(.6, .02, .01, ACCENT, 0, .45, .362, g);
  }

  // hydrothermal reactor: bolted stainless autoclave in a black heating mantle, pressure gauge, controller
  function hydroReactor(p, x, z, rot) {
    const g = local(p, x, 0, z, rot);
    box(1.0, .78, .75, CAB, 0, 0, 0, g); box(1.04, .05, .79, BLACKTOP, 0, .78, 0, g);
    const heat = new THREE.MeshStandardMaterial({ color: 0x1d1a18, emissive: 0xff5a14, emissiveIntensity: .25, roughness: .55 });
    cyl(.2, .2, .4, heat, -.18, .83, 0, g, 32);
    for (let i = 0; i < 3; i++) cyl(.205, .205, .012, glow(0xff6a1a, 1.2), -.18, .9 + i * .12, 0, g, 32);
    cyl(.15, .15, .5, STEEL, -.18, .83, 0, g, 32);
    cyl(.21, .21, .06, CHROME, -.18, 1.33, 0, g, 32);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cyl(.014, .014, .1, M('#8f949a', { metalness: .9, roughness: .3 }), -.18 + Math.cos(a) * .18, 1.31, Math.sin(a) * .18, g, 8); }
    cyl(.02, .02, .2, CHROME, -.1, 1.39, .05, g, 10);
    const gauge = cyl(.055, .055, .025, CHROME, -.1, 1.58, .05, g, 24); gauge.rotation.x = Math.PI / 2;
    const face = cyl(.046, .046, .004, M('#fbfbf8'), -.1, 1.578, .064, g, 24); face.rotation.x = Math.PI / 2;
    box(.004, .035, .002, M('#c0392b'), -.1, 1.58, .068, g).rotation.z = .7;
    cyl(.012, .012, .16, CHROME, -.3, 1.39, -.05, g, 8); const hv = box(.1, .015, .015, M('#c0392b'), -.3, 1.55, -.05, g); hv.rotation.y = .5;
    // controller
    box(.34, .3, .3, M('#e5e2d9'), .26, .83, .1, g);
    box(.18, .06, .006, glow(0xff3b2a, 1.6), .22, 1.02, .253, g);
    knob(g, .36, .93, .255, .02); knob(g, .26, .93, .255, .02);
    tube(g, [[.1, .95, .1], [0, 1.0, .2], [-.05, 1.0, .18]], '#222', .008);
    return heat;
  }

  // glossy black sample fridge
  function fridge(p, x, z, rot) {
    const g = local(p, x, 0, z, rot);
    const BK = new THREE.MeshPhysicalMaterial({ color: 0x0f1012, roughness: .25, metalness: .3, clearcoat: 1, clearcoatRoughness: .1 });
    box(.8, 1.85, .7, BK, 0, 0, 0, g);
    box(.78, .012, .01, M('#2a2b2e'), 0, 1.25, .352, g);
    box(.025, .55, .04, CHROME, .32, .6, .37, g); box(.025, .3, .04, CHROME, .32, 1.38, .37, g);
    box(.12, .02, .005, M('#9a9ea4', { metalness: .8, roughness: .3 }), -.25, 1.75, .353, g);
  }

  /* ================= A104 ================= */
  // ★ The two mother reactors — on a wire rack against the west wall, next to the window
  (g => {
    wireRack(g, -7.55, -4.6, .62, 1.55, 2.05, [.12, .95, 2.0], Math.PI / 2);
    column(g, -7.55, .16, -5.0, .25, 1.45, 0xc9e08a, TOUCH ? 70 : 110, 26, .032);
    column(g, -7.55, .16, -4.25, .25, 1.45, 0x9fcf6a, TOUCH ? 70 : 110, 26, .032);
    // black light-shield bag draped over one column (open at the bottom)
    const bag = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: .38, clearcoat: .5, side: THREE.DoubleSide });
    [-5.0, -4.25].forEach((z, i) => {
      const geo = new THREE.CylinderGeometry(.27, .33, 1.05, 28, 6, true), pa = geo.attributes.position;
      for (let k = 0; k < pa.count; k++) { const a = Math.atan2(pa.getZ(k), pa.getX(k)), yy = pa.getY(k), f = 1 + .07 * Math.sin(a * 7 + i) * (.5 - yy) + .03 * Math.sin(a * 13); pa.setX(k, pa.getX(k) * f); pa.setZ(k, pa.getZ(k) * f); }
      geo.computeVertexNormals();
      if (i === 1) {   // only the front (south) reactor has a light-shield bag; the ABGS reactor by the window is uncovered
        const m = new THREE.Mesh(geo, bag); m.position.set(-7.55, 1.18, z); m.castShadow = true; g.add(m);
        cyl(.2, .27, .14, bag, -7.55, 1.7, z, g, 28);
      }
      tube(g, [[-7.4, .3, z + (i ? .25 : -.25)], [-7.2, .8, z], [-7.3, 1.75, z], [-7.5, 1.85, z]], '#f3efe2', .009, .85);
    });
    // air pumps & controllers on top shelf
    box(.4, .2, .3, '#f2f0ea', -7.55, 2.03, -5.0, g); box(.35, .18, .28, '#f2f0ea', -7.55, 2.03, -4.4, g);
    box(.12, .3, .2, '#e2dfd6', -7.2, 1.0, -4.0, g);
    // peristaltic pumps under the reactors
    pump(g, -7.4, .15, -4.0, Math.PI / 2); pump(g, -7.4, .15, -5.25, Math.PI / 2);
    // grow light tube
    box(.05, 1.1, .05, glow(0xf4ffe0, 1), -7.25, .4, -4.62, g).castShadow = false;
    // blue drum in front
    cyl(.38, .34, .62, BLUE, -6.5, 0, -4.85, g, 28); cyl(.38, .38, .04, M('#244f8c'), -6.5, .62, -4.85, g, 28);
    // gold halo ring on the floor
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.07, 64), new THREE.MeshBasicMaterial({ color: 0xf6e3a1, transparent: true, opacity: .9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(-7.4, .02, -4.62); g.add(ring);
    const lamp = new THREE.PointLight(0x9be36b, 3, 3.2, 1.6); lamp.position.set(-7.0, 1.0, -4.6); g.add(lamp);
    anim.push(t => { const s = 1 + Math.sin(t * .003) * .06; ring.scale.set(s, s, s); ring.material.opacity = .55 + Math.sin(t * .003) * .35; lamp.intensity = 2.4 + Math.sin(t * .002) * .8; });
  })(group('mother'));

  // smaller rack with three slim columns on a green tray (left of the mother reactors)
  (g => {
    wireRack(g, -7.6, -3.1, .55, 1.1, 1.9, [.12, .9, 1.85], Math.PI / 2);
    box(.48, .05, 1.0, M('#7fd1a6'), -7.6, .93, -3.1, g);
    [-3.45, -3.1, -2.75].forEach(z => column(g, -7.6, .98, z, .06, .8, 0xd9e7b0, 14, 6, .016));
    pump(g, -7.5, .15, -3.3, Math.PI / 2); pump(g, -7.5, .15, -2.9, Math.PI / 2);
  })(groups.mother);

  // column-reactor island bench
  (g => {
    bench(g, -5.0, -.2, 1.5, 6.0, BLACKTOP);
    reagentShelf(g, -5.0, -.2, 5.6, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const z = -2.6 + i * .9;
      box(.42, .04, .7, M('#7fd1a6'), -5.48, .88, z, g);
      column(g, -5.55, .9, z - .12, .07, .95, i % 2 ? 0xb5d47a : 0xd6e6a0, 16, 7, .018);
      column(g, -5.42, .9, z + .14, .07, .95, i % 2 ? 0xc8dc8a : 0xa9cf73, 16, 7, .018);
      pump(g, -4.65, .88, z, -Math.PI / 2);
    }
    box(.12, .05, 5.4, M('#e9e7e1', { roughness: .4 }), -5.75, 2.02, -.2, g); const lt = box(.08, .015, 5.3, glow(0xfff6dc, .6), -5.75, 2.005, -.2, g); lt.castShadow = false;   // LED fixture
    stool(g, -6.4, 1.6, '#c9b48a'); stool(g, -3.7, -1.5);
    [[-6.3, 3.4], [-6.0, 2.6], [-3.6, 2.9]].forEach(([x, z], i) => bucket(g, x, z, i % 2 ? WHITE : BLUE));
  })(group('photobench'));

  // stainless sink island (second island, A104)
  (g => {
    bench(g, -2.2, -.2, 1.5, 6.0, STEEL);
    reagentShelf(g, -2.2, -.2, 5.6, Math.PI / 2);
    [-1.6, .9].forEach(z => box(.9, .03, .8, M('#8d9196', { metalness: .9, roughness: .3 }), -2.2, .885, z, g));
    [-1.6, .9].forEach(z => cyl(.02, .02, .4, CHROME, -1.75, .88, z, g, 8));
    [[-2.5, -2.4], [-1.9, 2.2]].forEach(([x, z]) => box(.35, .2, .25, WHITE, x, .88, z, g));
  })(groups.photobench);

  // window sink & analysis bench (north wall)
  (g => {
    bench(g, -4.6, -5.05, 3.0, .75, STEEL);
    bench(g, -1.75, -5.05, 2.7, .75, BLACKTOP);
    [-5.4, -4.2].forEach(x => box(1.0, .03, .55, M('#8d9196', { metalness: .9, roughness: .3 }), x, .885, -5.05, g));
    [-5.4, -4.2].forEach(x => cyl(.02, .02, .35, CHROME, x, .88, -5.33, g, 8));
    box(.6, .25, .4, STEEL, -2.6, .88, -5.05, g);         // water bath
    box(.5, .2, .35, WHITE, -1.8, .88, -5.05, g);          // stirrer / meter
    box(.3, .14, .25, '#ff8a2a', -1.2, .88, -4.95, g);
    box(.3, .14, .25, '#ff8a2a', -.8, .88, -4.95, g);
    [-3.4, -3.0, -2.1].forEach(x => cyl(.1, .09, .22, WHITE, x, .88, -5.1, g, 14));
  })(group('sink'));

  // chemical cabinets along the west wall (A104)
  (g => {
    cabinet(g, -7.65, -.2, 1.5, .55, 1.95, Math.PI / 2);
    cabinet(g, -7.65, 1.35, 1.5, .55, 1.95, Math.PI / 2);
    cabinet(g, -7.65, 2.75, 1.2, .55, 1.95, Math.PI / 2);
    // coloured reagent bottles behind the glass
    const cols = ['#8a5a2b', '#f0ead8', '#3b6fb5', '#f0ead8', '#b5523b'];
    for (let i = 0; i < 18; i++) cyl(.04, .045, .16, cols[i % 5], -7.55, 1.0 + (i % 3) * .27, -.75 + Math.floor(i / 3) * .62, g, 10);
  })(group('chem'));

  // fume hood + muffle furnace in the north-east corner of A104 (against the shared wall, facing west)
  (g => {
    fumeHood(g, -.52, -3.05, -Math.PI / 2);
    cabinet(g, -.4, -1.45, .9, .5, 1.75, -Math.PI / 2);                         // glassware cabinet
  })(group('hood'));

  // centrifuge on the shared wall
  (g => { centrifuge(g, -.45, .3, -Math.PI / 2); })(group('centrifuge'));

  // hydrothermal reactor (south-east of A104): pressure vessel + heater + controller on a small bench
  (g => {
    const heater = hydroReactor(g, -.55, 3.6, -Math.PI / 2);
    anim.push(t => { heater.emissiveIntensity = .2 + Math.sin(t * .0018) * .12; });
    // lab coats on a rail + cabinet along the south wall
    cabinet(g, -6.6, 5.15, 2.0, .5, 1.6, Math.PI, true);
    for (let i = 0; i < 6; i++) box(.3, .9, .06, WHITE, -2.8 + i * .28, .85, 5.25, g);
  })(group('hydro'));

  /* ================= A105 ================= */
  // window bench, black fridge + spectrophotometer, red gas cylinder
  (g => {
    bench(g, 2.2, -5.05, 2.4, .75, STEEL);
    bench(g, 4.6, -5.05, 2.4, .75, BLACKTOP);
    box(1.0, .03, .55, M('#8d9196', { metalness: .9, roughness: .3 }), 2.0, .885, -5.05, g);
    box(.6, .28, .45, WHITE, 4.0, .88, -5.05, g); box(.3, .12, .01, glow(0x8fd0ff, .8), 4.0, 1.0, -4.82, g);
    fridge(g, 6.55, -5.0, 0);                                                              // black fridge
    box(.6, .3, .45, BLUE, 6.55, 1.85, -5.0, g);
    cyl(.16, .16, 1.35, M('#c8332b', { metalness: .3, roughness: .4 }), .5, 0, -4.95, g, 20); // red gas cylinder
    box(.1, .14, .1, '#ccc', .5, 1.35, -4.95, g);
    wireRack(g, 7.6, -3.3, .5, 1.3, 1.9, [.15, .8, 1.4, 1.85], Math.PI / 2);
    for (let i = 0; i < 4; i++) box(.35, .22, .3, '#c9a77a', 7.6, .83 + (i % 2) * .6, -3.75 + i * .3, g);
  })(group('algae'));
  (g => { uvvis(g, 5.35, -5.05, 0); })(group('spectro'));   // UV-Vis spectrophotometer beside the fridge

  // island 1 (stainless top): GC-MS at the north end, HPLC behind the IC
  (g => {
    bench(g, 2.4, -.1, 1.4, 5.6, STEEL);
    reagentShelf(g, 2.4, -.1, 5.2, Math.PI / 2);
    box(.6, .03, .7, M('#8d9196', { metalness: .9, roughness: .3 }), 2.0, .885, -.9, g);
    stool(g, 1.3, -1.0); stool(g, 3.6, .8);
  })(groups.algae);
  (g => { gcmsUnit(g, 1.95, -2.4, -Math.PI / 2); gcmsUnit(g, 2.85, -2.4, Math.PI / 2); })(group('gcms'));
  (g => { hplcStack(g, 1.95, 1.6, -Math.PI / 2); })(group('hplc'));   // Shimadzu HPLC, back-to-back with the IC
  (g => { icUnit(g, 2.85, 1.6, Math.PI / 2); })(group('ic'));         // Shimadzu ion chromatograph

  // island 2 (black top): microscope & microalgae, GC at the south end
  (g => {
    bench(g, 5.0, -.1, 1.4, 5.6, BLACKTOP);
    reagentShelf(g, 5.0, -.1, 5.2, Math.PI / 2);
    const fm = new THREE.MeshStandardMaterial({ color: 0x4caf50, emissive: 0x2e7d32, emissiveIntensity: .5, transparent: true, opacity: .85, roughness: .2 });
    for (let i = 0; i < 6; i++) cyl(.03, .12, .24, fm, 4.5 + (i % 2) * .22, .88, -1.35 + Math.floor(i / 2) * .28, g, 14);
    box(.3, .04, .35, '#ddd', 4.55, .88, .05, g); box(.06, .4, .06, '#ddd', 4.55, .92, -.08, g); cyl(.06, .06, .18, WHITE, 4.55, 1.18, .05, g, 12);
    monitor(g, 4.55, .7, Math.PI / 2, 0x9be36b);
    stool(g, 3.7, -1.2); stool(g, 6.0, 1.4);
  })(groups.algae);
  (g => {   // Shimadzu GC-8A + integrator, green gas cylinder
    gc8a(g, 4.6, 2.05, -Math.PI / 2);
    cyl(.1, .1, 1.1, M('#3a7d44', { metalness: .3, roughness: .4 }), 5.9, 0, 3.6, g, 20); cyl(.04, .06, .1, CHROME, 5.9, 1.1, 3.6, g, 12);
  })(group('gc'));

  // LED plant-growth rack (steel shelving, pink LEDs, clear curtain, soil columns & seedling trays)
  (g => {
    const x = 7.45, z = -.6, L = 2.6, D = .7;
    const steel = M('#c4c7cc', { metalness: .55, roughness: .45 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(.05, 2.0, .05, steel, x + a * (D / 2 - .03), 0, z + b * (L / 2 - .03), g));
    [.12, .95, 1.75].forEach(y => box(D, .04, L, steel, x, y, z, g));
    box(D, .2, .05, steel, x, 1.78, z - L / 2, g);                       // TRUSCO-style top rail
    const pink = glow(0xff5fd8, 2.2);
    [.88, 1.7].forEach(y => { for (let k = 0; k < 3; k++) { const t = box(.05, .03, L - .2, pink, x - .2 + k * .2, y, z, g); t.castShadow = false; } });
    // lower shelf: rows of clear columns filled with dark soil
    const soil = M('#3a2416', { roughness: .95 }), tube = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .25, roughness: .05, depthWrite: false });
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
      const cx = x - .14 + j * .24, cz = z - 1.1 + i * .245, h = .5 + (i % 3) * .04;
      cyl(.075, .075, h + .08, tube, cx, .16, cz, g, 14).castShadow = false;
      cyl(.068, .068, h, soil, cx, .16, cz, g, 14);
    }
    // middle shelf: black seedling trays with green sprouts
    const leaf = M('#6fbf4a', { roughness: .6 });
    for (let i = 0; i < 4; i++) {
      const tz = z - .95 + i * .63;
      box(.5, .08, .55, M('#1e1e1e'), x, .99, tz, g);
      for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(.035, .12, 6), leaf); s.position.set(x - .15 + (k % 3) * .15, 1.13, tz - .14 + Math.floor(k / 3) * .28); g.add(s); }
    }
    // top shelf: balance & boxes
    box(.35, .1, .3, WHITE, x, 1.79, z + .7, g); box(.4, .25, .3, '#c9a77a', x, 1.79, z - .6, g);
    // translucent plastic curtain on the front
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.9, 24, 1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .2, side: THREE.DoubleSide, depthWrite: false }));
    const pa = curtain.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 9) * .03);
    curtain.geometry.computeVertexNormals();
    curtain.rotation.y = -Math.PI / 2; curtain.position.set(x - D / 2 - .04, 1.0, z); g.add(curtain);
    // hand-written sign
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 160; const sx = sc.getContext('2d');
    sx.fillStyle = '#fbfaf5'; sx.fillRect(0, 0, 256, 160); sx.fillStyle = '#334'; sx.font = 'italic 34px Georgia'; sx.fillText('Plant', 30, 62); sx.fillText('growth test', 30, 108);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(.4, .25), new THREE.MeshBasicMaterial({ map: st })); sign.rotation.y = -Math.PI / 2; sign.position.set(x - D / 2 - .06, .7, z + .5); g.add(sign);
    const pl = new THREE.PointLight(0xff5fd8, 3.5, 3.5, 1.5); pl.position.set(x - .6, 1.2, z); g.add(pl);
    anim.push(t => { const k = 2.0 + Math.sin(t * .0016) * .35; pink.emissiveIntensity = k; pl.intensity = 3 + Math.sin(t * .0016) * .6; });
    // autoclave + dark incubator next to it
    cyl(.32, .32, .9, WHITE, 7.45, 0, 1.25, g, 24); cyl(.25, .25, .08, CHROME, 7.45, .9, 1.25, g, 24);
    box(.7, 1.7, .9, M('#3a3c40', { metalness: .5, roughness: .4 }), 7.5, 0, 2.3, g);
  })(group('farm'));

  // consumables cabinets along the shared wall (A105 side), from the door to the red gas cylinder
  (g => {
    [-3.6, -2.0, -.4, 1.2, 2.8, 4.4].forEach(z => cabinet(g, .38, z, 1.55, .5, 1.02, Math.PI / 2, false));
  })(group('store'));

  // student desks along the south wall of A105
  (g => {
    box(2.4, .05, .75, BLACKTOP, 2.0, .82, 4.95, g);
    [.85, 3.15].forEach(x => box(.05, .82, .7, CAB, x, 0, 4.95, g));
    [1.35, 2.55].forEach(x => { monitor(g, x, 5.05, Math.PI); box(.4, .4, .2, '#1b1b1b', x + .45, .88, 5.1, g); });
    [1.35, 2.55].forEach(x => stool(g, x, 4.2, '#555'));
  })(group('desks'));
  [[5.6, 4.0], [6.6, 3.6]].forEach(([x, z], i) => bucket(world, x, z, i % 2 ? WHITE : BLUE, .9));

  /* ---------- life & atmosphere: sunbeams, clocks, poster, plants, extinguishers ---------- */
  (() => {
    // warm sunbeams falling through the windows onto the floor
    const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d');
    const rg = pg.createRadialGradient(64, 64, 4, 64, 64, 64); rg.addColorStop(0, 'rgba(255,226,170,.9)'); rg.addColorStop(1, 'rgba(255,226,170,0)');
    pg.fillStyle = rg; pg.fillRect(0, 0, 128, 128);
    const patchTex = new THREE.CanvasTexture(pc); patchTex.colorSpace = THREE.SRGBColorSpace;
    const beams = [];
    [[-7.3, -5.2], [-4.6, -2.6], [-2.2, -.6], [.7, 2.6], [3.0, 5.0], [5.6, 7.4]].forEach(([a, b], i) => {
      const zf = -2.2, sh = 1.2, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([a, 2.2, -5.3, b, 2.2, -5.3, b + sh, .03, zf, a + sh, .03, zf], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([1, .9, .7, .16, 1, .9, .7, .16, 1, .9, .7, .0, 1, .9, .7, .0], 4));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(g, beamMat); world.add(m); beams.push(m);
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(b - a + .6, 1.8), new THREE.MeshBasicMaterial({ map: patchTex, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }));
      patch.rotation.x = -Math.PI / 2; patch.position.set((a + b) / 2 + sh * .9, .02, zf - .4); world.add(patch);
    });
    anim.push(t => { beamMat.opacity = .85 + Math.sin(t * .0007) * .15; });

    // wall clocks (hands follow the real time)
    function clock(x, y, z, rot) {
      const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = rot; c.userData.dyn = true; world.add(c);   // dyn: hands move, keep out of the static merge
      const rim = cyl(.2, .2, .05, M('#2b2b2b', { roughness: .4 }), 0, -.025, 0, c, 32); rim.rotation.x = Math.PI / 2;
      const face = cyl(.175, .175, .052, M('#fbf8f0', { roughness: .6 }), 0, -.026, .004, c, 32); face.rotation.x = Math.PI / 2;
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; box(.012, .035, .004, '#333', Math.sin(a) * .145, Math.cos(a) * .145 - .0175, .032, c).rotation.z = -a; }
      const hand = (l, w, col) => { const h = new THREE.Group(); h.position.z = .036; c.add(h); const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, .006), M(col)); m.position.y = l / 2 - .02; h.add(m); return h; };
      const hh = hand(.1, .016, '#222'), mh = hand(.14, .01, '#222'), sh = hand(.15, .004, '#c0392b');
      anim.push(() => { const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
        sh.rotation.z = -s / 60 * 6.283; mh.rotation.z = -m / 60 * 6.283; hh.rotation.z = -h / 12 * 6.283; });
    }
    clock(0, 2.0, -5.36, 0);                // between the two window bands
    clock(-7.85, 2.2, 1.0, Math.PI / 2);    // A104 west wall, above the chemical cabinets

    // periodic-table poster on the west wall
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 240; const x2 = cv.getContext('2d');
    x2.fillStyle = '#fbf7ee'; x2.fillRect(0, 0, 360, 240);
    const pal = ['#e76f51', '#f4a261', '#e9c46a', '#8ab17d', '#2a9d8f', '#457b9d', '#a8dadc', '#cdb4db'];
    const lay = r => r === 0 ? [0, 17] : r < 3 ? [0, 1, 12, 13, 14, 15, 16, 17] : [...Array(18).keys()];
    for (let r = 0; r < 7; r++) lay(r).forEach(cIdx => { x2.fillStyle = pal[(cIdx + r) % pal.length]; x2.fillRect(14 + cIdx * 18.4, 30 + r * 23, 16, 20); });
    for (let r = 0; r < 2; r++) for (let cIdx = 3; cIdx < 17; cIdx++) { x2.fillStyle = pal[(cIdx + 5) % pal.length]; x2.fillRect(14 + cIdx * 18.4, 196 + r * 20, 16, 17); }
    x2.fillStyle = '#333'; x2.font = 'bold 15px Georgia'; x2.fillText('PERIODIC TABLE', 120, 20);
    const pt = new THREE.CanvasTexture(cv); pt.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(.95, .63), new THREE.MeshStandardMaterial({ map: pt, roughness: .7 }));
    poster.rotation.y = Math.PI / 2; poster.position.set(-7.85, 1.55, -1.85); world.add(poster);

    // low-poly potted plants
    const leafA = M('#4f9a45', { roughness: .65, flatShading: true }), leafB = M('#74bd52', { roughness: .65, flatShading: true });
    function plant(x, z, s = 1, y = 0) {
      cyl(.13 * s, .1 * s, .24 * s, M('#c46f3e', { roughness: .7 }), x, y, z, world, 16);
      cyl(.125 * s, .125 * s, .02 * s, M('#4a3324'), x, y + .22 * s, z, world, 16);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.283, r = (.08 + (i % 2) * .05) * s;
        const l = new THREE.Mesh(new THREE.IcosahedronGeometry((.11 + (i % 3) * .03) * s, 0), i % 2 ? leafA : leafB);
        l.position.set(x + Math.cos(a) * r, y + (.36 + (i % 3) * .1) * s, z + Math.sin(a) * r); l.castShadow = true; world.add(l);
      }
      const top = new THREE.Mesh(new THREE.IcosahedronGeometry(.13 * s, 0), leafB); top.position.set(x, y + .6 * s, z); top.castShadow = true; world.add(top);
    }
    plant(7.35, -4.95, 1.25); plant(-.75, 4.95, 1.1);
    [1.0, 1.6, 3.4].forEach((x, i) => plant(x, -5.27, .45, .99));      // small pots on the A105 window sill
    [-6.9, -2.9].forEach(x => plant(x, -5.27, .45, .99));                // and on the A104 sill

    // fire extinguishers by the doors
    [[-4.9, 5.12], [5.0, 5.12]].forEach(([x, z]) => {
      cyl(.09, .09, .5, M('#d33a2c', { roughness: .35, metalness: .1 }), x, 0, z, world, 18);
      cyl(.05, .07, .06, M('#222'), x, .5, z, world, 12);
      box(.12, .02, .03, M('#222'), x + .04, .57, z, world);
    });
  })();
  }   // end of the built-in (fallback) model

  /* ---------- room titles on the floor (gold) ---------- */
  function floorText(txt, x, z) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.font = '600 120px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#e8c766'; g.globalAlpha = .9; g.fillText(txt, 256, 86);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); world.add(m);
  }
  // room names are HTML labels in the corridor (see anchors)

  /* ---------- labels & chips ---------- */
  const labelsEl = document.getElementById('labLabels'), invEl = document.getElementById('labInv');
  const anchors = {};
  ORDER.forEach((id, i) => {
    const s = STATIONS[id]; anchors[id] = new THREE.Vector3(...s.at);
    const l = document.createElement('div'); l.className = 'lab-label' + (s.star ? ' star' : ''); l.dataset.id = id;
    l.innerHTML = `<div class="ll"><b>${s.star ? '★' : i + 1}</b><span></span></div>`; labelsEl.appendChild(l);
    l.onclick = () => focus(id);
    l.onmouseenter = () => hover(id); l.onmouseleave = () => hover(null);
  });
  ['A104', 'A105'].forEach(id => {
    const [x, z, w] = ROOMS[id].rect; anchors[id] = new THREE.Vector3(x + w / 2, .1, 6.3);
    const l = document.createElement('div'); l.className = 'lab-label room'; l.dataset.id = id; l.innerHTML = '<div class="ll"><span></span></div>'; labelsEl.appendChild(l);
    l.onclick = () => focus(id);
  });
  // equipment inventory beside the model
  const num = id => (STATIONS[id].star ? '★' : ORDER.indexOf(id) + 1);
  function renderInventory() {
    const L = lang();
    const count = INVENTORY.reduce((a, c) => a + c.items.length, 0);
    invEl.innerHTML = `<div class="inv-head"><span class="mono">${L === 'zh' ? '科研设备' : 'RESEARCH INFRASTRUCTURE'}</span>
      <div class="inv-rooms">${['A104', 'A105'].map(r => `<button class="inv-room" data-id="${r}">${ROOMS[r][L].t}</button>`).join('')}</div></div>` +
      INVENTORY.map(c => `<div class="inv-cat"><h5 class="mono">${c[L]}</h5><ul>${c.items.map(it =>
        `<li><button class="inv-row${STATIONS[it.id].star ? ' star' : ''}" data-id="${it.id}"><b>${num(it.id)}</b><span>${it[L]}</span>${it.n ? `<em>${it.n}</em>` : ''}</button></li>`).join('')}</ul></div>`).join('') +
      `<p class="inv-foot mono">${count} ${L === 'zh' ? '项设备 · 2 间实验室' : 'instruments & facilities · 2 labs'}</p>`;
    invEl.querySelectorAll('[data-id]').forEach(b => {
      b.onclick = () => { if (stage.getBoundingClientRect().top < -40 || stage.getBoundingClientRect().bottom > innerHeight + 40) (window.__lenis ? window.__lenis.scrollTo(stage, { offset: -20 }) : stage.scrollIntoView({ behavior: 'smooth' })); focus(b.dataset.id); };
      b.onmouseenter = () => !TOUCH && hover(b.dataset.id); b.onmouseleave = () => !TOUCH && hover(null);
    });
    markInv();
  }
  function markInv() { invEl.querySelectorAll('[data-id]').forEach(b => b.classList.toggle('on', b.dataset.id === active)); }
  function relabel() {
    const L = lang();
    document.querySelectorAll('.lab-label').forEach(el => el.querySelector('span').textContent = ITEMS[el.dataset.id][L].t);
    renderInventory();
    if (active) fillPanel(active);
  }
  document.addEventListener('langchange', relabel);

  /* ---------- picking & highlight ---------- */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hovered = null, active = null, downAt = null;
  relabel();
  const sel = new THREE.Mesh(new THREE.RingGeometry(.9, .96, 64), new THREE.MeshBasicMaterial({ color: 0xf6e3a1, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  sel.rotation.x = -Math.PI / 2; sel.position.y = .025; world.add(sel);
  function itemAt(e) {
    const b = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.item) o = o.parent;
    return o ? o.userData.item : null;
  }
  function hover(id) {
    if (hovered === id) return;
    hovered = id;
    const on = k => k === id || k === active;
    Object.entries(floors).forEach(([k, f]) => f.material.emissiveIntensity = on(k) ? .18 : 0);
    document.querySelectorAll('.lab-label').forEach(l => l.classList.toggle('on', on(l.dataset.id)));
    const ring = [id, active].find(k => k && STATIONS[k]);
    if (ring) { const a = STATIONS[ring].at; sel.position.x = a[0]; sel.position.z = a[2]; sel.material.opacity = .9; }
    else sel.material.opacity = 0;
    renderer.domElement.style.cursor = id ? 'pointer' : '';
  }
  // hover picking: at most once per frame, and not while dragging the view
  let hoverEv = null;
  if (!TOUCH) renderer.domElement.addEventListener('pointermove', e => {
    if (e.buttons) return;
    if (!hoverEv) requestAnimationFrame(() => { const ev = hoverEv; hoverEv = null; hover(itemAt(ev)); });
    hoverEv = e;
  });
  renderer.domElement.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const id = itemAt(e); if (id) focus(id);
  });

  /* ---------- camera focus tween ---------- */
  let tween = null;
  function flyTo(target, zoom, dir) {
    const off = (dir || cam.position.clone().sub(controls.target)).clone();
    tween = { t0: performance.now(), dur: 1200, fromT: controls.target.clone(), toT: target.clone(), fromZ: cam.zoom, toZ: zoom, fromP: cam.position.clone(), toP: target.clone().add(off) };
  }
  const panel = document.getElementById('labPanel');
  function fillPanel(id) {
    const it = ITEMS[id], R = it[lang()];
    document.getElementById('lpTag').textContent = R.tag;
    document.getElementById('lpTitle').textContent = R.t;
    document.getElementById('lpDesc').textContent = R.d;
    document.getElementById('lpList').innerHTML = R.l.map(x => `<li>${x}</li>`).join('');
    const slot = document.getElementById('lpPhoto');
    slot.innerHTML = '';
    (it.photos || []).forEach(p => {
      const img = new Image(); img.loading = 'lazy'; img.alt = R.t; img.src = `img/lab/${p.includes('.') ? p : p + '.jpg'}`;
      img.onerror = () => img.remove(); slot.appendChild(img);
    });
    panel.scrollTop = 0;
  }
  function focus(id) {
    active = id; hovered = '__'; hover(id);
    fillPanel(id); panel.classList.add('open'); stage.classList.add('panel-open');
    markInv();
    const narrow = stage.clientWidth < 760;
    let c, z;
    if (ROOMS[id]) { const [x, zz, w, d] = ROOMS[id].rect; c = new THREE.Vector3(x + w / 2, 0, zz + d / 2); z = narrow ? 1.5 : 1.55; }
    else { const a = STATIONS[id].at; c = new THREE.Vector3(a[0], .6, a[2]); z = narrow ? 2.6 : 2.9; }
    // keep the subject clear of the panel: panel is on the right (desktop) or bottom (phone)
    const dir = (STATIONS[id] && STATIONS[id].view) ? new THREE.Vector3(...STATIONS[id].view) : HOME.pos.clone().sub(HOME.target);
    const flat = dir.clone().setY(0).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(flat).normalize(), up = flat.clone().negate();
    // phone: bottom sheet covers ~58% → lift the subject into the top third
    if (narrow) c.add(up.multiplyScalar(-(cam.top / z) * .62 / .6)); else c.add(right.multiplyScalar(4.2 / z));
    flyTo(c, z, dir);
  }
  function reset() {
    active = null; hovered = '__'; hover(null);
    panel.classList.remove('open'); stage.classList.remove('panel-open');
    markInv();
    flyTo(HOME.target, 1, HOME.pos.clone().sub(HOME.target));
  }
  document.getElementById('labClose').onclick = reset;
  document.getElementById('labReset').onclick = reset;
  addEventListener('keydown', e => { if (e.key === 'Escape' && active) reset(); });

  /* ---------- resize / loop ---------- */
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight, a = w / h;
    const halfH = Math.max(7.6, 10.4 / a);            // fit the 16 m wide model on narrow screens
    cam.left = -halfH * a; cam.right = halfH * a; cam.top = halfH; cam.bottom = -halfH; cam.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (typeof composer !== 'undefined' && !LITE) composer.setSize(w, h);   // phones never use the effect passes
  }
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, cam));
  const gtao = new GTAOPass(scene, cam, 1, 1);
  gtao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.3, thickness: 1.4, scale: 1.15, samples: TOUCH ? 8 : 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: TOUCH ? 8 : 16 });
  gtao.blendIntensity = .95;
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .35, .5, 2.2);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // dev only (?stillrender): still renders of the model. Set body[data-shot]='{"t":[x,y,z],"d":[x,y,z],"z":3,"w":1600,"h":1100,"name":"x.png"}', then dispatch 'labshot' on document
  if (/[?&]stillrender/.test(location.search)) document.addEventListener('labshot', async () => {
    const o = JSON.parse(document.body.dataset.shot), pr = renderer.getPixelRatio(), cv = renderer.domElement;
    const keep = { p: cam.position.clone(), t: controls.target.clone(), z: cam.zoom, l: cam.left, r: cam.right, tp: cam.top, b: cam.bottom, w: cv.clientWidth, h: cv.clientHeight };
    tween = null;
    { const T0 = new THREE.Vector3(...o.t); controls.target.copy(T0); cam.position.copy(T0.clone().add(new THREE.Vector3(...o.d))); cam.zoom = o.z; cam.updateProjectionMatrix(); }
    await new Promise(r => setTimeout(r, o.wait || 1800));          // let the walls facing the camera fade out
    renderer.setPixelRatio(o.pr || 2); renderer.setSize(o.w, o.h); composer.setPixelRatio && composer.setPixelRatio(o.pr || 2); composer.setSize(o.w, o.h);
    const half = o.half || 7.6, a = o.w / o.h; cam.left = -half * a; cam.right = half * a; cam.top = half; cam.bottom = -half;
    const T = new THREE.Vector3(...o.t); controls.target.copy(T); cam.position.copy(T.clone().add(new THREE.Vector3(...o.d))); cam.zoom = o.z; cam.lookAt(T); cam.updateProjectionMatrix();
    for (let i = 0; i < 6; i++) composer.render();
    const url = cv.toDataURL('image/png');
    document.body.dataset.shotlen = url.length;
    await fetch('/' + o.name, { method: 'POST', body: url });
    renderer.setPixelRatio(pr); composer.setPixelRatio && composer.setPixelRatio(pr); renderer.setSize(keep.w, keep.h); composer.setSize(keep.w, keep.h);
    Object.assign(cam, { left: keep.l, right: keep.r, top: keep.tp, bottom: keep.b, zoom: keep.z }); cam.position.copy(keep.p); controls.target.copy(keep.t); cam.updateProjectionMatrix();
    document.body.dataset.shotdone = o.name;
  });
  if (/[?&]stillrender/.test(location.search)) document.body.dataset.shotready = JSON.stringify({ p: cam.position.toArray(), t: controls.target.toArray(), z: cam.zoom });
  /* ---------- performance: bake the static furniture into a few big meshes ----------
     ~1300 separate meshes meant ~4600 draw calls per frame (main + shadow + AO passes). Every opaque, non-moving mesh
     is merged with the others that share its material into one mesh. The originals stay in place but hidden, so
     clicking (raycasting) still finds the exact instrument; moving parts, instanced meshes, glass and the fading
     walls are left as they are. */
  // the compressed .glb stores positions/normals as quantized integers; transforming those in place would overflow,
  // so convert every attribute to plain floats before baking
  function toFloat(g) {
    Object.keys(g.attributes).forEach(k => {
      const a = g.attributes[k];
      if (a.array instanceof Float32Array && !a.normalized && !a.isInterleavedBufferAttribute) return;
      const s = a.itemSize, arr = new Float32Array(a.count * s), get = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < a.count; i++) for (let c = 0; c < s; c++) arr[i * s + c] = a[get[c]](i);
      g.setAttribute(k, new THREE.BufferAttribute(arr, s));
    });
    return g;
  }
  await scrollIdle();
  (function bakeStatic() {
    world.updateMatrixWorld(true);
    const inv = world.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
    const skip = new Set(); fadeSets.forEach(f => f.meshes.forEach(m => skip.add(m)));
    const buckets = new Map();
    world.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || skip.has(o) || Array.isArray(o.material) || o.material.transparent) return;
      for (let a = o; a; a = a.parent) if (a.userData.dyn || a.visible === false) return;
      const g = o.geometry;
      if (Object.keys(g.morphAttributes || {}).length) return;
      const key = [o.material.uuid, Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize).join(','), !!g.index, o.castShadow, o.receiveShadow].join('|');
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    });
    buckets.forEach(list => {
      if (list.length < 2) return;
      const geos = list.map(o => { const g = toFloat(o.geometry.clone()); g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); return g; });
      const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
      if (!merged) return;
      const mm = new THREE.Mesh(merged, list[0].material);
      mm.castShadow = list[0].castShadow; mm.receiveShadow = list[0].receiveShadow; mm.matrixAutoUpdate = false;
      world.add(mm);
      list.forEach(o => { o.visible = false; o.matrixAutoUpdate = false; });
    });
  })();

  let perf = { n: 0, t: 0, done: false };
  // phones: ignore height-only resizes (the URL bar showing/hiding while scrolling) — resizing the canvas is costly
  let lastW = 0;
  addEventListener('resize', () => { if (TOUCH && Math.abs(stage.clientWidth - lastW) < 2) return; lastW = stage.clientWidth; resize(); });
  resize(); lastW = stage.clientWidth;
  // compile every shader up front (in parallel where the browser allows) instead of stalling on the first frames
  try { await scrollIdle(); await renderer.compileAsync(scene, cam); } catch (e) { /* older browsers compile on first draw */ }
  world.position.y = -5; world.scale.setScalar(.92);
  const intro0 = performance.now();

  const v = new THREE.Vector3();
  let visible = true;
  new IntersectionObserver(es => visible = es[0].isIntersecting).observe(stage);
  const labelEls = [...document.querySelectorAll('.lab-label')];
  let dragging = false, SW = stage.clientWidth, SH = stage.clientHeight;
  addEventListener('resize', () => { SW = stage.clientWidth; SH = stage.clientHeight; });
  controls.addEventListener('start', () => dragging = true); controls.addEventListener('end', () => dragging = false);
  // colour skin: gold trim on black, or green trim on a light mint backdrop
  function applySkin() {
    const mint = document.documentElement.dataset.skin === 'mint';
    paintBg(mint);
    scene.backgroundIntensity = mint ? 1.3 : 1;
    const gm = [GOLD]; world.traverse(o => { if (o.material && o.material !== GOLD && o.material.userData.skinGold) gm.push(o.material); });   // fading walls use clones
    gm.forEach(m => { m.color.set(mint ? 0x5bb98c : 0xe0b84a); m.emissive.set(mint ? 0x1f6e4c : 0x6b4c10); m.metalness = mint ? .3 : 1; m.roughness = mint ? .45 : .25; });
    TRIM.color.set(mint ? 0x3a9f74 : 0xd4af37); TRIM.metalness = mint ? .3 : 1; TRIM.roughness = mint ? .4 : .3;
  }
  applySkin(); document.addEventListener('skinchange', applySkin);
  // motion-aware rendering: while the view moves, skip the expensive ambient-occlusion pass and run at full frame rate;
  // once it has been still for a moment the AO fades back in and the (tiny) ambient animations tick at ~20 fps
  const lastPos = new THREE.Vector3(), lastTgt = new THREE.Vector3();
  let lastZoom = 0, stillSince = 0, aoMix = 0, lastDraw = 0, aoOK = true, dirty = true;
  const kick = () => { dirty = true; };
  renderer.domElement.addEventListener('pointermove', kick);
  document.addEventListener('skinchange', kick);
  function loop(t) {
    requestAnimationFrame(loop);
    if (!visible) return;
    // the page is scrolling (wheel via Lenis, or a finger swipe on a phone): keep the last frame, let the scroll have the GPU
    if (((window.__lenis && window.__lenis.isScrolling) || performance.now() - lastScroll < 160) && !tween && !dragging && t - intro0 > 1800) { dirty = true; return; }
    const ip = Math.min(1, (t - intro0) / 1700), ie = 1 - Math.pow(1 - ip, 3);
    world.position.y = -5 * (1 - ie); world.scale.setScalar(.92 + .08 * ie);
    if (ip < 1 || !perf.shadowDone) { renderer.shadowMap.needsUpdate = true; if (ip >= 1) perf.shadowDone = true; }
    if (tween) {
      const p = Math.min(1, (t - tween.t0) / tween.dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      controls.target.lerpVectors(tween.fromT, tween.toT, e);
      cam.position.lerpVectors(tween.fromP, tween.toP, e);
      cam.zoom = tween.fromZ + (tween.toZ - tween.fromZ) * e; cam.updateProjectionMatrix();
      if (p >= 1) tween = null;
    }
    controls.update();
    const moving = ip < 1 || !!tween || dragging || cam.position.distanceToSquared(lastPos) > 1e-7 || controls.target.distanceToSquared(lastTgt) > 1e-7 || Math.abs(cam.zoom - lastZoom) > 1e-5;
    lastPos.copy(cam.position); lastTgt.copy(controls.target); lastZoom = cam.zoom;
    if (moving) { stillSince = t; aoMix = 0; }
    const settled = t - stillSince > 180;
    // when settled and the AO has fully faded in, only redraw ~20x a second (ambient animations) unless something changed
    if (!moving && settled && (aoMix >= 1 || LITE) && !dirty && t - lastDraw < (LITE ? 100 : 50)) return;
    dirty = false; lastDraw = t;
    anim.forEach(f => f(t));
    v.copy(cam.position).sub(controls.target).setY(0).normalize();
    fadeSets.forEach(f => {
      const want = v.dot(f.n) > .3 ? .12 : 1;
      if (Math.abs(f.k - want) > .01) {
        const wasSolid = f.k > .9;
        f.k += (want - f.k) * .15;
        f.meshes.forEach(m => { m.material.opacity = m.userData.op0 * f.k; m.material.depthWrite = f.k > .9; m.castShadow = f.k > .9; });
        if (wasSolid !== f.k > .9) renderer.shadowMap.needsUpdate = true;
      }
    });
    if (LITE) renderer.render(scene, cam);   // phones: no ambient-occlusion / bloom passes — one plain, fast draw
    else {
      if (settled && aoOK) { aoMix = Math.min(1, aoMix + .12); gtao.enabled = true; gtao.blendIntensity = .95 * aoMix * aoMix; }
      else gtao.enabled = false;
      bloom.enabled = settled;   // the soft glow is also skipped while moving (it only touches a few lit parts)
      composer.render();
    }
    // performance guard: if frames while moving stay slow (measured as the real frame interval), drop to a lower resolution
    if (!perf.done && ip >= 1) {
      const dt = perf.prev ? t - perf.prev : 0; perf.prev = t;
      if (moving && dt > 0 && dt < 250) { perf.t += dt; perf.n++; }
      if (perf.n === 40) {
        perf.done = true;
        if (perf.t / perf.n > 22 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); composer.setPixelRatio(1); resize(); renderer.shadowMap.needsUpdate = true; }
        else if (LITE && perf.t / perf.n > 26) { sun.shadow.radius = 1; renderer.shadowMap.type = THREE.BasicShadowMap; scene.traverse(o => o.material && (o.material.needsUpdate = true)); renderer.shadowMap.needsUpdate = true; }   // still slow: cheapest shadows
      }
    }
    const w = SW, h = SH;
    labelEls.forEach(l => {
      const id = l.dataset.id;
      v.copy(anchors[id]); v.y += world.position.y; v.project(cam);
      l.style.transform = `translate3d(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px,0)`;
      const dim = active && active !== id && !(ROOMS[active] && STATIONS[id] && STATIONS[id].room === active);
      l.style.opacity = dim ? .25 : 1;
    });
  }
  requestAnimationFrame(loop);
  document.getElementById('labLoading').style.opacity = 0;
  // first visit on a phone: pulse the star label
  setTimeout(() => document.querySelector('.lab-label.star')?.classList.add('hint'), 1800);
}
