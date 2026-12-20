/* snake.js — 古诗贪吃蛇（io 大作战玩法 × 古诗接句）
   参考 2026 仍霸榜的《贪吃蛇大作战》核心：摇杆走位、吃光点变长、蛇头撞身即亡、加速耗身长、蛇身围杀爆一地光点、排行榜、无尽/限时。
   古诗玩法：金色光球 = 当前这首诗的「下一个字」，吃对 +身长 +墨点；吃错字变短一点；整首背完换下一首。
   纯 Canvas 2D、零依赖、不联网；单局 1–3 分钟。 */
(function () {
  'use strict';
  const U = (window.XJ && window.XJ.U) || null;
  const $ = function (id) { return document.getElementById(id); };
  const sfx = U ? U.sfx : { ok: function () {}, bad: function () {}, tap: function () {}, chime: function () {}, meow: function () {} };

  /* ---------- 常量 ---------- */
  const W = 2200, H = 2200;              // 世界大小（上下左右穿墙相连）
  const SEG = 9;                         // 蛇身每一节间距（世界 px）
  const BODY_R = 11, HEAD_R = 12;
  const BOOST_MIN_LEN = 90;              // 至少 10 节才能加速
  const PLAYER_START = 100;
  const DOT_TARGET = 170, DECOY_TARGET = 32, BOT_COUNT = 6;
  const TIMED_SECONDS = 90;
  const SAVE_KEY = 'miaoxingren_snake_v1';
  const MAIN_KEY = 'miaoxingren_save_v1';

  /* ---------- 诗库（与闯关一致的 77 首课内诗） ---------- */
  const POEMS = [
    { title: '静夜思', author: '唐 · 李白', lines: ['床前明月光', '疑是地上霜', '举头望明月', '低头思故乡'] },
    { title: '春晓', author: '唐 · 孟浩然', lines: ['春眠不觉晓', '处处闻啼鸟', '夜来风雨声', '花落知多少'] },
    { title: '咏鹅', author: '唐 · 骆宾王', lines: ['鹅鹅鹅', '曲项向天歌', '白毛浮绿水', '红掌拨清波'] },
    { title: '登鹳雀楼', author: '唐 · 王之涣', lines: ['白日依山尽', '黄河入海流', '欲穷千里目', '更上一层楼'] },
    { title: '悯农', author: '唐 · 李绅', lines: ['锄禾日当午', '汗滴禾下土', '谁知盘中餐', '粒粒皆辛苦'] },
    { title: '山行', author: '唐 · 杜牧', lines: ['远上寒山石径斜', '白云生处有人家', '停车坐爱枫林晚', '霜叶红于二月花'] },
    { title: '村居', author: '清 · 高鼎', lines: ['草长莺飞二月天', '拂堤杨柳醉春烟', '儿童散学归来早', '忙趁东风放纸鸢'] },
    { title: '所见', author: '清 · 袁枚', lines: ['牧童骑黄牛', '歌声振林樾', '意欲捕鸣蝉', '忽然闭口立'] },
    { title: '小池', author: '宋 · 杨万里', lines: ['泉眼无声惜细流', '树阴照水爱晴柔', '小荷才露尖尖角', '早有蜻蜓立上头'] },
    { title: '画', author: '唐 · 王维', lines: ['远看山有色', '近听水无声', '春去花还在', '人来鸟不惊'] },
    { title: '梅花', author: '宋 · 王安石', lines: ['墙角数枝梅', '凌寒独自开', '遥知不是雪', '为有暗香来'] },
    { title: '江雪', author: '唐 · 柳宗元', lines: ['千山鸟飞绝', '万径人踪灭', '孤舟蓑笠翁', '独钓寒江雪'] },
    { title: '寻隐者不遇', author: '唐 · 贾岛', lines: ['松下问童子', '言师采药去', '只在此山中', '云深不知处'] },
    { title: '赠汪伦', author: '唐 · 李白', lines: ['李白乘舟将欲行', '忽闻岸上踏歌声', '桃花潭水深千尺', '不及汪伦送我情'] },
    { title: '望庐山瀑布', author: '唐 · 李白', lines: ['日照香炉生紫烟', '遥看瀑布挂前川', '飞流直下三千尺', '疑是银河落九天'] },
    { title: '绝句', author: '唐 · 杜甫', lines: ['两个黄鹂鸣翠柳', '一行白鹭上青天', '窗含西岭千秋雪', '门泊东吴万里船'] },
    { title: '早发白帝城', author: '唐 · 李白', lines: ['朝辞白帝彩云间', '千里江陵一日还', '两岸猿声啼不住', '轻舟已过万重山'] },
    { title: '望天门山', author: '唐 · 李白', lines: ['天门中断楚江开', '碧水东流至此回', '两岸青山相对出', '孤帆一片日边来'] },
    { title: '饮湖上初晴后雨', author: '宋 · 苏轼', lines: ['水光潋滟晴方好', '山色空蒙雨亦奇', '欲把西湖比西子', '淡妆浓抹总相宜'] },
    { title: '池上', author: '唐 · 白居易', lines: ['小娃撑小艇', '偷采白莲回', '不解藏踪迹', '浮萍一道开'] },
    { title: '回乡偶书', author: '唐 · 贺知章', lines: ['少小离家老大回', '乡音无改鬓毛衰', '儿童相见不相识', '笑问客从何处来'] },
    { title: '咏柳', author: '唐 · 贺知章', lines: ['碧玉妆成一树高', '万条垂下绿丝绦', '不知细叶谁裁出', '二月春风似剪刀'] },
    { title: '晓出净慈寺送林子方', author: '宋 · 杨万里', lines: ['毕竟西湖六月中', '风光不与四时同', '接天莲叶无穷碧', '映日荷花别样红'] },
    { title: '宿新市徐公店', author: '宋 · 杨万里', lines: ['篱落疏疏一径深', '树头新绿未成阴', '儿童急走追黄蝶', '飞入菜花无处寻'] },
    { title: '敕勒歌', author: '北朝民歌', lines: ['敕勒川', '阴山下', '天似穹庐', '笼盖四野'] },
    { title: '风', author: '唐 · 李峤', lines: ['解落三秋叶', '能开二月花', '过江千尺浪', '入竹万竿斜'] },
    { title: '蜂', author: '唐 · 罗隐', lines: ['不论平地与山尖', '无限风光尽被占', '采得百花成蜜后', '为谁辛苦为谁甜'] },
    { title: '元日', author: '宋 · 王安石', lines: ['爆竹声中一岁除', '春风送暖入屠苏', '千门万户曈曈日', '总把新桃换旧符'] },
    { title: '清明', author: '唐 · 杜牧', lines: ['清明时节雨纷纷', '路上行人欲断魂', '借问酒家何处有', '牧童遥指杏花村'] },
    { title: '九月九日忆山东兄弟', author: '唐 · 王维', lines: ['独在异乡为异客', '每逢佳节倍思亲', '遥知兄弟登高处', '遍插茱萸少一人'] },
    { title: '望洞庭', author: '唐 · 刘禹锡', lines: ['湖光秋月两相和', '潭面无风镜未磨', '遥望洞庭山水翠', '白银盘里一青螺'] },
    { title: '乐游原', author: '唐 · 李商隐', lines: ['向晚意不适', '驱车登古原', '夕阳无限好', '只是近黄昏'] },
    { title: '题西林壁', author: '宋 · 苏轼', lines: ['横看成岭侧成峰', '远近高低各不同', '不识庐山真面目', '只缘身在此山中'] },
    { title: '泊船瓜洲', author: '宋 · 王安石', lines: ['京口瓜洲一水间', '钟山只隔数重山', '春风又绿江南岸', '明月何时照我还'] },
    { title: '游园不值', author: '宋 · 叶绍翁', lines: ['应怜屐齿印苍苔', '小扣柴扉久不开', '春色满园关不住', '一枝红杏出墙来'] },
    { title: '长歌行', author: '汉乐府', lines: ['青青园中葵', '朝露待日晞', '阳春布德泽', '万物生光辉', '常恐秋节至', '焜黄华叶衰', '百川东到海', '何时复西归', '少壮不努力', '老大徒伤悲'] },
    { title: '凉州词·黄河远上', author: '唐 · 王之涣', lines: ['黄河远上白云间', '一片孤城万仞山', '羌笛何须怨杨柳', '春风不度玉门关'] },
    { title: '凉州词·葡萄美酒', author: '唐 · 王翰', lines: ['葡萄美酒夜光杯', '欲饮琵琶马上催', '醉卧沙场君莫笑', '古来征战几人回'] },
    { title: '出塞', author: '唐 · 王昌龄', lines: ['秦时明月汉时关', '万里长征人未还', '但使龙城飞将在', '不教胡马度阴山'] },
    { title: '芙蓉楼送辛渐', author: '唐 · 王昌龄', lines: ['寒雨连江夜入吴', '平明送客楚山孤', '洛阳亲友如相问', '一片冰心在玉壶'] },
    { title: '鹿柴', author: '唐 · 王维', lines: ['空山不见人', '但闻人语响', '返景入深林', '复照青苔上'] },
    { title: '送元二使安西', author: '唐 · 王维', lines: ['渭城朝雨浥轻尘', '客舍青青柳色新', '劝君更尽一杯酒', '西出阳关无故人'] },
    { title: '古朗月行', author: '唐 · 李白', lines: ['小时不识月', '呼作白玉盘', '又疑瑶台镜', '飞在青云端'] },
    { title: '黄鹤楼送孟浩然之广陵', author: '唐 · 李白', lines: ['故人西辞黄鹤楼', '烟花三月下扬州', '孤帆远影碧空尽', '唯见长江天际流'] },
    { title: '别董大', author: '唐 · 高适', lines: ['千里黄云白日曛', '北风吹雁雪纷纷', '莫愁前路无知己', '天下谁人不识君'] },
    { title: '春夜喜雨', author: '唐 · 杜甫', lines: ['好雨知时节', '当春乃发生', '随风潜入夜', '润物细无声', '野径云俱黑', '江船火独明', '晓看红湿处', '花重锦官城'] },
    { title: '绝句·迟日江山丽', author: '唐 · 杜甫', lines: ['迟日江山丽', '春风花草香', '泥融飞燕子', '沙暖睡鸳鸯'] },
    { title: '江畔独步寻花', author: '唐 · 杜甫', lines: ['黄师塔前江水东', '春光懒困倚微风', '桃花一簇开无主', '可爱深红爱浅红'] },
    { title: '枫桥夜泊', author: '唐 · 张继', lines: ['月落乌啼霜满天', '江枫渔火对愁眠', '姑苏城外寒山寺', '夜半钟声到客船'] },
    { title: '滁州西涧', author: '唐 · 韦应物', lines: ['独怜幽草涧边生', '上有黄鹂深树鸣', '春潮带雨晚来急', '野渡无人舟自横'] },
    { title: '游子吟', author: '唐 · 孟郊', lines: ['慈母手中线', '游子身上衣', '临行密密缝', '意恐迟迟归', '谁言寸草心', '报得三春晖'] },
    { title: '早春呈水部张十八员外', author: '唐 · 韩愈', lines: ['天街小雨润如酥', '草色遥看近却无', '最是一年春好处', '绝胜烟柳满皇都'] },
    { title: '渔歌子', author: '唐 · 张志和', lines: ['西塞山前白鹭飞', '桃花流水鳜鱼肥', '青箬笠绿蓑衣', '斜风细雨不须归'] },
    { title: '塞下曲', author: '唐 · 卢纶', lines: ['月黑雁飞高', '单于夜遁逃', '欲将轻骑逐', '大雪满弓刀'] },
    { title: '浪淘沙', author: '唐 · 刘禹锡', lines: ['九曲黄河万里沙', '浪淘风簸自天涯', '如今直上银河去', '同到牵牛织女家'] },
    { title: '赋得古原草送别', author: '唐 · 白居易', lines: ['离离原上草', '一岁一枯荣', '野火烧不尽', '春风吹又生'] },
    { title: '小儿垂钓', author: '唐 · 胡令能', lines: ['蓬头稚子学垂纶', '侧坐莓苔草映身', '路人借问遥招手', '怕得鱼惊不应人'] },
    { title: '悯农·春种一粒粟', author: '唐 · 李绅', lines: ['春种一粒粟', '秋收万颗子', '四海无闲田', '农夫犹饿死'] },
    { title: '江南春', author: '唐 · 杜牧', lines: ['千里莺啼绿映红', '水村山郭酒旗风', '南朝四百八十寺', '多少楼台烟雨中'] },
    { title: '江上渔者', author: '宋 · 范仲淹', lines: ['江上往来人', '但爱鲈鱼美', '君看一叶舟', '出没风波里'] },
    { title: '书湖阴先生壁', author: '宋 · 王安石', lines: ['茅檐长扫净无苔', '花木成畦手自栽', '一水护田将绿绕', '两山排闼送青来'] },
    { title: '六月二十七日望湖楼醉书', author: '宋 · 苏轼', lines: ['黑云翻墨未遮山', '白雨跳珠乱入船', '卷地风来忽吹散', '望湖楼下水如天'] },
    { title: '惠崇春江晚景', author: '宋 · 苏轼', lines: ['竹外桃花三两枝', '春江水暖鸭先知', '蒌蒿满地芦芽短', '正是河豚欲上时'] },
    { title: '夏日绝句', author: '宋 · 李清照', lines: ['生当作人杰', '死亦为鬼雄', '至今思项羽', '不肯过江东'] },
    { title: '三衢道中', author: '宋 · 曾几', lines: ['梅子黄时日日晴', '小溪泛尽却山行', '绿阴不减来时路', '添得黄鹂四五声'] },
    { title: '示儿', author: '宋 · 陆游', lines: ['死去元知万事空', '但悲不见九州同', '王师北定中原日', '家祭无忘告乃翁'] },
    { title: '秋夜将晓出篱门迎凉有感', author: '宋 · 陆游', lines: ['三万里河东入海', '五千仞岳上摩天', '遗民泪尽胡尘里', '南望王师又一年'] },
    { title: '四时田园杂兴·其三十一', author: '宋 · 范成大', lines: ['昼出耘田夜绩麻', '村庄儿女各当家', '童孙未解供耕织', '也傍桑阴学种瓜'] },
    { title: '四时田园杂兴·其二十五', author: '宋 · 范成大', lines: ['梅子金黄杏子肥', '麦花雪白菜花稀', '日长篱落无人过', '惟有蜻蜓蛱蝶飞'] },
    { title: '春日', author: '宋 · 朱熹', lines: ['胜日寻芳泗水滨', '无边光景一时新', '等闲识得东风面', '万紫千红总是春'] },
    { title: '观书有感', author: '宋 · 朱熹', lines: ['半亩方塘一鉴开', '天光云影共徘徊', '问渠那得清如许', '为有源头活水来'] },
    { title: '题临安邸', author: '宋 · 林升', lines: ['山外青山楼外楼', '西湖歌舞几时休', '暖风熏得游人醉', '直把杭州作汴州'] },
    { title: '乡村四月', author: '宋 · 翁卷', lines: ['绿遍山原白满川', '子规声里雨如烟', '乡村四月闲人少', '才了蚕桑又插田'] },
    { title: '墨梅', author: '元 · 王冕', lines: ['我家洗砚池头树', '朵朵花开淡墨痕', '不要人夸好颜色', '只留清气满乾坤'] },
    { title: '石灰吟', author: '明 · 于谦', lines: ['千锤万凿出深山', '烈火焚烧若等闲', '粉骨碎身浑不怕', '要留清白在人间'] },
    { title: '竹石', author: '清 · 郑燮', lines: ['咬定青山不放松', '立根原在破岩中', '千磨万击还坚劲', '任尔东西南北风'] },
    { title: '己亥杂诗', author: '清 · 龚自珍', lines: ['九州生气恃风雷', '万马齐喑究可哀', '我劝天公重抖擞', '不拘一格降人才'] }
  ];
  POEMS.forEach(function (p) {
    p.chars = p.lines.join('').split('');
    p.lineEnds = []; p.lineOf = [];
    let n = 0;
    p.lines.forEach(function (ln, li) { for (let i = 0; i < ln.length; i++) p.lineOf.push(li); n += ln.length; p.lineEnds.push(n); });
  });
  const ALL_CHARS = Array.from(new Set(POEMS.map(function (p) { return p.chars.join(''); }).join('').split('')));
  function curPoem() { return POEMS[S.poemIdx]; }

  /* ---------- 配色 ---------- */
  const PLAYER_COL = { body: '#ff7fa3', dark: '#e0568a', light: '#ffd0e0', glow: 'rgba(255,127,163,.38)' };
  const BOT_POOL = [
    { name: '小书童', body: '#7fdcc4', dark: '#45b59c', light: '#d6f8ef', glow: 'rgba(127,220,196,.4)' },
    { name: '墨点点', body: '#8fb8ff', dark: '#5c8fe8', light: '#dbe8ff', glow: 'rgba(143,184,255,.4)' },
    { name: '竹简蛇', body: '#bfe07a', dark: '#8bb347', light: '#eef8d2', glow: 'rgba(191,224,122,.4)' },
    { name: '元宝蛇', body: '#ffc857', dark: '#dd9a22', light: '#fff0c4', glow: 'rgba(255,200,87,.4)' },
    { name: '桃花蛇', body: '#c9a6ff', dark: '#9c76e6', light: '#efe3ff', glow: 'rgba(201,166,255,.4)' },
    { name: '糖葫芦', body: '#ff9270', dark: '#e0654a', light: '#ffe0d6', glow: 'rgba(255,146,112,.4)' },
    { name: '青团蛇', body: '#6fd3a6', dark: '#3fae7e', light: '#d4f6e8', glow: 'rgba(111,211,166,.4)' },
    { name: '汤圆蛇', body: '#ffa8c8', dark: '#e2709a', light: '#ffe0ec', glow: 'rgba(255,168,200,.4)' }
  ];
  const DOT_COLORS = [
    { c: '#ffd166', g: 'rgba(255,209,102,.35)' }, { c: '#8fd6ff', g: 'rgba(143,214,255,.35)' },
    { c: '#b9e8c9', g: 'rgba(185,232,201,.4)' }, { c: '#ffb3d1', g: 'rgba(255,179,209,.4)' },
    { c: '#d8c4ff', g: 'rgba(216,196,255,.4)' }, { c: '#ffe08a', g: 'rgba(255,224,138,.4)' },
    { c: '#a8e6e0', g: 'rgba(168,230,224,.4)' }
  ];

  /* ---------- 工具 ---------- */
  function wrapD(d, M) { d = (d + M / 2) % M; if (d < 0) d += M; return d - M / 2; }
  function dist2(ax, ay, bx, by) { const dx = wrapD(ax - bx, W), dy = wrapD(ay - by, H); return dx * dx + dy * dy; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------- 存档 ---------- */
  function defaultSnakeSave() { return { best: 0, bestLen: 0, timedBest: 0, runs: 0, poemsTotal: 0 }; }
  let snakeSave = defaultSnakeSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s === 'object') {
        const d = defaultSnakeSave();
        d.best = Math.max(0, parseInt(s.best, 10) || 0);
        d.bestLen = Math.max(0, parseInt(s.bestLen, 10) || 0);
        d.timedBest = Math.max(0, parseInt(s.timedBest, 10) || 0);
        d.runs = Math.max(0, parseInt(s.runs, 10) || 0);
        d.poemsTotal = Math.max(0, parseInt(s.poemsTotal, 10) || 0);
        snakeSave = d;
      }
    }
  } catch (e) {}
  function saveSnakeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(snakeSave)); } catch (e) {} }
  function bankInk(n) {
    if (!n || n <= 0) return 0;
    try {
      const raw = localStorage.getItem(MAIN_KEY);
      let sv = raw ? JSON.parse(raw) : null;
      if (!sv || typeof sv !== 'object') sv = { ink: 0, cleared: 1, poems: {}, pets: {}, showOutfit: '' };
      sv.ink = Math.max(0, parseInt(sv.ink, 10) || 0) + n;
      localStorage.setItem(MAIN_KEY, JSON.stringify(sv));
      return n;
    } catch (e) { return 0; }
  }
  // P1-5：赚到墨点实时增量入账（拿到一点存一点），中途暂停/返回/关页都不丢、也不会重复入账
  function gainInk(n) {
    if (!n || n <= 0) return;
    S.ink += n;
    const got = bankInk(n);
    if (got > 0) S.bankedAmt = (S.bankedAmt || 0) + got;
  }
  function bankRestOfRun() {
    if (S.banked) return S.bankedAmt || 0;
    const rest = Math.max(0, S.ink - (S.bankedAmt || 0));
    if (rest > 0) {
      const got = bankInk(rest);
      if (got > 0) S.bankedAmt = (S.bankedAmt || 0) + got;
    }
    S.banked = true;
    return S.bankedAmt || 0;
  }

  /* ---------- DOM ---------- */
  const phone = $('phone');
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const elHud = $('hud'), elPoem = $('poemCard'), elLb = $('lb'), elBanner = $('banner'), elTip = $('snTip');
  const elInk = $('stInk'), elLen = $('stLen'), elLines = $('stLines'), elRank = $('stRank'), elTime = $('stTime');
  const elJoy = $('joy'), elKnob = $('joyKnob'), elBoost = $('btnBoost'), elHint = $('hint');
  const ovStart = $('ovStart'), ovPause = $('ovPause'), ovRevive = $('ovRevive'), ovResult = $('ovResult');

  /* ---------- 状态 ---------- */
  const S = {
    mode: 'endless', running: false, paused: false, over: false, ended: false, banked: false, bankedAmt: 0,
    t: 0, dt: 0, frame: 0, elapsed: 0, timeLeft: TIMED_SECONDS,
    player: null, bots: [], dots: [], decoys: [], orbs: [], particles: [], floats: [],
    target: null, poemIdx: 0, charIdx: 0, linesDone: 0, poemsDone: 0, charsDone: 0,
    ink: 0, kills: 0, bestLen: 92, revives: 1, protect: 0, shake: 0,
    botDeaths: 0, aiIntercepts: 0, aiBoosts: 0, botDeathLog: [],
    input: { active: false, angle: -Math.PI / 2, boost: false },
    cam: { x: W / 2, y: H / 2, zoom: 0.78 },
    botSeq: 1
  };
  let viewW = 390, viewH = 844, dpr = 1;
  let bannerTimer = 0, tipTimer = 0, hintFaded = false, lbTimer = 0, hudT = 0;
  const hudCache = { ink: -1, len: -1, lines: -1, rank: '', time: '', poemSig: '' };

  /* =========================================================
     Canvas 尺寸
     ========================================================= */
  function resize() {
    viewW = phone.clientWidth || 390;
    viewH = phone.clientHeight || 844;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!S.cam.zoom || !S.zoomInit) { S.cam.zoom = viewW / 500; S.zoomInit = true; }
    render();
  }
  window.addEventListener('resize', resize);

  /* =========================================================
     实体：蛇 / 光点 / 字球 / 掉落光点
     ========================================================= */
  function makeSnake(o) {
    const s = {
      id: o.id, name: o.name, isPlayer: !!o.isPlayer, col: o.col,
      x: o.x, y: o.y, px: o.x, py: o.y, angle: o.angle, wantAngle: o.angle,
      baseSpeed: o.baseSpeed || 150, speed: 0, boosting: false, boostOn: false, boostAcc: 0,
      len: o.len, path: [{ x: o.x, y: o.y }], pathLen: 0, segs: [],
      alive: true, respawnAt: 0, kills: 0, protect: o.protect || 0,
      wrongFlash: 0, cutUntil: 0,
      ai: o.isPlayer ? null : { think: 0, interceptCd: rnd(1, 3), boostUntil: 0, cutUntil: 0, boostCd: rnd(0.5, 2), cutLead: 110, mode: 'roam', clear: 0, seed: Math.random() * 10 }
    };
    // 预铺一段直身子在身后
    const bx = Math.cos(s.angle), by = Math.sin(s.angle);
    const total = s.len + 12;
    let d = 0;
    for (let i = 0; i < 40 && d < total; i++) {
      d += 6;
      s.path.push({ x: o.x - bx * d, y: o.y - by * d });
      s.pathLen = d;
    }
    s.segs = computeSegs(s);
    return s;
  }

  function computeSegs(s) {
    const want = Math.max(2, Math.floor(s.len / SEG) + 1);
    const out = [{ x: s.path[0].x, y: s.path[0].y }];
    let i = 1, need = SEG, cx = s.path[0].x, cy = s.path[0].y;
    while (i < s.path.length && out.length < want) {
      const nx = s.path[i].x, ny = s.path[i].y;
      let segLen = Math.hypot(nx - cx, ny - cy);
      if (segLen <= 0.0001) { i++; continue; }
      while (segLen >= need && out.length < want) {
        const t = need / segLen;
        cx = cx + (nx - cx) * t; cy = cy + (ny - cy) * t;
        out.push({ x: cx, y: cy });
        segLen = Math.hypot(nx - cx, ny - cy);
        need = SEG;
      }
      need -= segLen;
      cx = nx; cy = ny; i++;
    }
    while (out.length < want) out.push({ x: cx, y: cy });
    return out;
  }

  function trimPath(s) {
    const keep = s.len + 10;
    while (s.path.length > 2) {
      const a = s.path[s.path.length - 1], b = s.path[s.path.length - 2];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (s.pathLen - d >= keep) { s.pathLen -= d; s.path.pop(); } else break;
    }
  }

  function stepSnake(s, dt) {
    if (!s.alive) return;
    // 转向
    let da = s.wantAngle - s.angle;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const segs = s.len / SEG;
    const canBoost = s.boostOn && s.len > BOOST_MIN_LEN;
    s.boosting = canBoost;
    const turnRate = (canBoost ? 3.3 : 4.5) * Math.max(0.70, 1 - segs * 0.0020);
    const mt = turnRate * dt;
    s.angle += clamp(da, -mt, mt);
    // 速度 & 位移
    const sp = s.baseSpeed * (canBoost ? 1.72 : 1);
    s.speed = sp;
    const step = sp * dt;
    const nx = s.path[0].x + Math.cos(s.angle) * step;
    const ny = s.path[0].y + Math.sin(s.angle) * step;
    s.x = nx; s.y = ny;
    s.path.unshift({ x: nx, y: ny });
    s.pathLen += step;
    // 加速消耗身长：每 30px 掉 1 小段
    if (canBoost) {
      s.boostAcc += step;
      if (s.boostAcc >= 30 && s.len > BOOST_MIN_LEN + 6) {
        s.boostAcc = 0;
        s.len = Math.max(BOOST_MIN_LEN, s.len - SEG * 0.8);
        const tail = s.path[s.path.length - 1];
        S.orbs.push({ x: tail.x + rnd(-4, 4), y: tail.y + rnd(-4, 4), r: 5.5, val: 4, ink: 1, color: s.col.light, born: S.t });
        if (S.orbs.length > 180) S.orbs.shift();
        if (s.isPlayer) spark(tail.x, tail.y, s.col.body, 1);
      }
    } else s.boostAcc = 0;
    trimPath(s);
  }

  function newDot(x, y) {
    x = x == null ? Math.random() * W : x; y = y == null ? Math.random() * H : y;
    const c = pick(DOT_COLORS);
    const big = Math.random() < 0.12;
    return { x: x, y: y, sw: big ? 8.2 : 5.2, val: big ? 9 : 3.5, ink: big ? 6 : 2, color: c.c, glow: c.g, ph: Math.random() * 6.28, big: big };
  }

  function randomDecoyChar() {
    const t = S.target ? S.target.ch : '';
    const pool = ALL_CHARS.filter(function (c) { return c !== t; });
    return pick(pool);
  }
  function newDecoy() {
    const pl = S.player;
    let x, y;
    for (let k = 0; k < 8; k++) {
      x = Math.random() * W; y = Math.random() * H;
      if (pl && dist2(x, y, pl.x, pl.y) < 150 * 150) continue;
      if (S.target && dist2(x, y, S.target.x, S.target.y) < 95 * 95) continue;
      break;
    }
    return { x: x, y: y, ch: randomDecoyChar(), r: 15, ph: Math.random() * 6.28 };
  }
  function fixDecoys() {
    if (!S.target) return;
    for (let i = 0; i < S.decoys.length; i++) {
      if (S.decoys[i].ch === S.target.ch) S.decoys[i].ch = randomDecoyChar();
    }
  }

  function spawnTarget(initial) {
    const p = curPoem();
    const ch = p.chars[S.charIdx];
    if (!ch) { S.target = null; return; }
    const pl = S.player;
    let x = 0, y = 0;
    for (let k = 0; k < 12; k++) {
      const a = pl.angle + rnd(-1.15, 1.15);
      const d = initial ? rnd(150, 235) : rnd(250, 420);
      x = pl.x + Math.cos(a) * d; y = pl.y + Math.sin(a) * d;
      // 别落在蛇身上
      let bad = false;
      const all = [S.player].concat(S.bots);
      for (let si = 0; si < all.length && !bad; si++) {
        const s = all[si]; if (!s.alive) continue;
        for (let j = 0; j < s.segs.length; j += 3) {
          if (dist2(x, y, s.segs[j].x, s.segs[j].y) < 46 * 46) { bad = true; break; }
        }
      }
      if (!bad) break;
    }
    // 把挨得太近的杂字挪走
    for (let i = 0; i < S.decoys.length; i++) {
      const d = S.decoys[i];
      if (dist2(d.x, d.y, x, y) < 82 * 82) { S.decoys[i] = newDecoy(); }
    }
    S.target = { x: x, y: y, ch: ch, born: S.t };
    fixDecoys();
  }

  /* =========================================================
     开局 / 重置
     ========================================================= */
  function initWorld() {
    S.t = 0; S.elapsed = 0; S.timeLeft = TIMED_SECONDS; S.frame = 0;
    S.dots = []; S.decoys = []; S.orbs = []; S.particles = []; S.floats = [];
    S.target = null; S.poemIdx = 0; S.charIdx = 0; S.linesDone = 0; S.poemsDone = 0; S.charsDone = 0;
    S.ink = 0; S.kills = 0; S.bestLen = PLAYER_START; S.revives = 1; S.protect = 3.0; S.shake = 0; S.botSeq = 1;
    S.botDeaths = 0; S.aiIntercepts = 0; S.aiBoosts = 0; S.botDeathLog = [];
    S.botSeq = 1;
    const cx = W / 2, cy = H / 2;
    S.player = makeSnake({ id: 0, name: '我', isPlayer: true, col: PLAYER_COL, x: cx, y: cy, angle: -Math.PI / 2, len: PLAYER_START, baseSpeed: 158 });
    S.input.active = false; S.input.angle = -Math.PI / 2; S.input.boost = false;
    // 小书童们
    S.bots = [];
    const pool = U && U.shuffle ? U.shuffle(BOT_POOL.slice(), Math.random) : BOT_POOL.slice().sort(function () { return Math.random() - 0.5; });
    for (let i = 0; i < BOT_COUNT; i++) {
      const col = pool[i % pool.length];
      const pos = farPos(S.player, 430, 760);
      const b = makeSnake({ id: i + 1, name: col.name, col: col, x: pos.x, y: pos.y, angle: rnd(-Math.PI, Math.PI), len: rnd(102, 158), baseSpeed: rnd(140, 152) });
      b.seed = i * 1.7 + rnd(0, 2);
      b.ai.seed = b.seed;
      S.bots.push(b);
    }
    for (let i = 0; i < DOT_TARGET; i++) S.dots.push(newDot());
    S.cam.x = cx; S.cam.y = cy;
    S.cam.zoom = (viewW / 500);
    spawnTarget(true);
    for (let i = 0; i < DECOY_TARGET; i++) S.decoys.push(newDecoy());
    fixDecoys();
  }

  function farPos(from, minD, maxD) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, d = rnd(minD, maxD);
      const x = from.x + Math.cos(a) * d, y = from.y + Math.sin(a) * d;
      let ok = true;
      const all = [S.player].concat(S.bots || []);
      for (let i = 0; i < all.length && ok; i++) {
        const s = all[i]; if (!s || !s.alive) continue;
        if (dist2(x, y, s.x, s.y) < 350 * 350) { ok = false; break; }
        // 不能落在别人身子上（否则一出生就撞晕）
        for (let j = 0; j < s.segs.length; j += 2) {
          if (dist2(x, y, s.segs[j].x, s.segs[j].y) < 150 * 150) { ok = false; break; }
        }
      }
      if (ok) return { x: x, y: y };
    }
    return { x: Math.random() * W, y: Math.random() * H };
  }

  function startRun(mode) {
    S.mode = mode === 'timed' ? 'timed' : 'endless';
    S.paused = false; S.over = false; S.ended = false; S.banked = false; S.bankedAmt = 0;
    initWorld();
    hideAllOverlays();
    elHud.classList.remove('hidden');
    elTime.classList.toggle('hidden', S.mode !== 'timed');
    S.running = true;
    hintFaded = false; elHint.classList.remove('fade');
    hudCache.poemSig = '';
    renderPoemCard(true);
    hideTip();
    showBanner('🐍 开吃啦！', '吃金色「' + curPoem().chars[0] + '」字球，把《' + curPoem().title + '》吃进肚子里', 'ok', 1700);
    if (U) { sfx.ok(1); sfx.meow('ok'); }
    updateHud();
  }

  /* =========================================================
     吃 / 碰撞 / 死亡
     ========================================================= */
  function eating(s) {
    const h = s.segs[0];
    if (!h) return;
    // 普通光点（所有蛇都能吃）
    for (let i = S.dots.length - 1; i >= 0; i--) {
      const d = S.dots[i];
      const rr = HEAD_R * 0.9 + d.sw + 3;
      if (dist2(h.x, h.y, d.x, d.y) < rr * rr) {
        s.len = Math.min(950, s.len + d.val);
        if (s.isPlayer) {
          gainInk(d.ink);
          spark(d.x, d.y, d.color, d.big ? 5 : 2);
          if (d.big) addFloat(d.x, d.y - 10, '+' + d.ink, '#b8862a', 12);
        }
        S.dots.splice(i, 1);
        S.dots.push(newDot());
      }
    }
    // 掉落光点（击杀 / 加速尾迹）
    for (let i = S.orbs.length - 1; i >= 0; i--) {
      const o = S.orbs[i];
      const rr = HEAD_R * 0.95 + o.r + 3;
      if (dist2(h.x, h.y, o.x, o.y) < rr * rr) {
        s.len = Math.min(950, s.len + o.val);
        if (s.isPlayer) { gainInk(o.ink || 1); spark(o.x, o.y, o.color || '#ffd166', 3); }
        S.orbs.splice(i, 1);
      }
    }
    if (!s.isPlayer) return;
    // 金色「下一个字」
    if (S.target) {
      const rr = HEAD_R * 0.95 + 19;
      if (S.t - S.target.born > 0.15 && dist2(h.x, h.y, S.target.x, S.target.y) < rr * rr) eatTarget();
    }
    // 杂字球（吃错）
    if (S.target) {
      for (let i = S.decoys.length - 1; i >= 0; i--) {
        const d = S.decoys[i];
        if (d.ch === S.target.ch) continue;
        const rr = HEAD_R * 0.85 + d.r * 0.8;
        if (dist2(h.x, h.y, d.x, d.y) < rr * rr) { eatWrong(d, i); break; }
      }
    }
  }

  function eatTarget() {
    const P = S.player, p = curPoem();
    const ch = p.chars[S.charIdx];
    const tx = S.target.x, ty = S.target.y;
    S.charIdx++; S.charsDone++;
    P.len = Math.min(950, P.len + 22);
    gainInk(30);
    burst(tx, ty, '#ffd166', 12, 120);
    burst(tx, ty, '#ff9db8', 6, 80);
    addFloat(tx, ty - 18, '+' + ch, '#b8581a', 19);
    sfx.ok(Math.min(5, 2 + (S.charIdx % 3)));
    // 这一句收齐？
    if (p.lineEnds.indexOf(S.charIdx) >= 0) {
      const li = p.lineEnds.indexOf(S.charIdx);
      S.linesDone++;
      gainInk(20);
      addFloat(P.x, P.y - 32, '「' + p.lines[li] + '」收齐 +20', '#1f9389', 15);
      sfx.ok(4);
    }
    if (S.charIdx >= p.chars.length) {
      S.poemsDone++;
      P.len = Math.min(950, P.len + 45);
      gainInk(100);
      burst(P.x, P.y, '#ffd166', 16, 150); burst(P.x, P.y, '#ff9db8', 10, 110);
      addFloat(P.x, P.y - 64, '全诗达成！', '#c23b6a', 21);
      const nextP = POEMS[(S.poemIdx + 1) % POEMS.length];
      showBanner('🎉 《' + p.title + '》全诗背完啦！', '+100 墨点 · 下一首：《' + nextP.title + '》', 'ok', 2000);
      sfx.chime();
      S.poemIdx = (S.poemIdx + 1) % POEMS.length;
      S.charIdx = 0;
      S.target = null;
      spawnTarget(true);
    } else {
      spawnTarget(false);
    }
    S.bestLen = Math.max(S.bestLen, P.len);
    renderPoemCard(true);
  }

  function eatWrong(d, idx) {
    const P = S.player, p = curPoem();
    const nextCh = p.chars[S.charIdx] || '';
    P.len = Math.max(74, P.len - 16);
    P.wrongFlash = 0.5;
    S.shake = 7;
    burst(d.x, d.y, '#9fb0e8', 6, 70);
    addFloat(d.x, d.y - 16, '不是「' + d.ch + '」', '#4a5a9a', 14);
    S.decoys.splice(idx, 1);
    S.decoys.push(newDecoy());
    sfx.bad();
    if (U && U.vibrate) U.vibrate(15);
    showTip('吃错啦～ 下一个字是「' + nextCh + '」（金色光球）', 'bad', 1500);
  }

  function scatterBot(b) {
    const total = Math.min(280, b.len * 0.55);
    const n = clamp(Math.round(b.len / 15), 8, 20);
    const per = Math.max(3, total / n);
    for (let i = 0; i < n; i++) {
      const k = Math.min(b.segs.length - 1, Math.floor((i + 0.5) / n * b.segs.length));
      const sg = b.segs[k];
      S.orbs.push({ x: sg.x + rnd(-8, 8), y: sg.y + rnd(-8, 8), r: rnd(5.5, 8), val: per, ink: 2, color: i % 2 ? b.col.body : b.col.light, born: S.t });
    }
    if (S.orbs.length > 190) S.orbs.splice(0, S.orbs.length - 190);
    burst(b.x, b.y, b.col.body, 16, 140);
  }

  function killSnake(A, killer) {
    if (!A.alive) return;
    A.alive = false;
    if (A.isPlayer) {
      burst(A.x, A.y, '#ff9db8', 18, 150);
      burst(A.x, A.y, '#ffd166', 10, 110);
      playerDie();
      return;
    }
    scatterBot(A);
    S.botDeaths++;
    S.botDeathLog.push({ t: Math.round(S.t * 10) / 10, name: A.name, killer: killer ? killer.name : '-', byPlayer: !!(killer && killer.isPlayer) });
    if (S.botDeathLog.length > 24) S.botDeathLog.shift();
    A.respawnAt = S.t + rnd(3.0, 4.4);
    if (killer && killer.isPlayer) {
      S.kills++;
      gainInk(60);
      S.shake = Math.max(S.shake, 7);
      addFloat(A.x, A.y - 20, '围杀 +60', '#c23b6a', 18);
      showBanner('🎉 围住了「' + A.name + '」！', '+60 墨点 · 它爆成一地光点，快去捡！', 'kill', 1700);
      sfx.ok(4);
      sfx.meow('ok');
    }
  }

  function collisions() {
    const list = allSnakes().filter(function (s) { return s.alive; });
    const dead = new Map();
    for (let ai = 0; ai < list.length; ai++) {
      const A = list[ai];
      if (A.isPlayer && S.protect > 0) continue; // 开场/复活保护
      const h = A.segs[0];
      for (let bi = 0; bi < list.length; bi++) {
        const B = list[bi];
        if (A === B || !B.alive) continue;
        if (B.isPlayer && S.protect > 0) continue;
        const dxh = wrapD(A.x - B.x, W), dyh = wrapD(A.y - B.y, H);
        if (dxh * dxh + dyh * dyh > (B.len + 60) * (B.len + 60)) continue;
        let hit = false;
        for (let k = 0; k < B.segs.length; k++) {
          const sg = B.segs[k];
          const dx = wrapD(h.x - sg.x, W), dy = wrapD(h.y - sg.y, H);
          const rr = (k === 0 ? HEAD_R * 0.72 + HEAD_R * 0.72 : HEAD_R * 0.66 + BODY_R * 0.76);
          if (dx * dx + dy * dy < rr * rr) { hit = true; break; }
        }
        if (hit && !dead.has(A)) dead.set(A, B);
      }
    }
    if (!dead.size) return;
    dead.forEach(function (killer, snake) { killSnake(snake, killer); });
  }

  /* =========================================================
     小书童 AI（2026-12-19 增强 · 单人局机器人更聪明）：
     前瞻候选方向避障（射线探所有蛇身/蛇头）+ 按分值选光点/掉落物
     + 更长就预判截头围杀 + 抢掉落物/追围时安全加速
     ========================================================= */
  function botObstacles(b, range) {
    const out = [];
    const all = allSnakes();
    const r2 = range * range;
    for (let oi = 0; oi < all.length; oi++) {
      const o = all[oi];
      if (!o.alive || o === b) continue;
      const hdx = wrapD(o.x - b.x, W), hdy = wrapD(o.y - b.y, H);
      const reach = range + o.len + 30;
      if (hdx * hdx + hdy * hdy > reach * reach) continue;
      for (let k = 0; k < o.segs.length; k += 2) {
        const sg = o.segs[k];
        const dx = wrapD(sg.x - b.x, W), dy = wrapD(sg.y - b.y, H);
        if (dx * dx + dy * dy > r2) continue;
        out.push({ dx: dx, dy: dy, r: k === 0 ? 38 : 28 });
      }
    }
    return out;
  }
  function botClearance(obs, ang, maxD) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    let clear = maxD;
    for (let i = 0; i < obs.length; i++) {
      const o = obs[i];
      const along = o.dx * c + o.dy * sn;
      if (along < -o.r || along > maxD + o.r) continue;
      const lat = -o.dx * sn + o.dy * c;
      if (lat >= o.r || lat <= -o.r) continue;
      const hit = along - Math.sqrt(o.r * o.r - lat * lat);
      if (hit < clear) { clear = hit < 0 ? 0 : hit; if (clear <= 1) break; }
    }
    return clear;
  }
  function botThink(b, dt) {
    const ai = b.ai;
    ai.think -= dt;
    if (ai.interceptCd > 0) ai.interceptCd -= dt;
    if (ai.boostCd > 0) ai.boostCd -= dt;
    if (ai.boostUntil && S.t > ai.boostUntil) { b.boostOn = false; ai.boostUntil = 0; }
    if (ai.cutUntil && S.t > ai.cutUntil) ai.cutUntil = 0;
    if (ai.think > 0) return;
    ai.think = rnd(0.045, 0.07);
    const pl = S.player;

    // 1) 选目标：光点 / 掉落光点（掉落物分值高，优先抢）
    let bestVal = 0, gdx = 0, gdy = 0, goalOrb = false, goalDist = 0;
    const SEEK = 640;
    function consider(x, y, val, isOrb) {
      const dx = wrapD(x - b.x, W), dy = wrapD(y - b.y, H);
      const d2 = dx * dx + dy * dy;
      if (d2 > SEEK * SEEK) return;
      const dist = Math.sqrt(d2);
      const sc = val / (dist + 46) + (isOrb ? 0.004 : 0);
      if (sc > bestVal) { bestVal = sc; gdx = dx; gdy = dy; goalOrb = isOrb; goalDist = dist; }
    }
    for (let i = 0; i < S.dots.length; i++) { const d = S.dots[i]; consider(d.x, d.y, (d.big ? 9 : 3.5) * 0.6, false); }
    for (let i = 0; i < S.orbs.length; i++) { const o = S.orbs[i]; consider(o.x, o.y, (o.val || 4) * 0.55 + 2.4, true); }
    let desired = null;
    if (bestVal > 0) { desired = Math.atan2(gdy, gdx); ai.mode = goalOrb ? 'orb' : 'food'; }

    // 2) 围杀：比玩家更长就预判截头（不再只靠贴身追尾巴）
    let cutting = false;
    if (pl && pl.alive && S.t > 8 && S.protect <= 0 && b.len > Math.max(122, pl.len * 1.18)) {
      const dx = wrapD(pl.x - b.x, W), dy = wrapD(pl.y - b.y, H), dist = Math.hypot(dx, dy);
      if (dist < 420 && ai.interceptCd <= 0 && Math.random() < 0.5) {
        ai.cutUntil = S.t + 1.15; ai.interceptCd = 3.4; ai.cutLead = rnd(85, 145); S.aiIntercepts++;
      }
      if (ai.cutUntil && S.t < ai.cutUntil && dist < 520) {
        cutting = true;
        const lead = (ai.cutLead || 110) * clamp(dist / 260, 0.35, 1.35);
        const px = wrapD(pl.x + Math.cos(pl.angle) * lead - b.x, W);
        const py = wrapD(pl.y + Math.sin(pl.angle) * lead - b.y, H);
        desired = Math.atan2(py, px);
        ai.mode = 'cut';
        if (dist < 300 && b.len > 130 && !b.boostOn && ai.boostCd <= 0 && Math.random() < 0.55) {
          b.boostOn = true; ai.boostUntil = S.t + 0.32; ai.boostCd = 1.2; S.aiBoosts++;
        }
      }
    }
    // 3) 抢掉落光点：安全时短促加速
    if (!cutting && goalOrb && goalDist < 300 && goalDist > 60 && b.len > 135 && !b.boostOn && ai.boostCd <= 0 && Math.random() < 0.4) {
      b.boostOn = true; ai.boostUntil = S.t + 0.28; ai.boostCd = 2.2; S.aiBoosts++;
    }

    if (desired == null) desired = b.angle + Math.sin(S.t * 0.8 + ai.seed) * 0.7;
    desired += Math.sin(S.t * 1.3 + ai.seed * 2.1) * 0.16; // 一点点游走，避免所有机器人同质

    // 4) 前瞻候选方向：对每条候选射线探障碍（其他蛇身 + 蛇头），选最安全又贴目标的方向
    const obs = botObstacles(b, 230);
    const look = clamp(86 + b.len * 0.24, 96, 180);
    const offs = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9];
    let bestScore = -1e9, bestAng = b.angle, bestClr = 0;
    for (let oi = 0; oi < offs.length; oi++) {
      const cand = b.angle + offs[oi];
      const clr = botClearance(obs, cand, look);
      if (clr < 26) continue;
      let da = desired - cand;
      while (da > Math.PI) da -= 2 * Math.PI;
      while (da < -Math.PI) da += 2 * Math.PI;
      let sc = Math.cos(da) * 2.4 + Math.min(clr, look) / look * 2.0 - Math.abs(offs[oi]) * 0.22;
      if (clr < 62) sc -= (62 - clr) * 0.05;
      if (offs[oi] === 0 && clr >= look) sc += 0.15;
      if (sc > bestScore) { bestScore = sc; bestAng = cand; bestClr = clr; }
    }
    if (bestScore < -1e8) {
      // 全堵死：挑净空最大的方向硬拐
      let maxClr = -1;
      for (let oi = 0; oi < offs.length; oi++) {
        const cand = b.angle + offs[oi];
        const clr = botClearance(obs, cand, look);
        if (clr > maxClr) { maxClr = clr; bestAng = cand; bestClr = clr; }
      }
      ai.mode = 'flee';
    }
    b.wantAngle = bestAng;
    ai.clear = bestClr;
  }

  function manageBots() {
    for (let i = 0; i < S.bots.length; i++) {
      const b = S.bots[i];
      if (!b.alive && S.t >= b.respawnAt) {
        const pos = farPos(S.player, 520, 820);
        const nb = makeSnake({ id: b.id, name: b.name, col: b.col, x: pos.x, y: pos.y, angle: rnd(-Math.PI, Math.PI), len: rnd(100, 150), baseSpeed: rnd(140, 152) });
        nb.seed = b.seed || i * 1.7;
        nb.ai.seed = nb.seed;
        S.bots[i] = nb;
      }
    }
  }

  /* =========================================================
     特效
     ========================================================= */
  function burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(spd * 0.35, spd);
      S.particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.35, 0.7), max: 0.7, color: color, r: rnd(2.5, 5) });
    }
    if (S.particles.length > 260) S.particles.splice(0, S.particles.length - 260);
  }
  function spark(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(20, 70);
      S.particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.25, 0.45), max: 0.45, color: color, r: rnd(1.8, 3.2) });
    }
  }
  function addFloat(x, y, text, color, size) {
    S.floats.push({ x: x, y: y, text: text, color: color || '#5a3d47', size: size || 15, life: 1.15, max: 1.15 });
    if (S.floats.length > 16) S.floats.shift();
  }
  function updateFx(dt) {
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const p = S.particles[i];
      p.life -= dt; if (p.life <= 0) { S.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94;
    }
    for (let i = S.floats.length - 1; i >= 0; i--) {
      const f = S.floats[i];
      f.life -= dt; if (f.life <= 0) { S.floats.splice(i, 1); continue; }
      f.y -= 30 * dt;
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 22);
    if (S.player && S.player.wrongFlash > 0) S.player.wrongFlash -= dt;
    // 加速尾焰粒子
    for (let i = 0; i < S.bots.length; i++) {
      const b = S.bots[i];
      if (b.alive && b.boosting && Math.random() < 0.5) {
        const t = b.path[b.path.length - 1];
        spawnTrail(b, t);
      }
    }
    if (S.player && S.player.alive && S.player.boosting && Math.random() < 0.6) {
      const t = S.player.path[S.player.path.length - 1];
      spawnTrail(S.player, t);
    }
  }
  function spawnTrail(s, p) {
    S.particles.push({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3), vx: -Math.cos(s.angle) * 40 + rnd(-15, 15), vy: -Math.sin(s.angle) * 40 + rnd(-15, 15), life: 0.35, max: 0.35, color: s.col.light, r: rnd(2.5, 4.5) });
  }
  function allSnakes() { return S.player ? [S.player].concat(S.bots) : []; }

  /* =========================================================
     相机 / 主循环
     ========================================================= */
  function updateCamera(dt) {
    const P = S.player; if (!P) return;
    const zf = clamp(1 - (P.len - PLAYER_START) / 2200, 0.72, 1);
    const targetZoom = (viewW / 500) * zf;
    S.cam.zoom += (targetZoom - S.cam.zoom) * Math.min(1, dt * 3.2);
    S.cam.x += wrapD(P.x - S.cam.x, W) * Math.min(1, dt * 11);
    S.cam.y += wrapD(P.y - S.cam.y, H) * Math.min(1, dt * 11);
  }

  let lastNow = 0, raf = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dtRaw = (now - lastNow) / 1000; lastNow = now;
    const dt = Math.min(0.033, Math.max(0.001, dtRaw || 0.016));
    if (S.running && !S.paused && !S.over) {
      S.t += dt; S.elapsed += dt; S.frame++; S.dt = dt;
      if (S.protect > 0) S.protect = Math.max(0, S.protect - dt);
      if (S.mode === 'timed') {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) { S.timeLeft = 0; updateHud(); endRun('time'); return; }
      }
      // 玩家输入
      const P = S.player;
      if (P.alive) {
        if (S.input.active) P.wantAngle = S.input.angle;
        P.boostOn = !!S.input.boost && P.len > BOOST_MIN_LEN;
      }
      // 思考 + 移动（先移动再算碰撞）
      for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) botThink(S.bots[i], dt);
      if (P.alive) stepSnake(P, dt);
      for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) stepSnake(S.bots[i], dt);
      // 分段
      if (P.alive) P.segs = computeSegs(P);
      for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) S.bots[i].segs = computeSegs(S.bots[i]);
      // 吃
      if (P.alive) eating(P);
      for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) eating(S.bots[i]);
      // 碰撞
      collisions();
      if (!S.ended) {
        manageBots();
        // 兜底：保持光点 / 杂字数量
        while (S.dots.length < DOT_TARGET) S.dots.push(newDot());
        while (S.decoys.length < DECOY_TARGET) S.decoys.push(newDecoy());
        if (!S.target && P.alive) spawnTarget(true);
        updateFx(dt);
        if (P.alive) S.bestLen = Math.max(S.bestLen, P.len);
        updateCamera(dt);
        lbTimer -= dt;
        if (lbTimer <= 0) { lbTimer = 0.25; updateLb(); }
        updateHud();
      }
    } else {
      updateFx(dt);
    }
    render();
  }

  /* =========================================================
     渲染
     ========================================================= */
  const DECOS = [];
  (function () {
    let seed = 20261219;
    const rnd0 = function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    for (let i = 0; i < 30; i++) DECOS.push({ x: rnd0() * W, y: rnd0() * H, type: Math.floor(rnd0() * 4), s: 16 + rnd0() * 22, a: 0.14 + rnd0() * 0.12 });
  })();

  function screenOf(wx, wy) {
    const z = S.cam.zoom;
    return { x: wrapD(wx - S.cam.x, W) * z + viewW / 2, y: wrapD(wy - S.cam.y, H) * z + viewH / 2 };
  }
  function onScreen(sx, sy, m) { return sx > -m && sx < viewW + m && sy > -m && sy < viewH + m; }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 底色
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, '#fff3f9'); bg.addColorStop(0.55, '#ffeef6'); bg.addColorStop(1, '#ffe2ef');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, viewW, viewH);
    if (!S.player) return;
    const shx = S.shake > 0.2 ? rnd(-S.shake, S.shake) : 0, shy = S.shake > 0.2 ? rnd(-S.shake, S.shake) : 0;
    ctx.save();
    ctx.translate(shx, shy);
    drawBackground();
    drawDots();
    drawOrbs();
    drawDecoys();
    drawTarget();
    // 小书童
    for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) drawSnake(S.bots[i]);
    // 玩家
    if (S.player.alive) drawSnake(S.player);
    drawParticles();
    drawFloats();
    drawProtect();
    drawTargetArrow();
    ctx.restore();
  }

  function drawBackground() {
    const z = S.cam.zoom, GRID = 110;
    const x0 = Math.floor((S.cam.x - viewW / (2 * z)) / GRID) - 1, x1 = Math.ceil((S.cam.x + viewW / (2 * z)) / GRID) + 1;
    const y0 = Math.floor((S.cam.y - viewH / (2 * z)) / GRID) - 1, y1 = Math.ceil((S.cam.y + viewH / (2 * z)) / GRID) + 1;
    for (let kx = x0; kx <= x1; kx++) {
      for (let ky = y0; ky <= y1; ky++) {
        const sx = (kx * GRID - S.cam.x) * z + viewW / 2, sy = (ky * GRID - S.cam.y) * z + viewH / 2;
        ctx.fillStyle = 'rgba(255,168,198,.30)';
        ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, 6.2832); ctx.fill();
        if (((kx + ky) & 3) === 0) {
          ctx.fillStyle = 'rgba(255,206,120,.38)';
          ctx.beginPath(); ctx.arc(sx + GRID * 0.5 * z, sy, 3.2, 0, 6.2832); ctx.fill();
        }
      }
    }
    // 装饰底纹
    for (let i = 0; i < DECOS.length; i++) {
      const d = DECOS[i];
      const sp = screenOf(d.x, d.y);
      const sz = d.s * z;
      if (!onScreen(sp.x, sp.y, sz * 2)) continue;
      ctx.save(); ctx.translate(sp.x, sp.y);
      if (d.type === 0) { // 云
        ctx.fillStyle = 'rgba(255,255,255,' + d.a * 2.2 + ')';
        ctx.beginPath(); ctx.arc(-sz * 0.5, sz * 0.1, sz * 0.42, 0, 6.2832); ctx.arc(0, 0, sz * 0.55, 0, 6.2832); ctx.arc(sz * 0.55, sz * 0.12, sz * 0.4, 0, 6.2832); ctx.fill();
      } else if (d.type === 1) { // 星
        ctx.fillStyle = 'rgba(255,204,110,' + d.a * 1.8 + ')';
        ctx.font = Math.round(sz * 1.1) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', 0, 0);
      } else if (d.type === 2) { // 爱心
        ctx.fillStyle = 'rgba(255,150,190,' + d.a * 1.3 + ')';
        ctx.font = Math.round(sz * 1.2) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', 0, 0);
      } else { // 圈
        ctx.strokeStyle = 'rgba(190,170,240,' + d.a * 1.2 + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, sz * 0.6, 0, 6.2832); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawDots() {
    const t = S.t;
    for (let i = 0; i < S.dots.length; i++) {
      const d = S.dots[i];
      const sp = screenOf(d.x, d.y);
      if (!onScreen(sp.x, sp.y, 24)) continue;
      const pu = 1 + Math.sin(t * 2.6 + d.ph) * 0.13;
      const rr = d.sw * pu;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr + 3.5, 0, 6.2832); ctx.fillStyle = d.glow; ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr, 0, 6.2832); ctx.fillStyle = d.color; ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x - rr * 0.3, sp.y - rr * 0.32, rr * 0.3, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fill();
    }
  }

  function drawOrbs() {
    const z = S.cam.zoom;
    for (let i = 0; i < S.orbs.length; i++) {
      const o = S.orbs[i];
      const sp = screenOf(o.x, o.y);
      if (!onScreen(sp.x, sp.y, 20)) continue;
      const rr = Math.max(3.5, o.r * z * 1.35);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr + 2.5, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rr, 0, 6.2832); ctx.fillStyle = o.color || '#ffd166'; ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x - rr * 0.28, sp.y - rr * 0.3, rr * 0.3, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
    }
  }

  function drawDecoys() {
    const t = S.t;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < S.decoys.length; i++) {
      const d = S.decoys[i];
      const sp = screenOf(d.x, d.y);
      if (!onScreen(sp.x, sp.y, 30)) continue;
      const bob = Math.sin(t * 1.8 + d.ph) * 2.2;
      const x = sp.x, y = sp.y + bob;
      ctx.beginPath(); ctx.arc(x, y + 3, d.r, 0, 6.2832); ctx.fillStyle = 'rgba(200,140,170,.16)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = d.ch.charCodeAt(0) % 2 ? '#ffc2d8' : '#c9dcff'; ctx.stroke();
      ctx.font = '700 15px "Kaiti SC","STKaiti","KaiTi",serif';
      ctx.fillStyle = '#a58d97';
      ctx.fillText(d.ch, x, y + 1);
    }
  }

  function drawTarget() {
    const tg = S.target; if (!tg) return;
    const sp = screenOf(tg.x, tg.y);
    if (!onScreen(sp.x, sp.y, 80)) return;
    const t = S.t;
    const pulse = 1 + Math.sin(t * 4.2) * 0.07;
    const x = sp.x, y = sp.y + Math.sin(t * 2.4) * 2.5;
    // 光环
    ctx.beginPath(); ctx.arc(x, y, 34 * pulse, 0, 6.2832); ctx.fillStyle = 'rgba(255,203,90,.22)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 27 * pulse, 0, 6.2832); ctx.strokeStyle = 'rgba(255,190,70,.65)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 26; ctx.stroke(); ctx.setLineDash([]);
    // 本体
    const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 20);
    g.addColorStop(0, '#fff7cf'); g.addColorStop(0.55, '#ffd76a'); g.addColorStop(1, '#ffab3d');
    ctx.beginPath(); ctx.arc(x, y + 3, 19, 0, 6.2832); ctx.fillStyle = 'rgba(190,110,20,.25)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 19, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    // 字
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 21px "Kaiti SC","STKaiti","KaiTi",serif';
    ctx.fillStyle = '#8a4410';
    ctx.fillText(tg.ch, x, y + 1);
    // 小星星
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#fff3c4';
    ctx.fillText('✦', x + 26 * Math.cos(t * 1.6), y + 24 * Math.sin(t * 1.6) - 2);
    ctx.fillText('✦', x + 26 * Math.cos(t * 1.6 + Math.PI), y + 24 * Math.sin(t * 1.6 + Math.PI) - 2);
    // 头顶「下一个字」小签
    const bob2 = Math.sin(t * 2.4) * 2;
    ctx.font = '800 10.5px "Yuanti SC","PingFang SC",sans-serif';
    const label = '下一个字';
    const tw = ctx.measureText(label).width + 12;
    if (x - tw / 2 > 6 && x + tw / 2 < viewW - 6 && y - 46 > 230) {
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      roundRect(x - tw / 2, y - 46 + bob2, tw, 17, 8); ctx.fill();
      ctx.fillStyle = '#b8581a'; ctx.fillText(label, x, y - 37 + bob2);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawSnake(s) {
    const segs = s.segs; if (!segs || segs.length < 2) return;
    const z = S.cam.zoom;
    // 屏幕折线（遇穿墙缝断开）
    const subs = [];
    let cur = null, prev = null;
    for (let i = 0; i < segs.length; i++) {
      const sp = screenOf(segs[i].x, segs[i].y);
      if (!prev || Math.hypot(sp.x - prev.x, sp.y - prev.y) > 70) { cur = [sp]; subs.push(cur); }
      else cur.push(sp);
      prev = sp;
    }
    const stroke = function (width, color, ox, oy) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = width; ctx.strokeStyle = color;
      for (let si = 0; si < subs.length; si++) {
        const sub = subs[si];
        ctx.beginPath();
        ctx.moveTo(sub[0].x + (ox || 0), sub[0].y + (oy || 0));
        for (let i = 1; i < sub.length; i++) ctx.lineTo(sub[i].x + (ox || 0), sub[i].y + (oy || 0));
        ctx.lineTo(sub[sub.length - 1].x + (ox || 0) + 0.01, sub[sub.length - 1].y + (oy || 0));
        ctx.stroke();
      }
    };
    // 加速光晕
    if (s.boosting) {
      ctx.save(); ctx.globalAlpha = 0.55 + Math.sin(S.t * 18) * 0.15;
      stroke((2 * BODY_R + 18) * z, s.col.glow);
      ctx.restore();
    }
    stroke((2 * BODY_R + 5) * z, s.col.dark);
    stroke((2 * BODY_R) * z, s.col.body);
    // 高光（往左上错一点）
    stroke(BODY_R * 0.95 * z, s.col.light, -2.0 * z, -2.6 * z);
    // 身上的小鳞点
    const rp = 4.6 * z;
    ctx.fillStyle = s.col.light;
    for (let i = 4; i < segs.length; i += 4) {
      const sp = screenOf(segs[i].x, segs[i].y);
      if (!onScreen(sp.x, sp.y, 10)) continue;
      ctx.beginPath(); ctx.arc(sp.x + 2.2 * z, sp.y + 2.6 * z, rp, 0, 6.2832); ctx.fill();
    }
    // 头
    const hp = screenOf(s.x, s.y);
    if (!onScreen(hp.x, hp.y, 60)) {
      // 头不在屏内也画名牌？不画
    }
    const r = HEAD_R * 1.16 * z;
    ctx.save();
    ctx.translate(hp.x, hp.y); ctx.rotate(s.angle);
    if (s.wrongFlash > 0) { ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, 6.2832); ctx.fillStyle = 'rgba(140,160,255,.35)'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, r + 2.6 * z, 0, 6.2832); ctx.fillStyle = s.col.dark; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fillStyle = s.col.body; ctx.fill();
    const ey = r * 0.42, ex = r * 0.26;
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath(); ctx.ellipse(ex, k * ey, r * 0.30, r * 0.36, 0, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.10, k * ey, r * 0.18, 0, 6.2832); ctx.fillStyle = '#2b2026'; ctx.fill();
      ctx.beginPath(); ctx.arc(ex + r * 0.16, k * ey - r * 0.07, r * 0.065, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * 0.14, k * r * 0.86, r * 0.20, r * 0.12, 0, 0, 6.2832); ctx.fillStyle = 'rgba(255,140,170,.55)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(r * 0.56, 0, r * 0.16, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.strokeStyle = 'rgba(90,50,60,.55)'; ctx.lineWidth = 1.7 * z; ctx.stroke();
    ctx.restore();
    // 小书童名字
    if (!s.isPlayer) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 10.5px "Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.92)';
      ctx.strokeText(s.name, hp.x, hp.y - r - 9);
      ctx.fillStyle = s.col.dark;
      ctx.fillText(s.name, hp.x, hp.y - r - 9);
    } else {
      // 玩家头顶小皇冠
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = (13 * Math.max(0.85, z / 0.78)) + 'px sans-serif';
      ctx.fillText('👑', hp.x, hp.y - r - 11 + Math.sin(S.t * 3) * 1.5);
    }
  }

  function drawParticles() {
    const z = S.cam.zoom;
    for (let i = 0; i < S.particles.length; i++) {
      const p = S.particles[i];
      const sp = screenOf(p.x, p.y);
      if (!onScreen(sp.x, sp.y, 20)) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, Math.max(1.5, p.r * z * 1.1), 0, 6.2832); ctx.fillStyle = p.color; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < S.floats.length; i++) {
      const f = S.floats[i];
      const sp = screenOf(f.x, f.y);
      if (!onScreen(sp.x, sp.y, 80)) continue;
      const a = Math.min(1, f.life / 0.45);
      ctx.globalAlpha = a;
      ctx.font = '700 ' + f.size + 'px "Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.strokeText(f.text, sp.x, sp.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sp.x, sp.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawProtect() {
    const P = S.player;
    if (!P.alive || S.protect <= 0) return;
    const sp = screenOf(P.x, P.y);
    const r = 34 * S.cam.zoom;
    ctx.save();
    ctx.beginPath(); ctx.arc(sp.x, sp.y, r + Math.sin(S.t * 6) * 2, 0, 6.2832);
    ctx.strokeStyle = 'rgba(79,190,170,.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -S.t * 30; ctx.stroke();
    ctx.restore();
  }

  function drawTargetArrow() {
    const tg = S.target, P = S.player;
    if (!tg || !P || !P.alive) return;
    const z = S.cam.zoom;
    const dx = wrapD(tg.x - S.cam.x, W) * z, dy = wrapD(tg.y - S.cam.y, H) * z;
    const sx = dx + viewW / 2, sy = dy + viewH / 2;
    if (sx > 36 && sx < viewW - 36 && sy > 240 && sy < viewH - 130) return;
    const mx = 36, topM = 240, botM = 130;
    const cxp = clamp(sx, mx, viewW - mx), cyp = clamp(sy, topM, viewH - botM);
    const ang = Math.atan2(sy - cyp, sx - cxp);
    // 箭头
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(14, -8); ctx.lineTo(14, 8); ctx.closePath();
    ctx.fillStyle = '#ffb84d'; ctx.fill();
    ctx.restore();
    // 字球
    ctx.beginPath(); ctx.arc(cxp, cyp, 15, 0, 6.2832); ctx.fillStyle = '#ffd76a'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 16px "Kaiti SC","STKaiti","KaiTi",serif'; ctx.fillStyle = '#8a4410';
    ctx.fillText(tg.ch, cxp, cyp + 1);
  }

  /* =========================================================
     HUD
     ========================================================= */
  function renderPoemCard(force) {
    const p = curPoem();
    const sig = S.poemIdx + '|' + S.charIdx + '|' + S.poemsDone + '|' + S.linesDone;
    if (!force && hudCache.poemSig === sig) return;
    hudCache.poemSig = sig;
    const nextCh = p.chars[S.charIdx] || '';
    let ci = 0, linesHtml = '';
    for (let li = 0; li < p.lines.length; li++) {
      const line = p.lines[li];
      let spans = '';
      for (let k = 0; k < line.length; k++) {
        const cls = ci < S.charIdx ? 'done' : (ci === S.charIdx ? 'next' : 'todo');
        spans += '<span class="' + cls + '">' + line[k] + '</span>';
        ci++;
      }
      linesHtml += '<div class="pc-line">' + spans + '</div>';
    }
    const longCls = p.lines.some(function (l) { return l.length > 5; }) ? ' long' : '';
    elPoem.innerHTML =
      '<div class="pc-head"><span class="pc-title">《' + p.title + '》</span><small>' + p.author + '</small>' +
        '<span class="pc-next">下一个字 <b>' + nextCh + '</b></span></div>' +
      '<div class="pc-lines' + longCls + '">' + linesHtml + '</div>' +
      '<div class="pc-prog">第 ' + (S.poemIdx + 1) + '/' + POEMS.length + ' 首 · 已背 ' + S.charIdx + '/' + p.chars.length + ' 字 · 本局 ' + S.poemsDone + ' 首 · ' + S.linesDone + ' 句</div>';
  }

  function updateHud() {
    const P = S.player; if (!P) return;
    if (hudCache.ink !== S.ink) { hudCache.ink = S.ink; elInk.textContent = S.ink; }
    const segs = Math.floor(P.len / SEG) + 1;
    if (hudCache.len !== segs) { hudCache.len = segs; elLen.textContent = segs; }
    if (hudCache.lines !== S.linesDone) { hudCache.lines = S.linesDone; elLines.textContent = S.linesDone; }
    const rank = currentRank();
    if (hudCache.rank !== rank) { hudCache.rank = rank; elRank.textContent = rank; }
    if (S.mode === 'timed') {
      const sec = Math.ceil(S.timeLeft);
      const str = '⏱ ' + sec + 's';
      if (hudCache.time !== str) { hudCache.time = str; elTime.textContent = str; elTime.classList.toggle('warn', sec <= 10); }
    }
    renderPoemCard(false);
  }

  function currentRank() {
    const P = S.player; if (!P) return '#1';
    let r = 1;
    for (let i = 0; i < S.bots.length; i++) {
      const b = S.bots[i];
      if (b.alive && b.len > P.len) r++;
    }
    return '#' + r;
  }

  function updateLb() {
    const rows = [];
    if (S.player) rows.push({ name: '我', len: S.player.len, alive: S.player.alive, me: true, col: PLAYER_COL });
    for (let i = 0; i < S.bots.length; i++) if (S.bots[i].alive) rows.push({ name: S.bots[i].name, len: S.bots[i].len, col: S.bots[i].col });
    rows.sort(function (a, b) { return b.len - a.len; });
    const top = rows.slice(0, 4);
    let html = '';
    for (let i = 0; i < top.length; i++) {
      const r = top[i];
      html += '<div class="lb-row' + (r.me ? ' me' : '') + '"><span class="lb-no">' + (i + 1) + '</span>' +
        '<span class="lb-dot" style="background:' + r.col.body + '"></span>' +
        '<span class="lb-nm">' + r.name + '</span><span class="lb-ln">' + (Math.floor(r.len / SEG) + 1) + '节</span></div>';
    }
    elLb.innerHTML = html;
  }

  function showBanner(title, sub, cls, ms) {
    elBanner.innerHTML = '<span>' + title + '</span>' + (sub ? '<small>' + sub + '</small>' : '');
    elBanner.className = 'sn-banner' + (cls ? ' ' + cls : '');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { elBanner.classList.add('hidden'); }, ms || 1600);
  }
  function showTip(text, cls, ms) {
    elTip.textContent = text;
    elTip.className = 'sn-tip' + (cls ? ' ' + cls : '');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { elTip.classList.add('hidden'); }, ms || 1400);
  }
  function hideTip() { clearTimeout(tipTimer); elTip.classList.add('hidden'); }
  function fadeHint() { if (!hintFaded) { hintFaded = true; setTimeout(function () { elHint.classList.add('fade'); }, 1200); } }

  /* =========================================================
     弹层：死亡 / 复活 / 结算 / 暂停
     ========================================================= */
  function hideAllOverlays() {
    [ovStart, ovPause, ovRevive, ovResult].forEach(function (o) { o.classList.add('hidden'); });
  }
  function showOverlay(o) { hideAllOverlays(); o.classList.remove('hidden'); }

  function statHtml(big, small) { return '<div class="stat"><b>' + big + '</b><span>' + small + '</span></div>'; }

  function playerDie() {
    S.shake = 12;
    sfx.bad(); sfx.meow('sad');
    if (S.revives > 0) {
      $('reviveSub').innerHTML = '别急～ 你刚背到 <b>《' + curPoem().title + '》</b> 第 ' + (S.charIdx + 1) + ' 个字，看个视频就能原地复活！';
      $('reviveStats').innerHTML = statHtml(S.ink, '已赚墨点') + statHtml(Math.floor(S.bestLen / SEG) + 1, '最长节数') + statHtml(S.linesDone, '背了句子');
      S.over = true; // 暂停主循环更新（渲染继续）
      showOverlay(ovRevive);
    } else {
      endRun('dead');
    }
  }

  function revive() {
    const P = S.player;
    const pos = farPos(P, 420, 620);
    S.revives--;
    const len = Math.max(78, P.len * 0.62);
    P.len = len; P.x = pos.x; P.y = pos.y; P.angle = rnd(-Math.PI, Math.PI); P.wantAngle = P.angle;
    P.path = [{ x: P.x, y: P.y }]; P.pathLen = 0;
    const bx = Math.cos(P.angle), by = Math.sin(P.angle);
    let d = 0;
    for (let i = 0; i < 40 && d < len + 12; i++) { d += 6; P.path.push({ x: P.x - bx * d, y: P.y - by * d }); P.pathLen = d; }
    P.segs = computeSegs(P);
    P.alive = true; P.boostOn = false; P.wrongFlash = 0;
    S.input.active = false; S.input.boost = false; S.input.angle = P.angle;
    S.protect = 4.0; S.over = false; S.paused = false; S.shake = 0;
    S.cam.x = P.x; S.cam.y = P.y;
    hideAllOverlays();
    showBanner('✨ 满血复活！', '4 秒保护罩，小书童们撞不到你～', 'ok', 1500);
    sfx.ok(4); sfx.meow('ok');
  }

  function saveRunRecord() {
    const prevBest = S.mode === 'timed' ? snakeSave.timedBest : snakeSave.best;
    const newRecord = S.ink > prevBest;
    if (S.mode === 'timed') snakeSave.timedBest = Math.max(snakeSave.timedBest, S.ink);
    else snakeSave.best = Math.max(snakeSave.best, S.ink);
    snakeSave.bestLen = Math.max(snakeSave.bestLen, Math.floor(S.bestLen / SEG) + 1);
    snakeSave.runs = (snakeSave.runs || 0) + 1;
    snakeSave.poemsTotal = (snakeSave.poemsTotal || 0) + S.poemsDone;
    saveSnakeSave();
    return newRecord;
  }

  // 暂停 / 返回时静默结算：补存余额 + 记纪录（不弹结算层）
  function settleRunQuiet() {
    if (S.ended) return;
    if (!(S.elapsed > 0.2 || S.ink > 0)) return;
    S.ended = true; S.running = false; S.over = true; S.paused = false;
    bankRestOfRun();
    saveRunRecord();
  }

  function quitToHome(e) {
    if (e) e.preventDefault();
    sfx.tap();
    settleRunQuiet();
    window.location.href = 'https://rg8mv8vvny-hub.github.io/miaoxingren-beigushi/';
  }

  function endRun(reason) {
    if (S.ended) return;
    S.ended = true; S.running = false; S.over = true; S.paused = false;
    // 入账：本局墨点存进主游戏（大部分已实时入账，这里只补齐差额，绝不重复）
    const banked = bankRestOfRun();
    // 纪录
    const newRecord = saveRunRecord();
    // 填结算
    const p = curPoem();
    $('resEmoji').textContent = newRecord ? '🏆' : (reason === 'time' ? '⏱' : (S.kills > 0 ? '🐍' : '🎉'));
    $('resTitle').textContent = newRecord ? '新纪录！' : (reason === 'time' ? '时间到！' : '背诗归来！');
    $('resSub').innerHTML = S.mode === 'timed'
      ? '限时 90 秒 · ' + (newRecord ? '刷新了你的限时最好成绩！' : '限时最好成绩 <b>' + snakeSave.timedBest + '</b> 墨点')
      : '无尽模式 · ' + (newRecord ? '刷新了你的无尽最好成绩！' : '无尽最好成绩 <b>' + snakeSave.best + '</b> 墨点');
    $('resStats').innerHTML =
      statHtml(S.ink, '本局墨点') +
      statHtml(Math.floor(S.bestLen / SEG) + 1, '最长节数') +
      statHtml(S.charsDone, '背会字数') +
      statHtml(S.kills, '围杀小蛇');
    $('resBank').innerHTML = banked > 0
      ? '✨ 本局赚的 <b>' + banked + '</b> 墨点已存进小屋，去喂萌宠、换装扮吧！'
      : '这次还没吃到墨点～ 下次吃几个字再回家喵！';
    showOverlay(ovResult);
    updateStartBest();
  }

  function updateStartBest() {
    const bl = $('bestLine');
    if (!bl) return;
    if (snakeSave.best > 0 || snakeSave.timedBest > 0) {
      bl.innerHTML = '🏆 最好成绩：无尽 <b>' + snakeSave.best + '</b> 墨点 · 限时 <b>' + snakeSave.timedBest + '</b> 墨点<br><small>最长 ' + snakeSave.bestLen + ' 节 · 已背完 ' + snakeSave.poemsTotal + ' 首 · 玩过 ' + snakeSave.runs + ' 局</small>';
    } else {
      bl.innerHTML = '还没有纪录喵～ 来当第一条贪吃大蛇吧！';
    }
  }

  function togglePause() {
    if (!S.running || S.over || S.ended) return;
    S.paused = !S.paused;
    if (S.paused) {
      $('pauseSub').innerHTML = '现在背到 <b>《' + curPoem().title + '》</b> 第 ' + (S.charIdx + 1) + ' 个字。' +
        (S.ink > 0 ? '<br>本局已赚的 <b>' + S.ink + '</b> 墨点已经存进小屋，先走也不会丢喵～' : '<br>小书童们会等你回来。');
      showOverlay(ovPause);
      S.input.boost = false; elBoost.classList.remove('on');
      endJoy();
    } else {
      ovPause.classList.add('hidden');
    }
  }

  /* =========================================================
     输入：滑动摇杆（浮动）+ 加速按钮 + 键盘
     ========================================================= */
  let joyActive = false, joyId = null, joyOx = 0, joyOy = 0;
  function endJoy() {
    joyActive = false; joyId = null; S.input.active = false;
    elJoy.classList.add('hidden'); elKnob.style.transform = 'translate(0px,0px)';
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!S.running || S.paused || S.over) return;
    if (joyActive) return;
    joyActive = true; joyId = e.pointerId; joyOx = e.clientX; joyOy = e.clientY;
    const rect = phone.getBoundingClientRect();
    elJoy.style.left = (e.clientX - rect.left) + 'px';
    elJoy.style.top = (e.clientY - rect.top) + 'px';
    elKnob.style.transform = 'translate(0px,0px)';
    elJoy.classList.remove('hidden');
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!joyActive || e.pointerId !== joyId) return;
    const dx = e.clientX - joyOx, dy = e.clientY - joyOy;
    const m = Math.hypot(dx, dy);
    if (m > 6) { S.input.active = true; S.input.angle = Math.atan2(dy, dx); fadeHint(); }
    const cl = Math.min(38, m);
    elKnob.style.transform = 'translate(' + (m ? dx / m * cl : 0) + 'px,' + (m ? dy / m * cl : 0) + 'px)';
    e.preventDefault();
  });
  function onJoyEnd(e) { if (!joyActive) return; if (e.pointerId != null && e.pointerId !== joyId) return; endJoy(); }
  canvas.addEventListener('pointerup', onJoyEnd);
  canvas.addEventListener('pointercancel', onJoyEnd);

  elBoost.addEventListener('pointerdown', function (e) {
    if (!S.running || S.paused || S.over) return;
    S.input.boost = true; elBoost.classList.add('on'); fadeHint();
    try { elBoost.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  function releaseBoost(e) { if (e && e.pointerId != null && e.type !== 'pointerleave') { /* release anyway */ } S.input.boost = false; elBoost.classList.remove('on'); }
  elBoost.addEventListener('pointerup', releaseBoost);
  elBoost.addEventListener('pointercancel', releaseBoost);
  elBoost.addEventListener('lostpointercapture', releaseBoost);

  const keys = new Set();
  const KEY_ANGLE = { arrowup: -Math.PI / 2, w: -Math.PI / 2, arrowdown: Math.PI / 2, s: Math.PI / 2, arrowleft: Math.PI, a: Math.PI, arrowright: 0, d: 0 };
  function applyKeys() {
    let vx = 0, vy = 0;
    keys.forEach(function (k) {
      if (k === 'arrowup' || k === 'w') vy -= 1;
      else if (k === 'arrowdown' || k === 's') vy += 1;
      else if (k === 'arrowleft' || k === 'a') vx -= 1;
      else if (k === 'arrowright' || k === 'd') vx += 1;
    });
    if (vx || vy) { S.input.active = true; S.input.angle = Math.atan2(vy, vx); fadeHint(); }
  }
  window.addEventListener('keydown', function (e) {
    const k = (e.key || '').toLowerCase();
    if (k === ' ' || k === 'shift') { if (S.running && !S.paused && !S.over) { S.input.boost = true; } e.preventDefault(); return; }
    if (k in KEY_ANGLE) {
      if (S.running && !S.paused && !S.over) { keys.add(k); applyKeys(); }
      e.preventDefault(); return;
    }
    if (k === 'p' || k === 'escape') { togglePause(); }
  });
  window.addEventListener('keyup', function (e) {
    const k = (e.key || '').toLowerCase();
    if (k === ' ' || k === 'shift') { S.input.boost = false; return; }
    if (keys.has(k)) { keys.delete(k); applyKeys(); }
  });

  /* =========================================================
     按钮绑定
     ========================================================= */
  $('btnEndless').addEventListener('click', function () { sfx.tap(); startRun('endless'); });
  $('btnTimed').addEventListener('click', function () { sfx.tap(); startRun('timed'); });
  $('btnPause').addEventListener('click', function () { sfx.tap(); togglePause(); });
  $('btnResume').addEventListener('click', function () { sfx.tap(); togglePause(); });
  // 返回首页：先静默结算（补存余额 + 记纪录）再跳转；墨点实时入账不会丢、不重复
  ['btnBack', 'btnPauseQuit', 'btnStartQuit'].forEach(function (id) {
    const el = $(id);
    if (el) el.addEventListener('click', quitToHome);
  });
  $('btnRestart').addEventListener('click', function () { sfx.tap(); startRun(S.mode); });
  $('btnRevive').addEventListener('click', function () { sfx.tap(); revive(); });
  $('btnGiveUp').addEventListener('click', function () { sfx.tap(); ovRevive.classList.add('hidden'); S.over = true; S.running = false; endRun('dead'); });
  $('btnAgain').addEventListener('click', function () { sfx.tap(); startRun(S.mode); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S.running && !S.paused && !S.over) togglePause();
  });

  /* =========================================================
     调试钩子（自测用）
     ========================================================= */
  window.SNAKE = {
    debug: function () {
      const P = S.player;
      return {
        mode: S.mode, running: S.running, paused: S.paused, over: S.over, ended: S.ended, banked: S.banked, bankedAmt: S.bankedAmt,
        t: Math.round(S.t * 10) / 10, elapsed: Math.round(S.elapsed * 10) / 10, timeLeft: Math.round(S.timeLeft * 10) / 10, frame: S.frame,
        ink: S.ink, kills: S.kills, poemsDone: S.poemsDone, charsDone: S.charsDone, linesDone: S.linesDone, revives: S.revives, protect: Math.round(S.protect * 10) / 10,
        poem: { idx: S.poemIdx, title: curPoem().title, charIdx: S.charIdx, total: curPoem().chars.length, next: curPoem().chars[S.charIdx] || '' },
        player: P ? { x: Math.round(P.x), y: Math.round(P.y), len: Math.round(P.len), segs: Math.floor(P.len / SEG) + 1, angle: Math.round(P.angle * 100) / 100, alive: P.alive, boosting: P.boosting, pathLen: Math.round(P.pathLen) } : null,
        bots: S.bots.map(function (b) { return { name: b.name, alive: b.alive, len: Math.round(b.len), x: Math.round(b.x), y: Math.round(b.y), segs: b.segs.length }; }),
        dots: S.dots.length, decoys: S.decoys.length, orbs: S.orbs.length,
        target: S.target ? { x: Math.round(S.target.x), y: Math.round(S.target.y), ch: S.target.ch, dist: Math.round(Math.sqrt(dist2(S.target.x, S.target.y, P ? P.x : 0, P ? P.y : 0))) } : null,
        best: snakeSave.best, timedBest: snakeSave.timedBest, runs: snakeSave.runs,
        botDeaths: S.botDeaths, aiIntercepts: S.aiIntercepts, aiBoosts: S.aiBoosts, deathLog: S.botDeathLog.slice(-12),
        botsAi: S.bots.map(function (b) { return { name: b.name, alive: b.alive, len: Math.round(b.len), mode: b.ai ? b.ai.mode : '-', clear: Math.round(b.ai && b.ai.clear || 0), boosting: !!b.boosting, cut: !!(b.ai && b.ai.cutUntil && S.t < b.ai.cutUntil) }; }),
        canvas: { w: viewW, h: viewH, dpr: dpr }, lb: elLb.innerText.replace(/\n+/g, ' | '), poemCard: elPoem.innerText.replace(/\n+/g, ' / '),
        overlays: { start: !ovStart.classList.contains('hidden'), pause: !ovPause.classList.contains('hidden'), revive: !ovRevive.classList.contains('hidden'), result: !ovResult.classList.contains('hidden') }
      };
    },
    start: function (mode) { startRun(mode || 'endless'); },
    steerTo: function (x, y) { const P = S.player; if (P) { S.input.active = true; S.input.angle = Math.atan2(wrapD(y - P.y, H), wrapD(x - P.x, W)); } },
    steerAngle: function (a) { S.input.active = true; S.input.angle = a; },
    stopSteer: function () { S.input.active = false; },
    boost: function (on) { S.input.boost = !!on; },
    pause: function () { togglePause(); },
    revive: function () { revive(); },
    forceTimeUp: function () { S.timeLeft = 0.05; },
    killPlayer: function () { if (S.player && S.player.alive) killSnake(S.player, null); },
    nearestDecoy: function () {
      const P = S.player; if (!P || !S.decoys.length) return null;
      let best = null, bd = 1e12;
      for (const d of S.decoys) { if (S.target && d.ch === S.target.ch) continue; const dd = dist2(d.x, d.y, P.x, P.y); if (dd < bd) { bd = dd; best = d; } }
      return best ? { x: Math.round(best.x), y: Math.round(best.y), ch: best.ch, dist: Math.round(Math.sqrt(bd)) } : null;
    },
    nearestBot: function () {
      const P = S.player; if (!P) return null;
      let best = null, bd = 1e12;
      for (const b of S.bots) { if (!b.alive) continue; const dd = dist2(b.x, b.y, P.x, P.y); if (dd < bd) { bd = dd; best = b; } }
      return best ? { name: best.name, x: Math.round(best.x), y: Math.round(best.y), len: Math.round(best.len), dist: Math.round(Math.sqrt(bd)) } : null;
    },
    setTargetPos: function (dx, dy) { const P = S.player; if (P && S.target) { S.target.x = P.x + dx; S.target.y = P.y + dy; S.target.born = S.t - 1; } },
    moveDecoyTo: function (dx, dy) { const P = S.player; const d = S.decoys.find(function (x) { return !S.target || x.ch !== S.target.ch; }); if (P && d) { d.x = P.x + dx; d.y = P.y + dy; return d.ch; } return null; },
    spawnOrbsNear: function (n, dist) { const P = S.player; if (!P) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283; S.orbs.push({ x: P.x + Math.cos(a) * (dist || 60), y: P.y + Math.sin(a) * (dist || 60), r: 6, val: 6, ink: 2, color: '#ffd166' }); } },
    setProtect: function (sec) { S.protect = Math.max(0, +sec || 0); },
    setBotLen: function (i, len) { const b = S.bots[i | 0]; if (b) { b.len = Math.max(80, Math.min(900, +len || 100)); b.segs = computeSegs(b); } },
    placeBot: function (i, dx, dy, ang) { const b = S.bots[i | 0]; if (!b || !S.player) return; b.x = (S.player.x + (dx || 0) + W) % W; b.y = (S.player.y + (dy || 0) + H) % H; b.angle = ang == null ? b.angle : ang; b.wantAngle = b.angle; b.path = [{ x: b.x, y: b.y }]; b.pathLen = 0; const bx = Math.cos(b.angle), by = Math.sin(b.angle); let d = 0; for (let k = 0; k < 40 && d < b.len + 12; k++) { d += 6; b.path.push({ x: b.x - bx * d, y: b.y - by * d }); b.pathLen = d; } b.segs = computeSegs(b); b.ai.think = 0; b.ai.interceptCd = 0; },
    setCharIdx: function (n) { S.charIdx = Math.max(0, Math.min(curPoem().chars.length - 1, n | 0)); S.target = null; spawnTarget(true); S.hudForce = true; renderPoemCard(true); },
    killBotNearest: function () { const P = S.player; let best = null, bd = 1e12; for (const b of S.bots) { if (!b.alive) continue; const d = dist2(b.x, b.y, P.x, P.y); if (d < bd) { bd = d; best = b; } } if (best) { killSnake(best, P); return best.name; } return null; }
  };

  /* =========================================================
     启动
     ========================================================= */
  resize();
  updateStartBest();
  startRun('endless');   // 先预热一局世界画面垫在开始弹层后面
  S.running = false; S.paused = true; S.over = true; S.ended = false;
  elHud.classList.add('hidden');
  showOverlay(ovStart);
  lastNow = performance.now();
  raf = requestAnimationFrame(tick);
})();
