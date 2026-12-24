/* 《喵星人背古诗》合并试玩版
   一首诗 = 一条完整关卡：① 找错字（诗喵找茬）→ ② 接诗配对（诗喵收诗）→ 合并结算（诗签 + 墨点 + 小窝装饰）
   统一首页 / 诗册 / 小窝 / 本地存档（localStorage），零依赖、不联网。 */
(function () {
  const U = XJ.U;
  const $ = (id) => document.getElementById(id);

  const SAVE_KEY = 'miaoxingren_save_v1';
  const A_TIME = 40, A_TIME_FIRST = 60, A_HEARTS = 3;
  const B_TRAY_MAX = 7, B_STACKS = 8;
  function targetPairs(p) { return Math.max(1, Math.floor(p.lines.length / 2)); }
  function aTimeFor(idx) { return idx === 0 ? A_TIME_FIRST : A_TIME; } // 首首《静夜思》放宽到 60 秒
  // P0-5 提案 B：主玩法单局墨点产出整体 ×0.25，按 5 取整（与 _tools/balance_sim.mjs 的 round5(rawInk * 0.25) 一致）
  const INK_SCALE = 0.25;
  function round5(n) { return Math.round(n / 5) * 5; }
  function inkForRaw(raw) { return round5((Number(raw) || 0) * INK_SCALE); }
  function svgUse(name, cls) {
    return '<span class="' + (cls || 'ui-ic') + '" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#ic-' + name + '"></use></svg></span>';
  }

  /* ---------- 诗库（课内必背 · 每首 2 个易错字） ---------- */
  const POEMS = [
    {
      id: 'jingyesi', title: '静夜思', author: '唐 · 李白', icon: '🌙', decor: '✨', decorName: '星星夜灯',
      lines: ['床前明月光', '疑是地上霜', '举头望明月', '低头思故乡'],
      errors: [
        { r: 0, c: 2, wrong: '名', right: '明', short: '「明月光」不是「名」', note: '「床前明月光」——是明亮的「明」，不是名字的「名」。' },
        { r: 3, c: 3, wrong: '顾', right: '故', short: '「故乡」不是「顾」', note: '「低头思故乡」——是故乡的「故」，不是照顾的「顾」。' }
      ]
    },
    {
      id: 'chunxiao', title: '春晓', author: '唐 · 孟浩然', icon: '🌸', decor: '🪔', decorName: '小花灯',
      lines: ['春眠不觉晓', '处处闻啼鸟', '夜来风雨声', '花落知多少'],
      errors: [
        { r: 0, c: 4, wrong: '小', right: '晓', short: '「不觉晓」不是「小」', note: '「春眠不觉晓」——是拂晓的「晓」（天刚亮），不是大小的小。' },
        { r: 1, c: 3, wrong: '提', right: '啼', short: '「啼鸟」不是「提」', note: '「处处闻啼鸟」——是鸟叫的「啼」，不是提水的「提」。' }
      ]
    },
    {
      id: 'yonge', title: '咏鹅', author: '唐 · 骆宾王', icon: '🪿', decor: '🧸', decorName: '毛绒玩偶',
      lines: ['鹅鹅鹅', '曲项向天歌', '白毛浮绿水', '红掌拨清波'],
      errors: [
        { r: 1, c: 1, wrong: '向', right: '项', short: '「曲项」不是「向」', note: '「曲项向天歌」——是脖子的「项」，不是方向的「向」。' },
        { r: 3, c: 2, wrong: '拔', right: '拨', short: '「拨清波」不是「拔」', note: '「红掌拨清波」——是拨水的「拨」，不是拔萝卜的「拔」。' }
      ]
    },
    {
      id: 'dengguequelou', title: '登鹳雀楼', author: '唐 · 王之涣', icon: '🏔️', decor: '🪴', decorName: '小盆栽',
      lines: ['白日依山尽', '黄河入海流', '欲穷千里目', '更上一层楼'],
      errors: [
        { r: 0, c: 2, wrong: '衣', right: '依', short: '「依山尽」不是「衣」', note: '「白日依山尽」——是依傍的「依」，不是衣服的「衣」。' },
        { r: 2, c: 4, wrong: '木', right: '目', short: '「千里目」不是「木」', note: '「欲穷千里目」——是眼睛看到的「目」，不是树木的「木」。' }
      ]
    },
    {
      id: 'minnong', title: '悯农', author: '唐 · 李绅', icon: '🌾', decor: '📚', decorName: '小书架',
      lines: ['锄禾日当午', '汗滴禾下土', '谁知盘中餐', '粒粒皆辛苦'],
      errors: [
        { r: 0, c: 0, wrong: '除', right: '锄', short: '「锄禾」不是「除」', note: '「锄禾日当午」——是锄头的「锄」，不是除法的「除」。' },
        { r: 1, c: 0, wrong: '汉', right: '汗', short: '「汗滴」不是「汉」', note: '「汗滴禾下土」——是汗水的「汗」，不是汉字的「汉」。' }
      ]
    },
    {
      id: 'shanxing', title: '山行', author: '唐 · 杜牧', icon: '🍁', decor: '🖼️', decorName: '小挂画',
      lines: ['远上寒山石径斜', '白云生处有人家', '停车坐爱枫林晚', '霜叶红于二月花'],
      errors: [
        { r: 1, c: 2, wrong: '深', right: '生', short: '「白云生处」不是「深」', note: '「白云生处有人家」——是升起的「生」，不是深浅的「深」。' },
        { r: 2, c: 2, wrong: '座', right: '坐', short: '「停车坐爱」不是「座」', note: '「停车坐爱枫林晚」——「坐」是因为，不是座位的「座」。' }
      ]
    },
    {
      id: 'cunju', title: '村居', author: '清 · 高鼎', icon: '🪁', decor: '🎐', decorName: '小风铃',
      lines: ['草长莺飞二月天', '拂堤杨柳醉春烟', '儿童散学归来早', '忙趁东风放纸鸢'],
      errors: [
        { r: 0, c: 2, wrong: '鹰', right: '莺', short: '「莺飞」不是「鹰」', note: '「草长莺飞」——是黄莺的「莺」，不是老鹰的「鹰」。' },
        { r: 1, c: 1, wrong: '提', right: '堤', short: '「拂堤」不是「提」', note: '「拂堤杨柳」——是河堤的「堤」（提土旁），不是提水的「提」。' }
      ]
    },
    {
      id: 'suojian', title: '所见', author: '清 · 袁枚', icon: '🐂', decor: '🧺', decorName: '小竹篮',
      lines: ['牧童骑黄牛', '歌声振林樾', '意欲捕鸣蝉', '忽然闭口立'],
      errors: [
        { r: 1, c: 4, wrong: '越', right: '樾', short: '「林樾」不是「越」', note: '「歌声振林樾」——是树林的「樾」（木字旁），不是超过的「越」。' },
        { r: 2, c: 4, wrong: '禅', right: '蝉', short: '「鸣蝉」不是「禅」', note: '「意欲捕鸣蝉」——是昆虫的「蝉」（虫字旁），不是坐禅的「禅」。' }
      ]
    },
    {
      id: 'xiaochi', title: '小池', author: '宋 · 杨万里', icon: '🐸', decor: '🐠', decorName: '小鱼缸',
      lines: ['泉眼无声惜细流', '树阴照水爱晴柔', '小荷才露尖尖角', '早有蜻蜓立上头'],
      errors: [
        { r: 1, c: 5, wrong: '情', right: '晴', short: '「晴柔」不是「情」', note: '「树阴照水爱晴柔」——是晴天的「晴」（日字旁），不是心情的「情」。' },
        { r: 2, c: 3, wrong: '路', right: '露', short: '「才露」不是「路」', note: '「小荷才露尖尖角」——是露出来的「露」，不是马路的「路」。' }
      ]
    },
    {
      id: 'hua', title: '画', author: '唐 · 王维', icon: '🖌️', decor: '🎨', decorName: '小画架',
      lines: ['远看山有色', '近听水无声', '春去花还在', '人来鸟不惊'],
      errors: [
        { r: 1, c: 0, wrong: '进', right: '近', short: '「近听」不是「进」', note: '「近听水无声」——是远近的「近」，不是前进的「进」。' },
        { r: 3, c: 4, wrong: '京', right: '惊', short: '「鸟不惊」不是「京」', note: '「人来鸟不惊」——是吃惊的「惊」（竖心旁），不是北京的「京」。' }
      ]
    },
    {
      id: 'meihua', title: '梅花', author: '宋 · 王安石', icon: '🌺', decor: '🕯️', decorName: '小烛台',
      lines: ['墙角数枝梅', '凌寒独自开', '遥知不是雪', '为有暗香来'],
      errors: [
        { r: 1, c: 0, wrong: '陵', right: '凌', short: '「凌寒」不是「陵」', note: '「凌寒独自开」——是冒着寒冷的「凌」（两点水），不是丘陵的「陵」。' },
        { r: 3, c: 2, wrong: '岸', right: '暗', short: '「暗香」不是「岸」', note: '「为有暗香来」——是隐隐的「暗」，不是河岸的「岸」。' }
      ]
    },
    {
      id: 'jiangxue', title: '江雪', author: '唐 · 柳宗元', icon: '❄️', decor: '⛄', decorName: '小雪人',
      lines: ['千山鸟飞绝', '万径人踪灭', '孤舟蓑笠翁', '独钓寒江雪'],
      errors: [
        { r: 1, c: 3, wrong: '宗', right: '踪', short: '「人踪」不是「宗」', note: '「万径人踪灭」——是脚印的「踪」（足字旁），不是宗师的「宗」。' },
        { r: 2, c: 3, wrong: '立', right: '笠', short: '「蓑笠翁」不是「立」', note: '「孤舟蓑笠翁」——是斗笠的「笠」（竹字头），不是站立的「立」。' }
      ]
    },
    {
      id: 'xunyinzhe', title: '寻隐者不遇', author: '唐 · 贾岛', icon: '🌲', decor: '🍵', decorName: '小茶盏',
      lines: ['松下问童子', '言师采药去', '只在此山中', '云深不知处'],
      errors: [
        { r: 1, c: 3, wrong: '要', right: '药', short: '「采药」不是「要」', note: '「言师采药去」——是草药的「药」（草字头），不是需要的「要」。' },
        { r: 2, c: 1, wrong: '再', right: '在', short: '「在此」不是「再」', note: '「只在此山中」——是所在的「在」，不是再见的「再」。' }
      ]
    },
    {
      id: 'zengwanglun', title: '赠汪伦', author: '唐 · 李白', icon: '🎶', decor: '🍶', decorName: '小酒壶',
      lines: ['李白乘舟将欲行', '忽闻岸上踏歌声', '桃花潭水深千尺', '不及汪伦送我情'],
      errors: [
        { r: 0, c: 4, wrong: '桨', right: '将', short: '「将欲行」不是「桨」', note: '「李白乘舟将欲行」——是将要的「将」，不是船桨的「桨」。' },
        { r: 3, c: 1, wrong: '急', right: '及', short: '「不及」不是「急」', note: '「不及汪伦送我情」——是比得上的「及」，不是着急的「急」。' }
      ]
    },
    {
      id: 'wanglushanpubu', title: '望庐山瀑布', author: '唐 · 李白', icon: '🌊', decor: '🌈', decorName: '小彩虹',
      lines: ['日照香炉生紫烟', '遥看瀑布挂前川', '飞流直下三千尺', '疑是银河落九天'],
      errors: [
        { r: 0, c: 3, wrong: '庐', right: '炉', short: '「香炉」不是「庐」', note: '「日照香炉生紫烟」——是火炉的「炉」（火字旁），不是茅庐的「庐」。' },
        { r: 1, c: 2, wrong: '爆', right: '瀑', short: '「瀑布」不是「爆」', note: '「遥看瀑布挂前川」——是水流的「瀑」（三点水），不是爆炸的「爆」。' }
      ]
    },
    {
      id: 'jueju', title: '绝句', author: '唐 · 杜甫', icon: '🐦', decor: '🪟', decorName: '小窗花',
      lines: ['两个黄鹂鸣翠柳', '一行白鹭上青天', '窗含西岭千秋雪', '门泊东吴万里船'],
      errors: [
        { r: 0, c: 4, wrong: '名', right: '鸣', short: '「鸣翠柳」不是「名」', note: '「两个黄鹂鸣翠柳」——是鸟叫的「鸣」，不是名字的「名」。' },
        { r: 1, c: 1, wrong: '航', right: '行', short: '「一行」不是「航」', note: '「一行白鹭上青天」——是排成行列的「行」，不是航海的「航」。' }
      ]
    },
    {
      id: 'zaofabaidicheng', title: '早发白帝城', author: '唐 · 李白', icon: '⛵', decor: '🐒', decorName: '小猴摆件',
      lines: ['朝辞白帝彩云间', '千里江陵一日还', '两岸猿声啼不住', '轻舟已过万重山'],
      errors: [
        { r: 0, c: 4, wrong: '采', right: '彩', short: '「彩云」不是「采」', note: '「朝辞白帝彩云间」——是彩色的「彩」，不是采花的「采」。' },
        { r: 3, c: 1, wrong: '州', right: '舟', short: '「轻舟」不是「州」', note: '「轻舟已过万重山」——是小船的「舟」，不是州县的「州」。' }
      ]
    },
    {
      id: 'wangtianmenshan', title: '望天门山', author: '唐 · 李白', icon: '🏞️', decor: '⛰️', decorName: '小假山',
      lines: ['天门中断楚江开', '碧水东流至此回', '两岸青山相对出', '孤帆一片日边来'],
      errors: [
        { r: 1, c: 0, wrong: '壁', right: '碧', short: '「碧水」不是「壁」', note: '「碧水东流至此回」——是碧绿的「碧」，不是墙壁的「壁」。' },
        { r: 3, c: 1, wrong: '凡', right: '帆', short: '「孤帆」不是「凡」', note: '「孤帆一片日边来」——是船帆的「帆」（巾字旁），不是平凡的「凡」。' }
      ]
    },
    {
      id: 'yinhu', title: '饮湖上初晴后雨', author: '宋 · 苏轼', icon: '🌦️', decor: '☂️', decorName: '小纸伞',
      lines: ['水光潋滟晴方好', '山色空蒙雨亦奇', '欲把西湖比西子', '淡妆浓抹总相宜'],
      errors: [
        { r: 2, c: 0, wrong: '浴', right: '欲', short: '「欲把」不是「浴」', note: '「欲把西湖比西子」——是想要的意思「欲」，不是洗澡的「浴」。' },
        { r: 3, c: 1, wrong: '装', right: '妆', short: '「淡妆」不是「装」', note: '「淡妆浓抹总相宜」——是梳妆打扮的「妆」，不是装扮的「装」。' }
      ]
    },
    {
      id: 'chishang', title: '池上', author: '唐 · 白居易', icon: '🪷', decor: '🛶', decorName: '小木船',
      lines: ['小娃撑小艇', '偷采白莲回', '不解藏踪迹', '浮萍一道开'],
      errors: [
        { r: 0, c: 4, wrong: '挺', right: '艇', short: '「小艇」不是「挺」', note: '「小娃撑小艇」——是小船的「艇」（舟字旁），不是挺立的「挺」。' },
        { r: 1, c: 3, wrong: '连', right: '莲', short: '「白莲」不是「连」', note: '「偷采白莲回」——是荷花的「莲」（草字头），不是相连的「连」。' }
      ]
    },
    {
      id: 'huixiangoushu', title: '回乡偶书', author: '唐 · 贺知章', icon: '👴', decor: '🧳', decorName: '小行囊',
      lines: ['少小离家老大回', '乡音无改鬓毛衰', '儿童相见不相识', '笑问客从何处来'],
      errors: [
        { r: 1, c: 4, wrong: '宾', right: '鬓', short: '「鬓毛」不是「宾」', note: '「乡音无改鬓毛衰」——是两鬓的「鬓」（髟字头），不是宾客的「宾」。' },
        { r: 2, c: 6, wrong: '织', right: '识', short: '「相识」不是「织」', note: '「儿童相见不相识」——是认识的「识」（言字旁），不是织布的「织」。' }
      ]
    },
    {
      id: 'yongliu', title: '咏柳', author: '唐 · 贺知章', icon: '🌳', decor: '🪞', decorName: '小铜镜',
      lines: ['碧玉妆成一树高', '万条垂下绿丝绦', '不知细叶谁裁出', '二月春风似剪刀'],
      errors: [
        { r: 2, c: 5, wrong: '栽', right: '裁', short: '「谁裁出」不是「栽」', note: '「不知细叶谁裁出」——是裁剪的「裁」，不是栽树的「栽」。' },
        { r: 1, c: 6, wrong: '条', right: '绦', short: '「丝绦」不是「条」', note: '「万条垂下绿丝绦」——是丝带的「绦」（绞丝旁），不是枝条的「条」。' }
      ]
    },
    {
      id: 'xiaochujingci', title: '晓出净慈寺送林子方', author: '宋 · 杨万里', icon: '🌿', decor: '🪷', decorName: '小荷花',
      lines: ['毕竟西湖六月中', '风光不与四时同', '接天莲叶无穷碧', '映日荷花别样红'],
      errors: [
        { r: 0, c: 1, wrong: '竞', right: '竟', short: '「毕竟」不是「竞」', note: '「毕竟西湖六月中」——是毕竟的「竟」，不是竞赛的「竞」。' },
        { r: 2, c: 5, wrong: '穹', right: '穷', short: '「无穷」不是「穹」', note: '「接天莲叶无穷碧」——是无穷无尽的「穷」，不是苍穹的「穹」。' }
      ]
    },
    {
      id: 'suxinshixugongdian', title: '宿新市徐公店', author: '宋 · 杨万里', icon: '🧒', decor: '🦋', decorName: '蝴蝶摆件',
      lines: ['篱落疏疏一径深', '树头新绿未成阴', '儿童急走追黄蝶', '飞入菜花无处寻'],
      errors: [
        { r: 0, c: 0, wrong: '离', right: '篱', short: '「篱落」不是「离」', note: '「篱落疏疏一径深」——是篱笆的「篱」（竹字头），不是离开的「离」。' },
        { r: 2, c: 6, wrong: '碟', right: '蝶', short: '「黄蝶」不是「碟」', note: '「儿童急走追黄蝶」——是蝴蝶的「蝶」（虫字旁），不是碟子的「碟」（石字旁）。' }
      ]
    },
    {
      id: 'chilege', title: '敕勒歌', author: '北朝民歌', icon: '🏕️', decor: '🐑', decorName: '小羊玩偶',
      lines: ['敕勒川', '阴山下', '天似穹庐', '笼盖四野'],
      errors: [
        { r: 1, c: 0, wrong: '荫', right: '阴', short: '「阴山下」不是「荫」', note: '「阴山下」——是山北面的「阴」，不是树荫的「荫」。' },
        { r: 3, c: 0, wrong: '龙', right: '笼', short: '「笼盖」不是「龙」', note: '「笼盖四野」——是笼罩的「笼」（竹字头），不是龙的「龙」。' }
      ]
    },
    {
      id: 'feng', title: '风', author: '唐 · 李峤', icon: '🍃', decor: '🪭', decorName: '小折扇',
      lines: ['解落三秋叶', '能开二月花', '过江千尺浪', '入竹万竿斜'],
      errors: [
        { r: 2, c: 2, wrong: '干', right: '千', short: '「千尺浪」不是「干」', note: '「过江千尺浪」——是一千的「千」，不是干湿的「干」。' },
        { r: 3, c: 3, wrong: '杆', right: '竿', short: '「万竿」不是「杆」', note: '「入竹万竿斜」——是竹竿的「竿」（竹字头），不是旗杆的「杆」（木字旁）。' }
      ]
    },
    {
      id: 'feng_bee', title: '蜂', author: '唐 · 罗隐', icon: '🍯', decor: '🐝', decorName: '小蜜蜂摆件',
      lines: ['不论平地与山尖', '无限风光尽被占', '采得百花成蜜后', '为谁辛苦为谁甜'],
      errors: [
        { r: 2, c: 5, wrong: '密', right: '蜜', short: '「成蜜」不是「密」', note: '「采得百花成蜜后」——是蜂蜜的「蜜」（虫字底），不是秘密的「密」（山字底）。' },
        { r: 3, c: 2, wrong: '幸', right: '辛', short: '「辛苦」不是「幸」', note: '「为谁辛苦为谁甜」——是辛苦的「辛」，不是幸福的「幸」。' }
      ]
    },
    {
      id: 'yuanri', title: '元日', author: '宋 · 王安石', icon: '🎆', decor: '🧨', decorName: '小鞭炮',
      lines: ['爆竹声中一岁除', '春风送暖入屠苏', '千门万户曈曈日', '总把新桃换旧符'],
      errors: [
        { r: 0, c: 0, wrong: '暴', right: '爆', short: '「爆竹」不是「暴」', note: '「爆竹声中一岁除」——是火药的「爆」（火字旁），不是暴力的「暴」。' },
        { r: 3, c: 3, wrong: '逃', right: '桃', short: '「新桃」不是「逃」', note: '「总把新桃换旧符」——是新桃符的「桃」（木字旁），不是逃跑的「逃」。' }
      ]
    },
    {
      id: 'qingming', title: '清明', author: '唐 · 杜牧', icon: '🌧️', decor: '🏮', decorName: '小酒旗',
      lines: ['清明时节雨纷纷', '路上行人欲断魂', '借问酒家何处有', '牧童遥指杏花村'],
      errors: [
        { r: 0, c: 5, wrong: '分', right: '纷', short: '「雨纷纷」不是「分」', note: '「清明时节雨纷纷」——是纷纷扬扬的「纷」（绞丝旁），不是分开的「分」。' },
        { r: 3, c: 1, wrong: '同', right: '童', short: '「牧童」不是「同」', note: '「牧童遥指杏花村」——是儿童的「童」，不是相同的「同」。' }
      ]
    },
    {
      id: 'jiuyuejiuri', title: '九月九日忆山东兄弟', author: '唐 · 王维', icon: '🍂', decor: '🌼', decorName: '小菊花',
      lines: ['独在异乡为异客', '每逢佳节倍思亲', '遥知兄弟登高处', '遍插茱萸少一人'],
      errors: [
        { r: 1, c: 4, wrong: '备', right: '倍', short: '「倍思亲」不是「备」', note: '「每逢佳节倍思亲」——是加倍的「倍」（单人旁），不是准备的「备」。' },
        { r: 2, c: 4, wrong: '凳', right: '登', short: '「登高」不是「凳」', note: '「遥知兄弟登高处」——是登高的「登」，不是板凳的「凳」。' }
      ]
    },
    {
      id: 'wangdongting', title: '望洞庭', author: '唐 · 刘禹锡', icon: '🌕', decor: '🐌', decorName: '小田螺',
      lines: ['湖光秋月两相和', '潭面无风镜未磨', '遥望洞庭山水翠', '白银盘里一青螺'],
      errors: [
        { r: 1, c: 4, wrong: '境', right: '镜', short: '「镜未磨」不是「境」', note: '「潭面无风镜未磨」——是镜子的「镜」（金字旁），不是环境的「境」（土字旁）。' },
        { r: 3, c: 6, wrong: '罗', right: '螺', short: '「青螺」不是「罗」', note: '「白银盘里一青螺」——是田螺的「螺」（虫字旁），不是罗列的「罗」。' }
      ]
    },
    {
      id: 'leyouyuan', title: '乐游原', author: '唐 · 李商隐', icon: '🕰️', decor: '🌇', decorName: '落日灯',
      lines: ['向晚意不适', '驱车登古原', '夕阳无限好', '只是近黄昏'],
      errors: [
        { r: 0, c: 1, wrong: '挽', right: '晚', short: '「向晚」不是「挽」', note: '「向晚意不适」——是傍晚的「晚」（日字旁），不是挽留的「挽」（提手旁）。' },
        { r: 2, c: 0, wrong: '西', right: '夕', short: '「夕阳」不是「西」', note: '「夕阳无限好」——是夕阳的「夕」，不是东西的「西」。' }
      ]
    },
    {
      id: 'tixilinbi', title: '题西林壁', author: '宋 · 苏轼', icon: '🪨', decor: '🗺️', decorName: '小山水图',
      lines: ['横看成岭侧成峰', '远近高低各不同', '不识庐山真面目', '只缘身在此山中'],
      errors: [
        { r: 0, c: 3, wrong: '领', right: '岭', short: '「成岭」不是「领」', note: '「横看成岭侧成峰」——是山岭的「岭」（山字旁），不是本领的「领」。' },
        { r: 3, c: 0, wrong: '支', right: '只', short: '「只缘」不是「支」', note: '「只缘身在此山中」——是只是的「只」，不是一支笔的「支」。' }
      ]
    },
    {
      id: 'bochuanguazhou', title: '泊船瓜洲', author: '宋 · 王安石', icon: '🚤', decor: '⚓', decorName: '小船锚',
      lines: ['京口瓜洲一水间', '钟山只隔数重山', '春风又绿江南岸', '明月何时照我还'],
      errors: [
        { r: 1, c: 4, wrong: '树', right: '数', short: '「数重山」不是「树」', note: '「钟山只隔数重山」——是几重的「数」，不是树木的「树」。' },
        { r: 3, c: 2, wrong: '河', right: '何', short: '「何时」不是「河」', note: '「明月何时照我还」——是什么时候的「何」（单人旁），不是河水的「河」（三点水）。' }
      ]
    },
    {
      id: 'youyuanbuzhi', title: '游园不值', author: '宋 · 叶绍翁', icon: '🚪', decor: '🌸', decorName: '小杏花',
      lines: ['应怜屐齿印苍苔', '小扣柴扉久不开', '春色满园关不住', '一枝红杏出墙来'],
      errors: [
        { r: 1, c: 3, wrong: '菲', right: '扉', short: '「柴扉」不是「菲」', note: '「小扣柴扉久不开」——是柴门的「扉」（户字旁），不是芬芳的「菲」（草字头）。' },
        { r: 3, c: 5, wrong: '蔷', right: '墙', short: '「出墙来」不是「蔷」', note: '「一枝红杏出墙来」——是墙壁的「墙」（土字旁），不是蔷薇的「蔷」（草字头）。' }
      ]
    },
    {
      id: 'changgexing', title: '长歌行', author: '汉乐府', icon: '🌻', decor: '🌻', decorName: '小葵花',
      lines: ['青青园中葵', '朝露待日晞', '阳春布德泽', '万物生光辉', '常恐秋节至', '焜黄华叶衰', '百川东到海', '何时复西归', '少壮不努力', '老大徒伤悲'],
      errors: [
        { r: 1, c: 4, wrong: '希', right: '晞', short: '「日晞」不是「希」', note: '「朝露待日晞」——是日字旁的「晞」（晒干），不是希望的「希」。' },
        { r: 8, c: 0, wrong: '小', right: '少', short: '「少壮不」不是「小」', note: '「少壮不努力」——是年轻的「少壮」，不是大小的小。' }
      ]
    },
    {
      id: 'liangzhouci_huanghe', title: '凉州词·黄河远上', author: '唐 · 王之涣', icon: '🏜️', decor: '🐫', decorName: '小骆驼',
      lines: ['黄河远上白云间', '一片孤城万仞山', '羌笛何须怨杨柳', '春风不度玉门关'],
      errors: [
        { r: 1, c: 5, wrong: '刃', right: '仞', short: '「万仞山」不是「刃」', note: '「一片孤城万仞山」——是单人旁的「仞」（长度单位），不是刀刃的「刃」。' },
        { r: 3, c: 4, wrong: '王', right: '玉', short: '「度玉门」不是「王」', note: '「春风不度玉门关」——是宝玉的「玉」，不是国王的「王」。' }
      ]
    },
    {
      id: 'liangzhouci_putao', title: '凉州词·葡萄美酒', author: '唐 · 王翰', icon: '🍷', decor: '🍇', decorName: '小葡萄',
      lines: ['葡萄美酒夜光杯', '欲饮琵琶马上催', '醉卧沙场君莫笑', '古来征战几人回'],
      errors: [
        { r: 0, c: 0, wrong: '蒲', right: '葡', short: '「葡萄美」不是「蒲」', note: '「葡萄美酒夜光杯」——是草字头的「葡」，不是蒲草的「蒲」。' },
        { r: 3, c: 2, wrong: '证', right: '征', short: '「来征战」不是「证」', note: '「古来征战几人回」——是出征的「征」（双人旁），不是证明的「证」。' }
      ]
    },
    {
      id: 'chusai', title: '出塞', author: '唐 · 王昌龄', icon: '🏹', decor: '🛡️', decorName: '小盾牌',
      lines: ['秦时明月汉时关', '万里长征人未还', '但使龙城飞将在', '不教胡马度阴山'],
      errors: [
        { r: 0, c: 4, wrong: '汗', right: '汉', short: '「月汉时」不是「汗」', note: '「秦时明月汉时关」——是汉朝的「汉」（三点水），不是流汗的「汗」。' },
        { r: 1, c: 5, wrong: '末', right: '未', short: '「人未还」不是「末」', note: '「万里长征人未还」——是还没有的「未」，不是末尾的「末」。' }
      ]
    },
    {
      id: 'furonglou', title: '芙蓉楼送辛渐', author: '唐 · 王昌龄', icon: '🧊', decor: '🏺', decorName: '小玉壶',
      lines: ['寒雨连江夜入吴', '平明送客楚山孤', '洛阳亲友如相问', '一片冰心在玉壶'],
      errors: [
        { r: 1, c: 1, wrong: '鸣', right: '明', short: '「平明送」不是「鸣」', note: '「平明送客楚山孤」——是天刚亮的「平明」，不是鸟叫的「鸣」。' },
        { r: 2, c: 0, wrong: '落', right: '洛', short: '「洛阳亲」不是「落」', note: '「洛阳亲友如相问」——是洛阳城的「洛」（三点水），不是落下的「落」。' }
      ]
    },
    {
      id: 'luchai', title: '鹿柴', author: '唐 · 王维', icon: '🦌', decor: '🦌', decorName: '小鹿摆件',
      lines: ['空山不见人', '但闻人语响', '返景入深林', '复照青苔上'],
      errors: [
        { r: 2, c: 0, wrong: '反', right: '返', short: '「返景入」不是「反」', note: '「返景入深林」——是返照的「返」（走之旁），不是相反的反。' },
        { r: 3, c: 3, wrong: '台', right: '苔', short: '「青苔上」不是「台」', note: '「复照青苔上」——是草字头的「苔」，不是台子的「台」。' }
      ]
    },
    {
      id: 'songyuaner', title: '送元二使安西', author: '唐 · 王维', icon: '🛣️', decor: '🌿', decorName: '小柳枝',
      lines: ['渭城朝雨浥轻尘', '客舍青青柳色新', '劝君更尽一杯酒', '西出阳关无故人'],
      errors: [
        { r: 0, c: 2, wrong: '潮', right: '朝', short: '「城朝雨」不是「潮」', note: '「渭城朝雨浥轻尘」——是早晨的「朝」，不是潮水的「潮」。' },
        { r: 2, c: 5, wrong: '怀', right: '杯', short: '「一杯酒」不是「怀」', note: '「劝君更尽一杯酒」——是木字旁的「杯」，不是怀抱的「怀」。' }
      ]
    },
    {
      id: 'gulangyuexing', title: '古朗月行', author: '唐 · 李白', icon: '🌝', decor: '🌝', decorName: '小月盘',
      lines: ['小时不识月', '呼作白玉盘', '又疑瑶台镜', '飞在青云端'],
      errors: [
        { r: 2, c: 2, wrong: '摇', right: '瑶', short: '「疑瑶台」不是「摇」', note: '「又疑瑶台镜」——是美玉的「瑶」（王字旁），不是摇摆的「摇」。' },
        { r: 3, c: 2, wrong: '清', right: '青', short: '「在青云」不是「清」', note: '「飞在青云端」——是青天的「青」，不是清水的「清」。' }
      ]
    },
    {
      id: 'huanghelou', title: '黄鹤楼送孟浩然之广陵', author: '唐 · 李白', icon: '🏯', decor: '🕊️', decorName: '小白鸽',
      lines: ['故人西辞黄鹤楼', '烟花三月下扬州', '孤帆远影碧空尽', '唯见长江天际流'],
      errors: [
        { r: 0, c: 5, wrong: '鹊', right: '鹤', short: '「黄鹤楼」不是「鹊」', note: '「故人西辞黄鹤楼」——是黄鹤的「鹤」，不是喜鹊的「鹊」。' },
        { r: 2, c: 4, wrong: '壁', right: '碧', short: '「影碧空」不是「壁」', note: '「孤帆远影碧空尽」——是碧绿的「碧」，不是墙壁的「壁」。' }
      ]
    },
    {
      id: 'biedongda', title: '别董大', author: '唐 · 高适', icon: '🌨️', decor: '☁️', decorName: '小云朵',
      lines: ['千里黄云白日曛', '北风吹雁雪纷纷', '莫愁前路无知己', '天下谁人不识君'],
      errors: [
        { r: 0, c: 6, wrong: '熏', right: '曛', short: '「日曛」不是「熏」', note: '「千里黄云白日曛」——是日字旁的「曛」（昏暗），不是烟熏的「熏」。' },
        { r: 1, c: 3, wrong: '燕', right: '雁', short: '「吹雁雪」不是「燕」', note: '「北风吹雁雪纷纷」——是大雁的「雁」，不是燕子的「燕」。' }
      ]
    },
    {
      id: 'chunyexiyu', title: '春夜喜雨', author: '唐 · 杜甫', icon: '🌱', decor: '🌱', decorName: '小嫩芽',
      lines: ['好雨知时节', '当春乃发生', '随风潜入夜', '润物细无声', '野径云俱黑', '江船火独明', '晓看红湿处', '花重锦官城'],
      errors: [
        { r: 4, c: 3, wrong: '具', right: '俱', short: '「云俱黑」不是「具」', note: '「野径云俱黑」——是全、都的「俱」（单人旁），不是工具的「具」。' },
        { r: 6, c: 0, wrong: '小', right: '晓', short: '「晓看红」不是「小」', note: '「晓看红湿处」——是天刚亮的「晓」，不是大小的小。' }
      ]
    },
    {
      id: 'jueju_chiri', title: '绝句·迟日江山丽', author: '唐 · 杜甫', icon: '🐦', decor: '🦆', decorName: '小鸳鸯',
      lines: ['迟日江山丽', '春风花草香', '泥融飞燕子', '沙暖睡鸳鸯'],
      errors: [
        { r: 2, c: 1, wrong: '溶', right: '融', short: '「泥融飞」不是「溶」', note: '「泥融飞燕子」——是泥土湿润的「融」，不是溶解的「溶」。' },
        { r: 3, c: 4, wrong: '央', right: '鸯', short: '「鸳鸯」不是「央」', note: '「沙暖睡鸳鸯」——是鸳鸯的「鸯」（鸟字底），不是中央的「央」。' }
      ]
    },
    {
      id: 'jiangpan', title: '江畔独步寻花', author: '唐 · 杜甫', icon: '🍑', decor: '🌺', decorName: '小桃花',
      lines: ['黄师塔前江水东', '春光懒困倚微风', '桃花一簇开无主', '可爱深红爱浅红'],
      errors: [
        { r: 1, c: 4, wrong: '依', right: '倚', short: '「困倚微」不是「依」', note: '「春光懒困倚微风」——是靠着、倚着的「倚」（单人旁），不是依靠的「依」。' },
        { r: 2, c: 3, wrong: '族', right: '簇', short: '「一簇开」不是「族」', note: '「桃花一簇开无主」——是竹字头的「簇」（一丛），不是家族的「族」。' }
      ]
    },
    {
      id: 'fengqiaoyebo', title: '枫桥夜泊', author: '唐 · 张继', icon: '🌉', decor: '🔔', decorName: '小铜钟',
      lines: ['月落乌啼霜满天', '江枫渔火对愁眠', '姑苏城外寒山寺', '夜半钟声到客船'],
      errors: [
        { r: 0, c: 3, wrong: '蹄', right: '啼', short: '「乌啼霜」不是「蹄」', note: '「月落乌啼霜满天」——是鸟叫的「啼」（口字旁），不是马蹄的「蹄」。' },
        { r: 1, c: 2, wrong: '鱼', right: '渔', short: '「枫渔火」不是「鱼」', note: '「江枫渔火对愁眠」——是打渔的「渔」（三点水），不是鱼儿的「鱼」。' }
      ]
    },
    {
      id: 'chuzhou', title: '滁州西涧', author: '唐 · 韦应物', icon: '🍃', decor: '🍀', decorName: '小幸运草',
      lines: ['独怜幽草涧边生', '上有黄鹂深树鸣', '春潮带雨晚来急', '野渡无人舟自横'],
      errors: [
        { r: 0, c: 2, wrong: '忧', right: '幽', short: '「怜幽草」不是「忧」', note: '「独怜幽草涧边生」——是幽静的「幽」，不是担忧的「忧」。' },
        { r: 3, c: 1, wrong: '度', right: '渡', short: '「野渡无」不是「度」', note: '「野渡无人舟自横」——是渡口的「渡」（三点水），不是度过的「度」。' }
      ]
    },
    {
      id: 'youzimin', title: '游子吟', author: '唐 · 孟郊', icon: '🪡', decor: '🧵', decorName: '小针线',
      lines: ['慈母手中线', '游子身上衣', '临行密密缝', '意恐迟迟归', '谁言寸草心', '报得三春晖'],
      errors: [
        { r: 2, c: 4, wrong: '逢', right: '缝', short: '「密缝」不是「逢」', note: '「临行密密缝」——是缝衣服的「缝」（绞丝旁），不是相逢的「逢」。' },
        { r: 5, c: 4, wrong: '辉', right: '晖', short: '「春晖」不是「辉」', note: '「报得三春晖」——是日字旁的「晖」（阳光），不是光辉的「辉」。' }
      ]
    },
    {
      id: 'zaochun', title: '早春呈水部张十八员外', author: '唐 · 韩愈', icon: '🌦️', decor: '💧', decorName: '小露珠',
      lines: ['天街小雨润如酥', '草色遥看近却无', '最是一年春好处', '绝胜烟柳满皇都'],
      errors: [
        { r: 1, c: 2, wrong: '摇', right: '遥', short: '「色遥看」不是「摇」', note: '「草色遥看近却无」——是远远的「遥」（走之旁），不是摇摆的「摇」。' },
        { r: 3, c: 0, wrong: '决', right: '绝', short: '「绝胜烟」不是「决」', note: '「绝胜烟柳满皇都」——是绝对的「绝」（绞丝旁），不是决定的「决」。' }
      ]
    },
    {
      id: 'yugezi', title: '渔歌子', author: '唐 · 张志和', icon: '🐟', decor: '🎣', decorName: '小渔钩',
      lines: ['西塞山前白鹭飞', '桃花流水鳜鱼肥', '青箬笠绿蓑衣', '斜风细雨不须归'],
      errors: [
        { r: 1, c: 4, wrong: '桂', right: '鳜', short: '「水鳜鱼」不是「桂」', note: '「桃花流水鳜鱼肥」——是鱼字旁的「鳜」（鳜鱼），不是桂花的「桂」。' },
        { r: 2, c: 2, wrong: '立', right: '笠', short: '「箬笠绿」不是「立」', note: '「青箬笠绿蓑衣」——是竹字头的「笠」（斗笠），不是站立的「立」。' }
      ]
    },
    {
      id: 'saixiaqu', title: '塞下曲', author: '唐 · 卢纶', icon: '🐎', decor: '❄️', decorName: '小雪花',
      lines: ['月黑雁飞高', '单于夜遁逃', '欲将轻骑逐', '大雪满弓刀'],
      errors: [
        { r: 1, c: 3, wrong: '盾', right: '遁', short: '「夜遁逃」不是「盾」', note: '「单于夜遁逃」——是逃跑的「遁」（走之旁），不是盾牌的「盾」。' },
        { r: 2, c: 3, wrong: '奇', right: '骑', short: '「轻骑逐」不是「奇」', note: '「欲将轻骑逐」——是骑兵的「骑」（马字旁），不是奇怪的「奇」。' }
      ]
    },
    {
      id: 'langtaosha', title: '浪淘沙', author: '唐 · 刘禹锡', icon: '🌊', decor: '🐚', decorName: '小海螺',
      lines: ['九曲黄河万里沙', '浪淘风簸自天涯', '如今直上银河去', '同到牵牛织女家'],
      errors: [
        { r: 1, c: 3, wrong: '波', right: '簸', short: '「风簸自」不是「波」', note: '「浪淘风簸自天涯」——是竹字头的「簸」（颠簸），不是波浪的「波」。' },
        { r: 3, c: 2, wrong: '千', right: '牵', short: '「到牵牛」不是「千」', note: '「同到牵牛织女家」——是牵牛的「牵」，不是千万的「千」。' }
      ]
    },
    {
      id: 'guyuancao', title: '赋得古原草送别', author: '唐 · 白居易', icon: '🌾', decor: '🌾', decorName: '小谷穗',
      lines: ['离离原上草', '一岁一枯荣', '野火烧不尽', '春风吹又生'],
      errors: [
        { r: 1, c: 3, wrong: '苦', right: '枯', short: '「一枯荣」不是「苦」', note: '「一岁一枯荣」——是枯萎的「枯」（木字旁），不是辛苦的「苦」。' },
        { r: 2, c: 2, wrong: '浇', right: '烧', short: '「火烧不」不是「浇」', note: '「野火烧不尽」——是火烧的「烧」（火字旁），不是浇水的「浇」。' }
      ]
    },
    {
      id: 'xiaoerchuidao', title: '小儿垂钓', author: '唐 · 胡令能', icon: '🎣', decor: '🧢', decorName: '小草帽',
      lines: ['蓬头稚子学垂纶', '侧坐莓苔草映身', '路人借问遥招手', '怕得鱼惊不应人'],
      errors: [
        { r: 0, c: 6, wrong: '轮', right: '纶', short: '「垂纶」不是「轮」', note: '「蓬头稚子学垂纶」——是绞丝旁的「纶」（钓丝），不是车轮的「轮」。' },
        { r: 1, c: 2, wrong: '梅', right: '莓', short: '「坐莓苔」不是「梅」', note: '「侧坐莓苔草映身」——是草字头的「莓」（青苔），不是梅花的「梅」。' }
      ]
    },
    {
      id: 'minnong1', title: '悯农·春种一粒粟', author: '唐 · 李绅', icon: '🌽', decor: '🌽', decorName: '小玉米',
      lines: ['春种一粒粟', '秋收万颗子', '四海无闲田', '农夫犹饿死'],
      errors: [
        { r: 0, c: 4, wrong: '栗', right: '粟', short: '「粒粟」不是「栗」', note: '「春种一粒粟」——是谷子的「粟」（小米），不是板栗的「栗」。' },
        { r: 3, c: 2, wrong: '尤', right: '犹', short: '「夫犹饿」不是「尤」', note: '「农夫犹饿死」——是还、仍然的「犹」（反犬旁），不是尤其的「尤」。' }
      ]
    },
    {
      id: 'jiangnanchun', title: '江南春', author: '唐 · 杜牧', icon: '🏯', decor: '🛕', decorName: '小古寺',
      lines: ['千里莺啼绿映红', '水村山郭酒旗风', '南朝四百八十寺', '多少楼台烟雨中'],
      errors: [
        { r: 0, c: 2, wrong: '鹰', right: '莺', short: '「里莺啼」不是「鹰」', note: '「千里莺啼绿映红」——是黄莺的「莺」，不是老鹰的「鹰」。' },
        { r: 1, c: 5, wrong: '棋', right: '旗', short: '「酒旗风」不是「棋」', note: '「水村山郭酒旗风」——是旗子的「旗」（方字旁），不是下棋的「棋」。' }
      ]
    },
    {
      id: 'jiangshangyuzhe', title: '江上渔者', author: '宋 · 范仲淹', icon: '🐟', decor: '⛵', decorName: '小帆船',
      lines: ['江上往来人', '但爱鲈鱼美', '君看一叶舟', '出没风波里'],
      errors: [
        { r: 1, c: 2, wrong: '芦', right: '鲈', short: '「爱鲈鱼」不是「芦」', note: '「但爱鲈鱼美」——是鱼字旁的「鲈」（鲈鱼），不是芦苇的「芦」。' },
        { r: 3, c: 3, wrong: '破', right: '波', short: '「风波里」不是「破」', note: '「出没风波里」——是波浪的「波」（三点水），不是破旧的「破」。' }
      ]
    },
    {
      id: 'shuhuyin', title: '书湖阴先生壁', author: '宋 · 王安石', icon: '🏡', decor: '🌳', decorName: '小梅树',
      lines: ['茅檐长扫净无苔', '花木成畦手自栽', '一水护田将绿绕', '两山排闼送青来'],
      errors: [
        { r: 0, c: 1, wrong: '瞻', right: '檐', short: '「茅檐长」不是「瞻」', note: '「茅檐长扫净无苔」——是木字旁的「檐」（屋檐），不是瞻望的「瞻」。' },
        { r: 1, c: 6, wrong: '裁', right: '栽', short: '「自栽」不是「裁」', note: '「花木成畦手自栽」——是栽种的「栽」，不是裁剪的「裁」。' }
      ]
    },
    {
      id: 'liuyueershiqi', title: '六月二十七日望湖楼醉书', author: '宋 · 苏轼', icon: '⛈️', decor: '💦', decorName: '小水花',
      lines: ['黑云翻墨未遮山', '白雨跳珠乱入船', '卷地风来忽吹散', '望湖楼下水如天'],
      errors: [
        { r: 0, c: 2, wrong: '番', right: '翻', short: '「云翻墨」不是「番」', note: '「黑云翻墨未遮山」——是翻腾的「翻」，不是番号的「番」。' },
        { r: 1, c: 2, wrong: '挑', right: '跳', short: '「雨跳珠」不是「挑」', note: '「白雨跳珠乱入船」——是跳动的「跳」（足字旁），不是挑担的「挑」。' }
      ]
    },
    {
      id: 'huichong', title: '惠崇春江晚景', author: '宋 · 苏轼', icon: '🦆', decor: '🐡', decorName: '小河豚',
      lines: ['竹外桃花三两枝', '春江水暖鸭先知', '蒌蒿满地芦芽短', '正是河豚欲上时'],
      errors: [
        { r: 1, c: 4, wrong: '鸦', right: '鸭', short: '「暖鸭先」不是「鸦」', note: '「春江水暖鸭先知」——是鸭子的「鸭」，不是乌鸦的「鸦」。' },
        { r: 2, c: 5, wrong: '牙', right: '芽', short: '「芦芽短」不是「牙」', note: '「蒌蒿满地芦芽短」——是草字头的「芽」（嫩芽），不是牙齿的「牙」。' }
      ]
    },
    {
      id: 'xiarijueju', title: '夏日绝句', author: '宋 · 李清照', icon: '⚔️', decor: '🗡️', decorName: '小宝剑',
      lines: ['生当作人杰', '死亦为鬼雄', '至今思项羽', '不肯过江东'],
      errors: [
        { r: 0, c: 2, wrong: '做', right: '作', short: '「当作人」不是「做」', note: '「生当作人杰」——是当作的「作」（单人旁），不是做事的「做」。' },
        { r: 2, c: 3, wrong: '向', right: '项', short: '「思项羽」不是「向」', note: '「至今思项羽」——是项羽的「项」，不是方向的「向」。' }
      ]
    },
    {
      id: 'sanqu', title: '三衢道中', author: '宋 · 曾几', icon: '🛤️', decor: '🍋', decorName: '小黄梅',
      lines: ['梅子黄时日日晴', '小溪泛尽却山行', '绿阴不减来时路', '添得黄鹂四五声'],
      errors: [
        { r: 1, c: 2, wrong: '乏', right: '泛', short: '「溪泛尽」不是「乏」', note: '「小溪泛尽却山行」——是泛舟的「泛」（三点水），不是乏力的「乏」。' },
        { r: 3, c: 3, wrong: '丽', right: '鹂', short: '「黄鹂四」不是「丽」', note: '「添得黄鹂四五声」——是黄鹂鸟的「鹂」（鸟字旁），不是美丽的「丽」。' }
      ]
    },
    {
      id: 'shier', title: '示儿', author: '宋 · 陆游', icon: '✉️', decor: '📜', decorName: '小诗卷',
      lines: ['死去元知万事空', '但悲不见九州同', '王师北定中原日', '家祭无忘告乃翁'],
      errors: [
        { r: 0, c: 2, wrong: '原', right: '元', short: '「去元知」不是「原」', note: '「死去元知万事空」——是本来、原本的「元」，不是原野的「原」。' },
        { r: 3, c: 1, wrong: '察', right: '祭', short: '「家祭无」不是「察」', note: '「家祭无忘告乃翁」——是祭祀的「祭」，不是观察的「察」。' }
      ]
    },
    {
      id: 'qiuye', title: '秋夜将晓出篱门迎凉有感', author: '宋 · 陆游', icon: '🌅', decor: '🌄', decorName: '小远山',
      lines: ['三万里河东入海', '五千仞岳上摩天', '遗民泪尽胡尘里', '南望王师又一年'],
      errors: [
        { r: 1, c: 2, wrong: '刃', right: '仞', short: '「千仞岳」不是「刃」', note: '「五千仞岳上摩天」——是单人旁的「仞」（高度单位），不是刀刃的「刃」。' },
        { r: 1, c: 5, wrong: '磨', right: '摩', short: '「上摩天」不是「磨」', note: '「五千仞岳上摩天」——是摩天的「摩」（手字底），不是石磨的「磨」。' }
      ]
    },
    {
      id: 'sishi_q31', title: '四时田园杂兴·其三十一', author: '宋 · 范成大', icon: '🌿', decor: '🥒', decorName: '小黄瓜',
      lines: ['昼出耘田夜绩麻', '村庄儿女各当家', '童孙未解供耕织', '也傍桑阴学种瓜'],
      errors: [
        { r: 0, c: 2, wrong: '云', right: '耘', short: '「出耘田」不是「云」', note: '「昼出耘田夜绩麻」——是耒字旁的「耘」（除草），不是白云的「云」。' },
        { r: 3, c: 1, wrong: '旁', right: '傍', short: '「也傍桑」不是「旁」', note: '「也傍桑阴学种瓜」——是单人旁的「傍」（靠着），不是旁边的「旁」。' }
      ]
    },
    {
      id: 'sishi_q25', title: '四时田园杂兴·其二十五', author: '宋 · 范成大', icon: '🐝', decor: '🥬', decorName: '小青菜',
      lines: ['梅子金黄杏子肥', '麦花雪白菜花稀', '日长篱落无人过', '惟有蜻蜓蛱蝶飞'],
      errors: [
        { r: 1, c: 6, wrong: '希', right: '稀', short: '「花稀」不是「希」', note: '「麦花雪白菜花稀」——是稀少的「稀」（禾木旁），不是希望的「希」。' },
        { r: 3, c: 3, wrong: '挺', right: '蜓', short: '「蜻蜓蛱」不是「挺」', note: '「惟有蜻蜓蛱蝶飞」——是蜻蜓的「蜓」（虫字旁），不是挺立的「挺」。' }
      ]
    },
    {
      id: 'chunri', title: '春日', author: '宋 · 朱熹', icon: '🌷', decor: '🏵️', decorName: '小春花',
      lines: ['胜日寻芳泗水滨', '无边光景一时新', '等闲识得东风面', '万紫千红总是春'],
      errors: [
        { r: 0, c: 4, wrong: '四', right: '泗', short: '「芳泗水」不是「四」', note: '「胜日寻芳泗水滨」——是三点水的「泗」（泗水河），不是数字四。' },
        { r: 0, c: 6, wrong: '宾', right: '滨', short: '「水滨」不是「宾」', note: '「胜日寻芳泗水滨」——是三点水的「滨」（水边），不是宾客的「宾」。' }
      ]
    },
    {
      id: 'guanshu', title: '观书有感', author: '宋 · 朱熹', icon: '📖', decor: '⛲', decorName: '小方塘',
      lines: ['半亩方塘一鉴开', '天光云影共徘徊', '问渠那得清如许', '为有源头活水来'],
      errors: [
        { r: 0, c: 5, wrong: '监', right: '鉴', short: '「一鉴开」不是「监」', note: '「半亩方塘一鉴开」——是镜子的「鉴」（金底），不是监督的「监」。' },
        { r: 1, c: 5, wrong: '排', right: '徘', short: '「共徘徊」不是「排」', note: '「天光云影共徘徊」——是双人旁的「徘」（徘徊），不是排队的「排」。' }
      ]
    },
    {
      id: 'tilinandi', title: '题临安邸', author: '宋 · 林升', icon: '🌆', decor: '🏙️', decorName: '小楼台',
      lines: ['山外青山楼外楼', '西湖歌舞几时休', '暖风熏得游人醉', '直把杭州作汴州'],
      errors: [
        { r: 2, c: 6, wrong: '最', right: '醉', short: '「人醉」不是「最」', note: '「暖风熏得游人醉」——是喝醉、陶醉的「醉」（酉字旁），不是最好的「最」。' },
        { r: 3, c: 5, wrong: '卞', right: '汴', short: '「作汴州」不是「卞」', note: '「直把杭州作汴州」——是三点水的「汴」（汴州），不是姓卞的「卞」。' }
      ]
    },
    {
      id: 'xiangcunsiyue', title: '乡村四月', author: '宋 · 翁卷', icon: '🐛', decor: '🐛', decorName: '小春蚕',
      lines: ['绿遍山原白满川', '子规声里雨如烟', '乡村四月闲人少', '才了蚕桑又插田'],
      errors: [
        { r: 0, c: 1, wrong: '编', right: '遍', short: '「绿遍山」不是「编」', note: '「绿遍山原白满川」——是走之旁的「遍」（到处），不是编写的「编」。' },
        { r: 1, c: 1, wrong: '归', right: '规', short: '「子规声」不是「归」', note: '「子规声里雨如烟」——是子规鸟（杜鹃）的「规」，不是回来的「归」。' }
      ]
    },
    {
      id: 'momei', title: '墨梅', author: '元 · 王冕', icon: '🖋️', decor: '🖋️', decorName: '小墨笔',
      lines: ['我家洗砚池头树', '朵朵花开淡墨痕', '不要人夸好颜色', '只留清气满乾坤'],
      errors: [
        { r: 0, c: 3, wrong: '研', right: '砚', short: '「洗砚池」不是「研」', note: '「我家洗砚池头树」——是石字旁的「砚」（砚台），不是研究的「研」。' },
        { r: 1, c: 5, wrong: '默', right: '墨', short: '「淡墨痕」不是「默」', note: '「朵朵花开淡墨痕」——是墨汁的「墨」（黑土），不是沉默的「默」。' }
      ]
    },
    {
      id: 'shihuiyin', title: '石灰吟', author: '明 · 于谦', icon: '⛰️', decor: '🧱', decorName: '小石砖',
      lines: ['千锤万凿出深山', '烈火焚烧若等闲', '粉骨碎身浑不怕', '要留清白在人间'],
      errors: [
        { r: 0, c: 1, wrong: '垂', right: '锤', short: '「千锤万」不是「垂」', note: '「千锤万凿出深山」——是金字旁的「锤」（锤打），不是垂下的「垂」。' },
        { r: 2, c: 4, wrong: '混', right: '浑', short: '「身浑不」不是「混」', note: '「粉骨碎身浑不怕」——是浑身、全的「浑」（三点水），不是混合的「混」。' }
      ]
    },
    {
      id: 'zhushi', title: '竹石', author: '清 · 郑燮', icon: '🎋', decor: '🎋', decorName: '小翠竹',
      lines: ['咬定青山不放松', '立根原在破岩中', '千磨万击还坚劲', '任尔东西南北风'],
      errors: [
        { r: 2, c: 1, wrong: '摩', right: '磨', short: '「千磨万」不是「摩」', note: '「千磨万击还坚劲」——是磨炼的「磨」（石字底），不是摩天的「摩」。' },
        { r: 2, c: 5, wrong: '艰', right: '坚', short: '「还坚劲」不是「艰」', note: '「千磨万击还坚劲」——是坚强的「坚」（土字底），不是艰难的「艰」。' }
      ]
    },
    {
      id: 'jihai', title: '己亥杂诗', author: '清 · 龚自珍', icon: '✒️', decor: '⚡', decorName: '小风雷',
      lines: ['九州生气恃风雷', '万马齐喑究可哀', '我劝天公重抖擞', '不拘一格降人才'],
      errors: [
        { r: 0, c: 4, wrong: '持', right: '恃', short: '「气恃风」不是「持」', note: '「九州生气恃风雷」——是依靠的「恃」（竖心旁），不是拿着的「持」。' },
        { r: 1, c: 3, wrong: '音', right: '喑', short: '「齐喑究」不是「音」', note: '「万马齐喑究可哀」——是口字旁的「喑」（哑），不是声音的「音」。' }
      ]
    }
  ];

  /* ---------- 奖励：山海衣橱（动物 & 山海经主题装扮物品，独立插画，不叠在猫图上） ---------- */
  const OUTFITS = [
    { id: 'of_tu', name: '兔耳发箍', kind: 'animal', source: '动物朋友 · 兔兔', img: 'assets/outfits/of_tu.png',
      desc: '毛茸茸的长兔耳配一个粉蝴蝶结，戴上就变成蹦蹦跳跳的小兔子！',
      cond: '通关 1 首', need: function () { return doneCount() >= 1; } },
    { id: 'of_hu', name: '虎头帽', kind: 'animal', source: '动物朋友 · 小老虎（传统虎头帽）', img: 'assets/outfits/of_hu.png',
      desc: '圆滚滚的毛绒虎头帽，虎头虎脑、威风又可爱，是民间给宝宝戴的吉祥帽。',
      cond: '通关 2 首', need: function () { return doneCount() >= 2; } },
    { id: 'of_xiong', name: '熊猫围巾', kind: 'animal', source: '动物朋友 · 熊猫', img: 'assets/outfits/of_xiong.png',
      desc: '熊猫头兜帽接一条软绵绵的白围巾，围上它，冬天暖乎乎！',
      cond: '通关 3 首', need: function () { return doneCount() >= 3; } },
    { id: 'of_dan', name: '蛋壳帽', kind: 'animal', source: '动物朋友 · 小鸡', img: 'assets/outfits/of_dan.png',
      desc: '小鸡破壳而出的小帽子：一圈锯齿蛋壳，露出嫩黄色绒毛，萌翻啦！',
      cond: '累计 3 颗星', need: function () { return totalStars() >= 3; } },
    { id: 'of_jiuwei', name: '九尾狐装', kind: 'shj', source: '《山海经·南山经》· 九尾狐', img: 'assets/outfits/of_jiuwei.png',
      desc: '青丘之山有九尾狐——粉白狐耳配九条蓬松大尾巴，仙气满满！',
      cond: '通关 6 首', need: function () { return doneCount() >= 6; } },
    { id: 'of_lushu', name: '鹿蜀鹿角', kind: 'shj', source: '《山海经·南山经》· 鹿蜀', img: 'assets/outfits/of_lushu.png',
      desc: '鹿蜀「其状如马而白首，其文如虎而赤尾」——金色小鹿角配小花和红流苏。',
      cond: '累计 24 颗星', need: function () { return totalStars() >= 24; } },
    { id: 'of_feng', name: '凤凰披风', kind: 'shj', source: '《山海经·南山经》· 凤皇', img: 'assets/outfits/of_feng.png',
      desc: '凤皇「五采而文」——火红、橙金、青蓝的五彩羽翎披风，展开像一双小翅膀。',
      cond: '通关 12 首', need: function () { return doneCount() >= 12; } },
    { id: 'of_long', name: '应龙翅膀', kind: 'shj', source: '《山海经·大荒东经》· 应龙', img: 'assets/outfits/of_long.png',
      desc: '青金渐变的应龙小翅膀，翼边飘着一朵小祥云，背上去巡游四海吧！',
      cond: '累计 75 颗星', need: function () { return totalStars() >= 75; } },
    { id: 'of_wenyao', name: '文鳐挂件', kind: 'shj', source: '《山海经·西山经》· 文鳐鱼', img: 'assets/outfits/of_wenyao.png',
      desc: '文鳐鱼「状如鲤鱼，鱼身而鸟翼」——迷你小飞鱼挂件，见则大穰，带来好运哦！',
      cond: '集齐全部 ' + POEMS.length + ' 张诗签', need: function () { return doneCount() >= POEMS.length; } },
    { id: 'of_feifei', name: '朏朏围脖', kind: 'shj', source: '《山海经·中山经》· 朏朏', img: 'assets/outfits/of_feifei.png',
      desc: '朏朏「状如狸而白尾，有鬣，养之可以已忧」——白绒绒的尾巴围脖，围上烦恼都跑掉！',
      cond: '养满 1 只萌宠', need: function () { return anyPetFull(); } }
  ];
  const OUTFIT_BY_ID = {};
  OUTFITS.forEach(function (o) { OUTFIT_BY_ID[o.id] = o; });

  /* ---------- 奖励：萌宠伙伴（普通动物 6 只靠收诗签；山海经 & 新动物 9 只靠累计星数） ---------- */
  const PET_FEED_COST = 20, PET_HEARTS_MAX = 5, PET_FEED_REWARD = 60, PET_MEET_GIFT = 30;
  const PETS = [
    { id: 'hamster', emoji: '🐹', img: 'assets/pets/hamster.png', name: '仓鼠团子', kind: 'animal', unlockBy: 'done', need: 1, line: '吱吱！团子来陪你背诗啦～', feed: '啊呜啊呜，瓜子真香！' },
    { id: 'rabbit', emoji: '🐰', img: 'assets/pets/rabbit.png', name: '雪球兔兔', kind: 'animal', unlockBy: 'done', need: 2, line: '蹦蹦！兔兔来报到！', feed: '胡萝卜，咔嚓咔嚓！' },
    { id: 'chick', emoji: '🐣', img: 'assets/pets/chick.png', name: '蛋黄小鸡', kind: 'animal', unlockBy: 'done', need: 4, line: '叽叽！小鸡破壳啦！', feed: '小米粒，一口一个！' },
    { id: 'puppy', emoji: '🐶', img: 'assets/pets/puppy.png', name: '奶糖小狗', kind: 'animal', unlockBy: 'done', need: 7, line: '汪汪！小狗摇尾巴！', feed: '骨头饼干，好香！' },
    { id: 'fox', emoji: '🦊', img: 'assets/pets/fox.png', name: '橘子狐狸', kind: 'animal', unlockBy: 'done', need: 10, line: '狐狸眼一弯，笑啦！', feed: '一颗甜橘子，谢谢！' },
    { id: 'panda', emoji: '🐼', img: 'assets/pets/panda.png', name: '糯米熊猫', kind: 'animal', unlockBy: 'done', need: 14, line: '咚咚！熊猫来凑热闹！', feed: '嫩竹子，好脆好甜！' },
    { id: 'ciwei', img: 'assets/pets/ciwei.png', name: '刺猬果果', kind: 'animal', unlockBy: 'stars', need: 3, line: '背着小红苹果滚过来啦！', feed: '咔嚓咔嚓，苹果真甜！' },
    { id: 'feifei', img: 'assets/pets/feifei.png', name: '朏朏', kind: 'shj', from: '《山海经·中山经》', unlockBy: 'stars', need: 12, line: '养之可以已忧——烦恼都跑光啦！', feed: '吃一口小果子，忧愁不见啦！' },
    { id: 'jiuwei', img: 'assets/pets/jiuwei.png', name: '九尾小狐', kind: 'shj', from: '《山海经·南山经》', unlockBy: 'stars', need: 24, line: '青丘九尾狐，九条尾巴摇呀摇～', feed: '香香的烤鱼干，最爱啦！' },
    { id: 'qie', img: 'assets/pets/qie.png', name: '企鹅团团', kind: 'animal', unlockBy: 'stars', need: 40, line: '摇摇摆摆走过来啦！', feed: '小鱼干一口吞！' },
    { id: 'lushu', img: 'assets/pets/lushu.png', name: '鹿蜀', kind: 'shj', from: '《山海经·南山经》', unlockBy: 'stars', need: 60, line: '叫声像唱歌的鹿蜀来啦！', feed: '嫩青草，咿呀唱起来！' },
    { id: 'chenghuang', img: 'assets/pets/chenghuang.png', name: '乘黄', kind: 'shj', from: '《山海经·西山经》', unlockBy: 'stars', need: 85, line: '背上有小角，乘之寿二千岁～', feed: '金灿灿的果子，真好吃！' },
    { id: 'wenyao', img: 'assets/pets/wenyao.png', name: '文鳐鱼', kind: 'shj', from: '《山海经·西山经》', unlockBy: 'stars', need: 110, line: '长着翅膀的小飞鱼来啦！', feed: '亮晶晶的小水珠！' },
    { id: 'jingwei', img: 'assets/pets/jingwei.png', name: '精卫', kind: 'shj', from: '《山海经·北山经》', unlockBy: 'stars', need: 140, line: '衔着小石子的精卫来啦！', feed: '一颗小谷粒，谢谢！' },
    { id: 'xiaolu', img: 'assets/pets/xiaolu.png', name: '小鹿斑斑', kind: 'animal', unlockBy: 'stars', need: 154, line: '集齐 154 颗星的终极大奖！', feed: '嫩树叶，好香呀！' }
  ];
  const PET_BY_ID = {};
  PETS.forEach(function (pt) { PET_BY_ID[pt.id] = pt; });

  /* ---------- 小窝家具（墨点商店购买）+ 自由摆放（2026-12-20 小窝改版：15 件手绘风 SVG 家具） ---------- */
  const STARTER_FURNI = ['chair', 'vase'];
  const FURNI = [
    { id: 'chair', emoji: '🪑', name: '小椅子', price: 30, size: 34 },
    { id: 'vase', emoji: '🌷', name: '小花瓶', price: 35, size: 30 },
    { id: 'teapot', emoji: '🫖', name: '小茶壶', price: 35, size: 32 },
    { id: 'kite', emoji: '🪁', name: '小风筝', price: 35, size: 32 },
    { id: 'lamp', emoji: '💡', name: '小台灯', price: 40, size: 32 },
    { id: 'abacus', emoji: '🧮', name: '小算盘', price: 40, size: 32 },
    { id: 'fuzi', emoji: '🧧', name: '小福字', price: 45, size: 32 },
    { id: 'yueqin', emoji: '🪕', name: '小月琴', price: 50, size: 34 },
    { id: 'clock', emoji: '🕰️', name: '小座钟', price: 55, size: 34 },
    { id: 'cabinet', emoji: '🗄️', name: '小书柜', price: 70, size: 40 },
    { id: 'sofa', emoji: '🛋️', name: '小软榻', price: 90, size: 44 },
    { id: 'bed', emoji: '🛏️', name: '小木床', price: 100, size: 44 },
    { id: 'nest', emoji: '🪺', name: '小软窝', price: 25, size: 40 },
    { id: 'bowl', emoji: '🥣', name: '小食盆', price: 25, size: 28 },
    { id: 'yarn', emoji: '🧶', name: '毛线球', price: 45, size: 28 }
  ];
  const FURNI_BY_ID = {};
  FURNI.forEach(function (f) { FURNI_BY_ID[f.id] = f; });
  /* 15 件小窝家具手绘风 SVG（与粉色贴纸 UI 同一套描边/配色，不依赖外部图片，零违和感） */
  const FURNI_ART = {
    chair: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="15" y="9" width="34" height="29" rx="10" fill="#f7c993"/><rect x="19" y="13" width="26" height="19" rx="7" fill="#fff4e2"/><path d="M32 25.5c-4-3.8-8-1-6 2.5 1 2 4 3.8 6 5 2-1.2 5-3 6-5 2-3.5-2-6.3-6-2.5z" fill="#ff8fae" stroke="none"/><rect x="8" y="32" width="48" height="16" rx="8" fill="#ffb3cc"/><path d="M14 36h10" stroke="#fff" stroke-width="2.4" opacity=".8"/><rect x="15" y="47" width="7" height="11" rx="3.5" fill="#e8b78a"/><rect x="42" y="47" width="7" height="11" rx="3.5" fill="#e8b78a"/></g></svg>',
    vase: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M27 23c-1-6 2-10 2-13M37 23c1-6-2-10-2-13M31 36c-2-9-6-12-6-18M33 36c2-9 7-12 7-18" fill="none" stroke="#6fbf9c"/><circle cx="23" cy="15" r="5" fill="#ffb3cc"/><circle cx="23" cy="15" r="1.8" fill="#ffe08a" stroke="none"/><circle cx="43" cy="14" r="5" fill="#ffe08a"/><path d="M38 14c1-5 9-5 10 0" fill="#ffb3cc"/><path d="M22 35h20c1 4 5 6 5 11 0 6-6 10-15 10s-15-4-15-10c0-5 4-7 5-11z" fill="#fff4e2"/><path d="M20 44c4 3 20 3 24 0" fill="none" stroke="#ffb3cc" stroke-width="3"/><path d="M24 38c-1 4 0 8 1 11" fill="none" stroke="#fff" stroke-width="2.4" opacity=".9"/></g></svg>',
    teapot: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M31 17c-2-4 2-6 0-10M37 17c-2-4 2-6 0-10" fill="none" stroke="#f0a6bd"/><path d="M12 36c5-6 10-6 13-3" fill="none"/><path d="M48 31c9 0 9 13 0 13" fill="none"/><ellipse cx="32" cy="40" rx="19" ry="14" fill="#fff4e2"/><path d="M16 37c6 4 26 4 32 0" fill="none" stroke="#ffb3cc" stroke-width="2.4"/><path d="M24 26c0-4 16-4 16 0" fill="#bdeede"/><rect x="26" y="22" width="12" height="5" rx="2.5" fill="#ffb3cc"/><circle cx="32" cy="20" r="3.4" fill="#ffe08a"/><circle cx="25" cy="43" r="2.2" fill="#ff8fae" stroke="none"/><circle cx="39" cy="43" r="2.2" fill="#ff8fae" stroke="none"/><path d="M21 52h22" stroke="#e8b78a" stroke-width="3"/></g></svg>',
    kite: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M32 47c3 5 0 8 3 12" fill="none"/><path d="M33 52l5 2-5 2z" fill="#ffe08a"/><path d="M36 57l-5 2 5 2z" fill="#bdeede"/><path d="M32 5l20 18-20 21-20-21z" fill="#ffb3cc"/><path d="M32 5l20 18H32z" fill="#ffe9a8"/><path d="M32 44l20-21H32z" fill="#fff4e2"/><path d="M32 5v39M12 23h40" fill="none"/></g></svg>',
    lamp: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="30" r="20" fill="#fff2bf" opacity=".65" stroke="none"/><rect x="29" y="30" width="6" height="20" rx="3" fill="#e8b78a"/><ellipse cx="32" cy="53" rx="14" ry="5" fill="#e8b78a"/><path d="M18 29l5-17h18l5 17z" fill="#ffe08a"/><path d="M23 12h18" stroke-width="2.6"/><path d="M20 24c7 3 17 3 24 0" fill="none" stroke="#ffb3cc" stroke-width="2.6"/><path d="M32 28.5c-2.4-2-4.6-.4-3.4 1.6.6 1 2.2 2 3.4 2.8 1.2-.8 2.8-1.8 3.4-2.8 1.2-2-1-3.6-3.4-1.6z" fill="#ff8fae" stroke="none"/></g></svg>',
    abacus: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="14" width="48" height="36" rx="8" fill="#f7c993"/><rect x="13" y="19" width="38" height="26" rx="4" fill="#fff7ea"/><path d="M13 27h38M13 35.5h38" stroke="#d9b28c" stroke-width="1.8"/><circle cx="22" cy="23" r="3.2" fill="#ffb3cc"/><circle cx="37" cy="23" r="3.2" fill="#ffb3cc"/><circle cx="45" cy="23" r="3.2" fill="#ffe08a"/><circle cx="19" cy="31.5" r="3.2" fill="#bdeede"/><circle cx="27" cy="31.5" r="3.2" fill="#bdeede"/><circle cx="43" cy="31.5" r="3.2" fill="#ffb3cc"/><circle cx="25" cy="40" r="3.2" fill="#ffe08a"/><circle cx="41" cy="40" r="3.2" fill="#bcdcff"/><rect x="14" y="50" width="7" height="6" rx="3" fill="#e8b78a"/><rect x="43" y="50" width="7" height="6" rx="3" fill="#e8b78a"/></g></svg>',
    fuzi: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M32 5l25 27-25 27L7 32z" fill="#ef6a86"/><path d="M32 11l19 21-19 21-19-21z" fill="none" stroke="#ffe08a" stroke-width="1.8" stroke-dasharray="4 3"/><text x="32" y="40" text-anchor="middle" font-size="23" font-family="Kaiti SC, STKaiti, KaiTi, serif" font-weight="700" fill="#ffe08a" stroke="none">福</text><circle cx="32" cy="8" r="2.6" fill="#ffe08a"/></g></svg>',
    yueqin: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="28.5" y="7" width="7" height="22" rx="3.5" fill="#d49a6a"/><rect x="25" y="5" width="14" height="6" rx="3" fill="#f7c993"/><circle cx="24" cy="9" r="2.4" fill="#ffe08a"/><circle cx="40" cy="9" r="2.4" fill="#ffe08a"/><circle cx="32" cy="40" r="16" fill="#f7c993"/><circle cx="32" cy="40" r="10.5" fill="#fff4e2"/><path d="M29.5 10v38M34.5 10v38" stroke="#b65c79" stroke-width="1.2"/><rect x="27" y="44" width="10" height="3.5" rx="1.7" fill="#e8b78a"/><path d="M32 56v3" fill="none"/><path d="M28.5 58l3.5 3 3.5-3" fill="#ef6a86"/><circle cx="23" cy="36" r="2" fill="#ffb3cc" stroke="none"/><circle cx="41" cy="44" r="2" fill="#bdeede" stroke="none"/></g></svg>',
    clock: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="18" cy="15" r="6" fill="#ffe08a"/><circle cx="46" cy="15" r="6" fill="#ffe08a"/><rect x="15" y="51" width="8" height="7" rx="3" fill="#ffb3cc"/><rect x="41" y="51" width="8" height="7" rx="3" fill="#ffb3cc"/><circle cx="32" cy="34" r="20" fill="#ffd9e6"/><circle cx="32" cy="34" r="15" fill="#fffaf5"/><path d="M32 34V24M32 34l7 4" fill="none" stroke-width="2.6"/><circle cx="32" cy="34" r="2.2" fill="#ef6a86"/><circle cx="32" cy="23" r="1.3" fill="#b65c79" stroke="none"/><circle cx="43" cy="34" r="1.3" fill="#b65c79" stroke="none"/><circle cx="32" cy="45" r="1.3" fill="#b65c79" stroke="none"/><circle cx="21" cy="34" r="1.3" fill="#b65c79" stroke="none"/></g></svg>',
    cabinet: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="10" y="8" width="44" height="48" rx="8" fill="#e8b78a"/><rect x="15" y="13" width="34" height="15" rx="4" fill="#fff7ea"/><rect x="15" y="33" width="34" height="18" rx="4" fill="#fff7ea"/><rect x="17" y="16" width="5" height="12" rx="1.5" fill="#ffb3cc"/><rect x="23" y="18" width="4" height="10" rx="1.5" fill="#bdeede"/><rect x="28" y="15" width="5" height="13" rx="1.5" fill="#ffe08a"/><rect x="34" y="19" width="4" height="9" rx="1.5" fill="#bcdcff"/><path d="M41 28c0-6 7-6 7 0" fill="#6fbf9c"/><rect x="39" y="24" width="9" height="5" rx="2" fill="#ffb3cc"/><rect x="18" y="38" width="12" height="4" rx="2" fill="#ffb3cc"/><rect x="19" y="43" width="12" height="4" rx="2" fill="#bdeede"/><rect x="35" y="40" width="8" height="7" rx="2" fill="#ffe08a"/></g></svg>',
    sofa: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="10" y="14" width="44" height="28" rx="12" fill="#ffb3cc"/><rect x="17" y="20" width="13" height="13" rx="6" fill="#ffd9e6"/><rect x="34" y="20" width="13" height="13" rx="6" fill="#ffd9e6"/><rect x="6" y="32" width="52" height="17" rx="8.5" fill="#ff9db8"/><rect x="4" y="25" width="10" height="21" rx="5" fill="#ffd9e6"/><rect x="50" y="25" width="10" height="21" rx="5" fill="#ffd9e6"/><path d="M32 35.5c-4-3.8-8-1-6 2.2 1 1.9 4 3.6 6 4.8 2-1.2 5-2.9 6-4.8 2-3.2-2-6-6-2.2z" fill="#ffe08a"/><rect x="12" y="49" width="6" height="8" rx="3" fill="#e8b78a"/><rect x="46" y="49" width="6" height="8" rx="3" fill="#e8b78a"/></g></svg>',
    bed: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="7" y="10" width="12" height="38" rx="6" fill="#f7c993"/><rect x="45" y="32" width="11" height="21" rx="5" fill="#f7c993"/><rect x="14" y="32" width="38" height="15" rx="7" fill="#fff4e2"/><rect x="17" y="25" width="17" height="12" rx="5" fill="#fffaf5"/><path d="M27 35h24c3 0 4 2 4 4v6c0 2-1 4-4 4H27c-2 0-4-2-4-4v-6c0-2 2-4 4-4z" fill="#ffb3cc"/><path d="M25 39h30" stroke="#fff4e2" stroke-width="2.4"/><path d="M37 45.5c-2.6-2.6-5.4-.8-4 1.4.7 1.2 2.7 2.4 4 3.2 1.3-.8 3.3-2 4-3.2 1.4-2.2-1.4-4-4-1.4z" fill="#fff" stroke="none"/><path d="M13 48v8M50 48v8" stroke-width="2.6"/><path d="M9 14c2-2 6-2 8 0" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/></g></svg>',
    nest: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M8 33c0 13 10 23 24 23s24-10 24-23z" fill="#f2c9a0"/><path d="M13 40c6 3 12 4 19 4s13-1 19-4M11 47c7 3 13 5 21 5s14-2 21-5" fill="none" stroke="#d9a877" stroke-width="1.8"/><ellipse cx="32" cy="32" rx="24" ry="10" fill="#ffd9e6"/><ellipse cx="32" cy="31" rx="17" ry="6" fill="#fff4e2"/><path d="M32 33.5c-2.4-2.2-4.8-.6-3.6 1.2.6 1 2.4 2 3.6 2.8 1.2-.8 3-1.8 3.6-2.8 1.2-1.8-1.2-3.4-3.6-1.2z" fill="#ff8fae" stroke="none"/><path d="M50 36c4 0 5-4 3-7" fill="none" stroke="#ffb3cc" stroke-width="2.4"/></g></svg>',
    bowl: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M10 30h44c0 13-9 22-22 22S10 43 10 30z" fill="#ffb3cc"/><ellipse cx="32" cy="30" rx="22" ry="7" fill="#fff7ea"/><path d="M14 33c1 8 5 13 10 16" fill="none" stroke="#fff" stroke-width="2.4" opacity=".8"/><circle cx="25" cy="29" r="3" fill="#e8b78a" stroke-width="1.6"/><circle cx="33" cy="27" r="3" fill="#d49a6a" stroke-width="1.6"/><circle cx="41" cy="30" r="3" fill="#e8b78a" stroke-width="1.6"/><circle cx="32" cy="43" r="4" fill="#fff" stroke="none"/><circle cx="25" cy="39.5" r="2" fill="#fff" stroke="none"/><circle cx="31" cy="37.5" r="2" fill="#fff" stroke="none"/><circle cx="37" cy="37.5" r="2" fill="#fff" stroke="none"/><circle cx="42" cy="40" r="2" fill="#fff" stroke="none"/><rect x="22" y="53" width="20" height="5" rx="2.5" fill="#ffd9e6"/></g></svg>',
    yarn: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M42 45c6 5 11 3 15 8" fill="none" stroke="#ff8fae"/><path d="M28 19c-10 0-17 8-17 17s8 17 17 17 18-7 18-17-8-17-18-17z" fill="#ffb3cc"/><path d="M15 32c8 4 20 3 28-4M13 42c10 2 24-2 32-12M20 50c8-1 18-7 23-16M31 53c4-6 6-14 4-20" fill="none" stroke="#fff" stroke-width="1.8" opacity=".85"/><path d="M43 11l12 9M50 8l-9 12" stroke="#e8b78a" stroke-width="3"/><circle cx="55" cy="20" r="2.6" fill="#ffe08a"/><circle cx="41" cy="8" r="2.6" fill="#ffe08a"/></g></svg>'
  };
  function furniSvg(id) { return FURNI_ART[id] || ''; }
  const ROOM_REF_W = 351, ROOM_REF_H = 553;
  const ROOM_DECOR_MAX = 12; // 诗签展示墙最多同时摆 12 枚（6 × 2，最新点亮的），其余收在诗签册里可随时换着摆
  // 12 个诗签展示位（中心点 %：6 列 × 2 排）
  const DECOR_SLOTS = [
    { x: 13.3, y: 31.5 }, { x: 28, y: 31.5 }, { x: 42.7, y: 31.5 }, { x: 57.3, y: 31.5 }, { x: 72, y: 31.5 }, { x: 86.7, y: 31.5 },
    { x: 13.3, y: 47.5 }, { x: 28, y: 47.5 }, { x: 42.7, y: 47.5 }, { x: 57.3, y: 47.5 }, { x: 72, y: 47.5 }, { x: 86.7, y: 47.5 }
  ];
  // 15 件家具默认位（地板区：上排 7 件、两侧各 4 件，避开中间诗喵与底部萌宠）
  const FURNI_SLOTS = [
    { x: 8, y: 68 }, { x: 22, y: 68 }, { x: 36, y: 68 }, { x: 50, y: 68 }, { x: 64, y: 68 }, { x: 78, y: 68 },
    { x: 92, y: 68 }, { x: 10, y: 79.5 }, { x: 26, y: 79.5 }, { x: 74, y: 79.5 }, { x: 90, y: 79.5 }, { x: 10, y: 89.5 },
    { x: 26, y: 89.5 }, { x: 74, y: 89.5 }, { x: 90, y: 89.5 }
  ];

  /* ---------- 小窝皮肤（P0-5 提案 B：10 件墨点消耗口；墙纸/地板/窗帘/墙饰，可购买、可切换，默认原样式） ---------- */
  const SKIN_CATS = [
    { id: 'wall', label: '墙纸', icon: '🧱' },
    { id: 'floor', label: '地板', icon: '🪵' },
    { id: 'curtain', label: '窗帘', icon: '🪟' },
    { id: 'decor', label: '墙饰', icon: '🖼️' }
  ];
  const SKINS = [
    { id: 'wp_cream', cat: 'wall', kind: '墙纸', name: '奶油格纹墙纸', price: 300 },
    { id: 'wp_star', cat: 'wall', kind: '墙纸', name: '夜空星点墙纸', price: 450 },
    { id: 'wp_flower', cat: 'wall', kind: '墙纸', name: '樱粉花墙墙纸', price: 600 },
    { id: 'fl_wood', cat: 'floor', kind: '地板', name: '浅木纹地板', price: 300 },
    { id: 'fl_tile', cat: 'floor', kind: '地板', name: '奶油砖地板', price: 450 },
    { id: 'fl_sakura', cat: 'floor', kind: '地板', name: '樱花木地板', price: 600 },
    { id: 'ct_pink', cat: 'curtain', kind: '窗帘', name: '粉纱窗帘', price: 300 },
    { id: 'ct_star', cat: 'curtain', kind: '窗帘', name: '星星窗帘', price: 450 },
    { id: 'wd_moon', cat: 'decor', kind: '墙饰', name: '月亮挂灯', price: 600 },
    { id: 'wd_frame', cat: 'decor', kind: '墙饰', name: '诗签大画框', price: 800 }
  ];
  const SKIN_BY_ID = {};
  SKINS.forEach(function (sk) { SKIN_BY_ID[sk.id] = sk; });
  function defaultSkins() { return { owned: [], wall: '', floor: '', curtain: '', decor: '' }; }
  function activeSkinId(cat) {
    const id = save.skins && save.skins[cat];
    const sk = SKIN_BY_ID[id];
    return (sk && sk.cat === cat && save.skins.owned.indexOf(id) !== -1) ? id : '';
  }
  function roomSkinClasses() {
    return SKIN_CATS.map(function (c) { const id = activeSkinId(c.id); return id ? 'skin-' + c.id + '-' + id : ''; }).filter(Boolean).join(' ');
  }

  /* ---------- 里程碑（P0-5 提案 B：每 7 首相框贴纸 ×11、每 21 首/终章小屋大摆件 ×4） ---------- */
  const MILESTONE_SMALL = [7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77];
  const MILESTONE_BIG = [
    { at: 21, id: 'mg_shrine', name: '小诗龛', desc: '收齐 21 首诗的小屋大摆件' },
    { at: 42, id: 'mg_lamp', name: '月光落地灯', desc: '收齐 42 首诗的小屋大摆件' },
    { at: 63, id: 'mg_scroll', name: '诗卷大挂轴', desc: '收齐 63 首诗的小屋大摆件' },
    { at: 77, id: 'mg_plaque', name: '终章诗匾', desc: '集齐 77 首诗的终章大摆件' }
  ];
  const MILESTONE_BIG_BY_AT = {};
  MILESTONE_BIG.forEach(function (m) { MILESTONE_BIG_BY_AT[m.at] = m; });
  function defaultMilestones() { return { small: [], big: [] }; }
  function milestoneStateFor(done) {
    return {
      small: MILESTONE_SMALL.filter(function (n) { return done >= n; }),
      big: MILESTONE_BIG.filter(function (m) { return done >= m.at; }).map(function (m) { return m.at; })
    };
  }
  function stickerColors(idx) {
    return ['#ffe3ee', '#fff3c4', '#dcf7ef', '#e3ebff', '#ffe8d6', '#f3e4ff'][idx % 6];
  }
  function msStickerSvg(at, idx) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
      '<rect x="8" y="8" width="48" height="48" rx="12" fill="' + stickerColors(idx) + '"/>' +
      '<rect x="14" y="14" width="36" height="36" rx="7" fill="#fffdf8"/>' +
      '<path d="M19 19h6M39 19h6M19 45h6M39 45h6" stroke="#ffb3cc" stroke-width="2.4"/>' +
      '<text x="32" y="34" text-anchor="middle" font-size="17" font-family="Kaiti SC, STKaiti, KaiTi, serif" font-weight="700" fill="#c13a6b" stroke="none">' + at + '</text>' +
      '<text x="32" y="44" text-anchor="middle" font-size="7" font-family="-apple-system, PingFang SC, sans-serif" font-weight="800" fill="#b65c79" stroke="none">首纪念</text>' +
      '<path d="M32 4l2.3 4.7 5 .7-3.6 3.5.8 5-4.5-2.4-4.5 2.4.8-5-3.6-3.5 5-.7z" fill="#ffe08a" stroke-width="1.6"/>' +
      '</g></svg>';
  }
  const MILESTONE_BIG_ART = {
    mg_shrine: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 22L32 8l20 14" fill="#ffb3cc"/><rect x="15" y="22" width="34" height="33" rx="8" fill="#fff4e2"/><path d="M32 13l8 6H24z" fill="#ffe08a"/><rect x="24" y="30" width="16" height="19" rx="4" fill="#fffdf8"/><path d="M32 33v11M28 37h8" stroke="#c13a6b" stroke-width="2"/><circle cx="20" cy="47" r="3" fill="#ffe08a"/><circle cx="44" cy="47" r="3" fill="#ffb3cc"/><rect x="11" y="53" width="42" height="6" rx="3" fill="#f7c993"/></g></svg>',
    mg_lamp: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="18" r="14" fill="#fff2bf" opacity=".75" stroke="none"/><path d="M38 7a12 12 0 1 0 0 22 10 10 0 0 1 0-22z" fill="#ffe08a"/><path d="M32 30v22" stroke="#c98a5a" stroke-width="3"/><path d="M22 55h20l-4-6H26z" fill="#f7c993"/><ellipse cx="32" cy="56" rx="13" ry="4" fill="#e8b78a"/><path d="M46 12l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff" stroke-width="1.5"/></g></svg>',
    mg_scroll: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M27 7h10" stroke-width="2.6"/><rect x="16" y="10" width="32" height="44" rx="5" fill="#fff7e6"/><rect x="12" y="8" width="40" height="7" rx="3.5" fill="#f7c993"/><rect x="12" y="49" width="40" height="7" rx="3.5" fill="#f7c993"/><path d="M23 20h18M23 26h18M23 32h18M23 38h12" stroke="#c13a6b" stroke-width="1.8"/><circle cx="42" cy="43" r="4.5" fill="#ef6a86" stroke="#fff" stroke-width="1.4"/><path d="M42 40v6M39.5 43h5" stroke="#fff" stroke-width="1.4"/></g></svg>',
    mg_plaque: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#b65c79" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="7" y="15" width="50" height="36" rx="9" fill="#ef6a86"/><rect x="12" y="20" width="40" height="26" rx="5" fill="none" stroke="#ffe08a" stroke-width="2" stroke-dasharray="4 3"/><text x="32" y="36" text-anchor="middle" font-size="15" font-family="Kaiti SC, STKaiti, KaiTi, serif" font-weight="700" fill="#ffe08a" stroke="none">终章</text><circle cx="32" cy="10" r="3" fill="#ffe08a"/><path d="M18 51l-5 5M46 51l5 5" stroke="#f7c993" stroke-width="3"/></g></svg>'
  };
  function msBigSvg(at) { const m = MILESTONE_BIG_BY_AT[at]; return m ? (MILESTONE_BIG_ART[m.id] || '') : ''; }
  function milestoneCardsHtml(scope) {
    const ms = save.milestones || defaultMilestones();
    const bigHtml = MILESTONE_BIG.map(function (m) {
      const on = ms.big.indexOf(m.at) !== -1;
      return '<div class="ms-big-card' + (on ? ' on' : '') + '" data-at="' + m.at + '" title="' + (on ? m.name + ' · ' + m.desc : '收齐 ' + m.at + ' 首解锁') + '">' +
        '<span class="ms-art">' + MILESTONE_BIG_ART[m.id] + '</span>' +
        '<span class="ms-nm">' + U.esc(m.name) + '</span>' +
        '<span class="ms-at">' + (on ? '已获得' : '第 ' + m.at + ' 首') + '</span>' +
      '</div>';
    }).join('');
    const stickerHtml = MILESTONE_SMALL.map(function (at, idx) {
      const on = ms.small.indexOf(at) !== -1;
      return '<div class="ms-sticker-card' + (on ? ' on' : '') + '" data-at="' + at + '" title="' + (on ? '限定诗签相框贴纸 · 第 ' + at + ' 首' : '收齐 ' + at + ' 首解锁') + '">' +
        '<span class="ms-art">' + msStickerSvg(at, idx) + '</span>' +
        '<span class="ms-at">' + (on ? '第 ' + at + ' 首' : '未解锁') + '</span>' +
      '</div>';
    }).join('');
    return '<div class="ms-panel ' + scope + '" id="' + (scope === 'room' ? 'msShelf' : 'msBook') + '">' +
      '<div class="ms-big-row">' + bigHtml + '</div>' +
      '<div class="ms-sticker-row">' + stickerHtml + '</div>' +
    '</div>';
  }
  function skinPreviewHtml(sk) {
    return '<span class="sk-sw sk-' + sk.id + '" aria-hidden="true"></span>';
  }
  function skinShopHtml() {
    return SKIN_CATS.map(function (cat) {
      const active = activeSkinId(cat.id);
      const cards = ['<button type="button" class="skin-card owned sk-default' + (active === '' ? ' on' : '') + '" data-apply="' + cat.id + ':">' +
        '<span class="sk-sw sk-default">' + cat.icon + '</span><span class="sk-nm">原样式</span><span class="fc-st">' + (active === '' ? '使用中' : '点击使用') + '</span></button>'];
      SKINS.filter(function (sk) { return sk.cat === cat.id; }).forEach(function (sk) {
        if (save.skins.owned.indexOf(sk.id) !== -1) {
          const on = active === sk.id;
          cards.push('<button type="button" class="skin-card owned' + (on ? ' on' : '') + '" data-apply="' + cat.id + ':' + sk.id + '" data-sid="' + sk.id + '">' +
            '<span class="sk-sw sk-' + sk.id + '" aria-hidden="true"></span>' +
            '<span class="sk-nm">' + U.esc(sk.name) + '</span>' +
            '<span class="fc-st">' + (on ? '使用中' : '点击使用') + '</span></button>');
        } else {
          cards.push('<div class="skin-card locked" data-sid="' + sk.id + '">' +
            '<span class="sk-sw sk-' + sk.id + '" aria-hidden="true"></span>' +
            '<span class="sk-nm">' + U.esc(sk.name) + '</span>' +
            '<button type="button" class="skin-buy" data-buysid="' + sk.id + '">🖋 ' + sk.price + '</button></div>');
        }
      });
      return '<div class="skin-cat" data-cat="' + cat.id + '">' +
        '<div class="skin-cat-title">' + cat.icon + ' ' + cat.label + '</div>' +
        '<div class="skin-grid">' + cards.join('') + '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- 存档 ---------- */
  function defaultTut() { return { home: false, a: false, b: false, done: false, skipped: false }; }
  function defaultSave() { return { ink: 0, cleared: 1, poems: {}, pets: {}, showOutfit: '', showPet: '', petOutfits: {}, furni: STARTER_FURNI.slice(), room: { custom: false, layout: {} }, tut: defaultTut(), skins: defaultSkins(), milestones: defaultMilestones() }; }
  function tutActive() { return !save.tut.done && !save.tut.skipped; }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          const out = defaultSave();
          out.ink = Math.max(0, parseInt(s.ink, 10) || 0);
          out.cleared = Math.max(1, Math.min(POEMS.length, parseInt(s.cleared, 10) || 1));
          out.poems = (s.poems && typeof s.poems === 'object') ? s.poems : {};
          out.pets = (s.pets && typeof s.pets === 'object') ? s.pets : {};
          out.showOutfit = typeof s.showOutfit === 'string' ? s.showOutfit : '';
          out.showPet = typeof s.showPet === 'string' ? s.showPet : '';
          out.petOutfits = {};
          if (s.petOutfits && typeof s.petOutfits === 'object') {
            Object.keys(s.petOutfits).forEach(function (k) { if (typeof s.petOutfits[k] === 'string') out.petOutfits[k] = s.petOutfits[k]; });
          }
          // 2026-12-20 新手引导（旧档缺 tut 字段自动补默认，不影响原存档键名/进度）
          const t = (s.tut && typeof s.tut === 'object') ? s.tut : {};
          out.tut = { home: !!t.home, a: !!t.a, b: !!t.b, done: !!t.done, skipped: !!t.skipped };
          // 2026-12-20 P0-5 提案 B：小窝皮肤（旧档默认原样式、不自动扣费）
          out.skins = defaultSkins();
          if (s.skins && typeof s.skins === 'object') {
            if (Array.isArray(s.skins.owned)) {
              out.skins.owned = s.skins.owned.filter(function (id, idx, arr) { return !!SKIN_BY_ID[id] && arr.indexOf(id) === idx; });
            }
            SKIN_CATS.forEach(function (c) {
              const id = s.skins[c.id], sk = SKIN_BY_ID[id];
              if (typeof id === 'string' && sk && sk.cat === c.id && out.skins.owned.indexOf(id) !== -1) out.skins[c.id] = id;
            });
          }
          // 2026-12-20 P0-5 提案 B：里程碑（旧档按已收诗签数自动补齐，不改存档键名）
          out.milestones = defaultMilestones();
          // 2026-12-19 小窝家具 / 自由布局（旧档缺字段补默认）
          out.furni = Array.isArray(s.furni)
            ? s.furni.filter(function (id, idx, arr) { return !!FURNI_BY_ID[id] && arr.indexOf(id) === idx; })
            : STARTER_FURNI.slice();
          out.room = { custom: false, layout: {} };
          if (s.room && typeof s.room === 'object') {
            out.room.custom = !!s.room.custom;
            const lay = s.room.layout;
            if (lay && typeof lay === 'object') {
              let decorKept = 0;
              Object.keys(lay).forEach(function (k) {
                let ownedKey = false;
                if (k.charAt(0) === 'd') {
                  const n = parseInt(k.slice(1), 10);
                  ownedKey = ('d' + n === k) && n >= 0 && n < POEMS.length && !!out.poems[POEMS[n].id];
                  if (ownedKey && decorKept >= ROOM_DECOR_MAX) return;
                  if (ownedKey) decorKept++;
                } else if (k.slice(0, 2) === 'f_') {
                  ownedKey = !!FURNI_BY_ID[k.slice(2)] && out.furni.indexOf(k.slice(2)) !== -1;
                }
                if (!ownedKey) return;
                const p = lay[k];
                if (!p || typeof p !== 'object') return;
                const x = Number(p.x), y = Number(p.y);
                if (!isFinite(x) || !isFinite(y)) return;
                out.room.layout[k] = { x: U.clamp(x, 0, 100), y: U.clamp(y, 0, 100) };
              });
            }
          }
          let doneN = 0;
          POEMS.forEach(function (p) { if (out.poems[p.id]) doneN++; });
          out.milestones = milestoneStateFor(doneN);
          return out;
        }
      }
    } catch (e) {}
    return defaultSave();
  }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  let save = loadSave();

  function isDone(i) { return !!save.poems[POEMS[i].id]; }
  function isUnlocked(i) { return i < save.cleared; }
  function bestStars(i) { const r = save.poems[POEMS[i].id]; return (r && r.stars) || 0; }
  function decorCount() { return POEMS.reduce((n, _, i) => n + (isDone(i) ? 1 : 0), 0); }
  function doneCount() { return decorCount(); }
  function totalStars() { return POEMS.reduce(function (n, _, i) { return n + bestStars(i); }, 0); }

  /* ---------- 小窝家具 / 皮肤 / 里程碑 helpers ---------- */
  function furniOwned(id) { return save.furni.indexOf(id) !== -1; }
  function syncMilestones() {
    const prev = (save.milestones && Array.isArray(save.milestones.small) && Array.isArray(save.milestones.big)) ? save.milestones : defaultMilestones();
    const want = milestoneStateFor(doneCount());
    const fresh = {
      small: want.small.filter(function (n) { return prev.small.indexOf(n) === -1; }),
      big: want.big.filter(function (n) { return prev.big.indexOf(n) === -1; })
    };
    save.milestones = want;
    return fresh;
  }
  function applySkin(cat, id) {
    if (!SKIN_CATS.some(function (c) { return c.id === cat; })) return false;
    if (id === '') { save.skins[cat] = ''; persist(); return true; }
    const sk = SKIN_BY_ID[id];
    if (!sk || sk.cat !== cat || save.skins.owned.indexOf(id) === -1) return false;
    save.skins[cat] = id;
    persist();
    return true;
  }
  function validRoomKey(k) {
    if (typeof k !== 'string') return false;
    if (k.charAt(0) === 'd') { const n = parseInt(k.slice(1), 10); return 'd' + n === k && n >= 0 && n < POEMS.length; }
    if (k.slice(0, 2) === 'f_') return !!FURNI_BY_ID[k.slice(2)];
    return false;
  }
  function roomKeyOwned(k) {
    if (!validRoomKey(k)) return false;
    if (k.charAt(0) === 'd') return isDone(parseInt(k.slice(1), 10));
    return furniOwned(k.slice(2));
  }
  function roomKeyMeta(k) {
    if (k.charAt(0) === 'd') {
      const i = parseInt(k.slice(1), 10), p = POEMS[i];
      return { key: k, kind: 'decor', idx: i, emoji: p.decor, name: p.decorName, size: 34 };
    }
    const f = FURNI_BY_ID[k.slice(2)];
    return { key: k, kind: 'furni', id: f.id, emoji: f.emoji, name: f.name, size: f.size };
  }
  function clampRoomPos(k, x, y) {
    const meta = roomKeyMeta(k);
    const hx = (meta.size / 2 + 2) / ROOM_REF_W * 100;
    const hy = (meta.size / 2 + 2) / ROOM_REF_H * 100;
    return { x: Math.round(U.clamp(Number(x) || 0, hx, 100 - hx) * 10) / 10, y: Math.round(U.clamp(Number(y) || 0, hy, 100 - hy) * 10) / 10 };
  }
  function autoDecorIndices() {
    const out = [];
    for (let i = POEMS.length - 1; i >= 0 && out.length < ROOM_DECOR_MAX; i--) { if (isDone(i)) out.push(i); }
    return out.sort(function (a, b) { return a - b; });
  }
  function autoRoomLayout() {
    const lay = {};
    autoDecorIndices().forEach(function (i, si) { lay['d' + i] = { x: DECOR_SLOTS[si].x, y: DECOR_SLOTS[si].y }; });
    FURNI.forEach(function (f, i) { if (furniOwned(f.id)) lay['f_' + f.id] = { x: FURNI_SLOTS[i].x, y: FURNI_SLOTS[i].y }; });
    return lay;
  }
  function roomPositions() {
    if (!save.room || !save.room.custom) return autoRoomLayout();
    const out = {};
    let decorN = 0;
    const lay = (save.room && save.room.layout) || {};
    Object.keys(lay).forEach(function (k) {
      if (!roomKeyOwned(k)) return;
      if (k.charAt(0) === 'd') { if (decorN >= ROOM_DECOR_MAX) return; decorN++; }
      const p = lay[k];
      if (!p) return;
      out[k] = clampRoomPos(k, p.x, p.y);
    });
    return out;
  }
  function setRoomLayoutFromMap(map) {
    const lay = {};
    Object.keys(map).forEach(function (k) {
      if (!roomKeyOwned(k)) return;
      lay[k] = clampRoomPos(k, map[k].x, map[k].y);
    });
    save.room = { custom: true, layout: lay };
    persist();
  }

  /* ---------- 装扮 helpers ---------- */
  function outfitUnlocked(o) { return !!o && o.need(); }
  function unlockedOutfitIds() { return OUTFITS.filter(outfitUnlocked).map(function (o) { return o.id; }); }
  function shownOutfit() {
    const o = OUTFIT_BY_ID[save.showOutfit];
    if (o && outfitUnlocked(o)) return o;
    return OUTFITS[0]; // 一件都没解锁时，展示台预览第一件
  }

  /* ---------- 萌宠 helpers ---------- */
  function petUnlocked(pet) { return pet.unlockBy === 'stars' ? totalStars() >= pet.need : doneCount() >= pet.need; }
  function unlockedPetIds() { return PETS.filter(petUnlocked).map(function (pt) { return pt.id; }); }
  function petState(id) {
    const s = save.pets[id];
    if (s && typeof s === 'object') return { hearts: Math.min(PET_HEARTS_MAX, Math.max(0, parseInt(s.hearts, 10) || 0)), rewarded: !!s.rewarded };
    return { hearts: 0, rewarded: false };
  }
  function anyPetFull() {
    return PETS.some(function (pt) { return petUnlocked(pt) && petState(pt.id).hearts >= PET_HEARTS_MAX; });
  }
  function petCondText(pt) { return pt.unlockBy === 'stars' ? '累计 ' + pt.need + ' 颗星' : '收齐 ' + pt.need + ' 首诗'; }
  function petIconHtml(pt, cls) {
    if (pt.img) return '<img class="' + (cls || 'pet-img') + '" src="' + pt.img + '" alt="' + U.esc(pt.name) + '">';
    return pt.emoji;
  }
  function firstPlayableIndex() {
    for (let i = 0; i < POEMS.length; i++) if (isUnlocked(i) && !isDone(i)) return i;
    return 0;
  }
  function starStr(n) {
    return [1, 2, 3].map((k) => k <= n ? '★' : '<span class="off">★</span>').join('');
  }
  function plainRows(p) { return p.lines.map((s) => Array.from(s)); }
  function wrongRows(p) {
    const rows = plainRows(p);
    p.errors.forEach((e) => { rows[e.r][e.c] = e.wrong; });
    return rows;
  }

  /* ---------- 运行态 ---------- */
  let tab = 'home';      // home | book | room
  let play = null;       // 当前关卡运行态
  let tickTimer = null;
  let roomPending = '';  // 小窝：待摆放的家具/装饰 key
  let roomSelected = ''; // 小窝：房间里已选中的物品 key

  function closeOverlay() { XJ.overlay.close(); }

  /* =========================================================
     页面：Tab（闯关 / 诗册 / 小窝）
     ========================================================= */
  function renderTab() {
    disposeStage();
    const screen = $('screen');
    screen.className = 'screen tab-' + tab;
    // P0-2 按需加载：首次进入「装扮 / 萌宠」才加载 three + 3D 贴图 + pets3d（加载完自动重绘；失败退回平面）
    // 先把状态置为 loading，这样萌宠页首帧直接显示「3D 加载中」占位，不会先闪一排平面萌宠
    const needP3D = (tab === 'dress' || tab === 'pets') && p3dLoadState === 'idle';
    if (needP3D) p3dLoadState = 'loading';
    if (tab === 'home') screen.innerHTML = homeHtml();
    else if (tab === 'book') screen.innerHTML = bookHtml();
    else if (tab === 'dress') screen.innerHTML = dressHtml();
    else if (tab === 'pets') screen.innerHTML = petsHtml();
    else screen.innerHTML = roomHtml();
    $('tabbar').classList.remove('hidden');
    renderTabbar();
    if (tab === 'home') bindHome();
    else if (tab === 'book') bindBook();
    else if (tab === 'dress') bindDress();
    else if (tab === 'pets') bindPets();
    else bindRoom();
    screen.scrollTop = 0;
    if (needP3D) {
      const wantTab = tab;
      ensureP3D().then(function (ok) {
        if (tab === wantTab && !play) {
          if (!ok && p3dLoadState === 'done') U.toast('3D 舞台暂时不可用，已切换为平面展示喵～', 1500);
          renderTab();
        }
      });
    }
  }

  function renderTabbar() {
    document.querySelectorAll('#tabbar .tabbtn').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  }

  /* ---------- 首页（闯关） ---------- */
  function homeHtml() {
    const got = POEMS.filter((_, i) => isDone(i)).length;
    const showTutHome = tutActive() && !save.tut.home;
    return '' +
      '<div class="brand-row">' +
        '<div class="brand"><span class="seal">喵</span><span>喵星人背古诗</span></div>' +
        '<div class="brand-tools">' +
          '<button class="icon-btn" id="btnHelp" aria-label="玩法帮助" type="button">?</button>' +
          '<button class="icon-btn" id="btnSound" aria-label="音效开关" type="button">♪</button>' +
        '</div>' +
      '</div>' +
      '<div class="hub-hero">' +
        '<div class="hub-cat" id="hubCat" title="点点诗喵" role="button"><img class="cat-pic" src="' + XJ.catPicSrc('idle') + '" alt="诗喵"></div>' +
        '<div class="hub-bubble" id="hubBubble">今天背哪首诗喵？<br>集齐 <b>' + POEMS.length + ' 张诗签</b>，换装扮、领萌宠！<br><span class="tiny">（点我，我会叫）</span></div>' +
      '</div>' +
      '<a class="snake-entry easy-entry" href="https://rg8mv8vvny-hub.github.io/miaoxingren-beigushi/easy.html">' +
        '<span class="se-ic">🍭</span>' +
        '<span class="se-main"><b>简单版 <em>点点就会背</em></b><small>不用找错字 · 不用配对 · 不会失败</small></span>' +
        '<span class="se-go">去玩 ›</span>' +
      '</a>' +
      (showTutHome ? '<div class="tut-card" id="tutCard">' +
        '<div class="tut-head"><span class="tut-step">新手引导 · 三步学会</span><button class="tut-skip" id="tutSkip" type="button">跳过引导</button></div>' +
        '<div class="tut-body"><span class="tut-num">1</span> 点错字 → <span class="tut-num">2</span> 接一联 → <span class="tut-num">3</span> 领诗签！' +
          '<div class="tut-sub">点下面粉色的 <b>▶ 开始闯关</b>，诗喵会带你走完第一首《静夜思》喵～</div></div>' +
      '</div>' : '') +
      '<a class="snake-entry" href="https://rg8mv8vvny-hub.github.io/miaoxingren-beigushi/snake.html">' +
        '<span class="se-ic">🐍</span>' +
        '<span class="se-main"><b>古诗贪吃蛇 <em>新玩法</em></b><small>吃诗句变大蛇 · 围杀小书童 · 赚墨点</small></span>' +
        '<span class="se-go">去玩 ›</span>' +
      '</a>' +
      '<div class="home-title">一首诗，闯两关喵！</div>' +
      '<div class="stat-row">' +
        '<div class="stat-chip ink">' + svgUse('ink', 'stat-ic') + '墨点 <b id="inkNum">' + save.ink + '</b></div>' +
        '<div class="stat-chip">' + svgUse('scroll', 'stat-ic') + '诗签 <b>' + got + '/' + POEMS.length + '</b></div>' +
        '<div class="stat-chip">' + svgUse('bow', 'stat-ic') + '装扮 <b>' + unlockedOutfitIds().length + '/' + OUTFITS.length + '</b></div>' +
        '<div class="stat-chip">' + svgUse('paw', 'stat-ic') + '萌宠 <b>' + unlockedPetIds().length + '/' + PETS.length + '</b></div>' +
      '</div>' +
      '<button class="btn primary block big" id="btnStart" type="button">▶ 开始闯关</button>' +
      '<div class="sec-title"><span>选一首诗</span><span class="sec-sub">① 找错字 → ② 接诗配对</span></div>' +
      '<div class="level-list">' + POEMS.map(levelCardHtml).join('') + '</div>' +
      '<div class="foot-note">每收一首诗点亮一张诗签 · 进度会自动保存在本机喵～</div>';
  }

  function levelCardHtml(p, i) {
    const unlocked = isUnlocked(i), done = isDone(i);
    const tn = Array.from(p.title).length;
    const longT = tn >= 9 ? ' long xlong' : (tn >= 6 ? ' long' : '');
    let right, sub, icon;
    if (!unlocked) {
      icon = svgUse('lock', 'ui-ic');
      sub = '通关上一首解锁喵～';
      right = '<span class="lv-status">未解锁</span>';
    } else if (done) {
      icon = p.icon;
      sub = '已收进诗册 · ' + p.decor + ' ' + p.decorName;
      right = '<span class="lv-stars">' + starStr(bestStars(i)) + '</span><span class="lv-go">再玩 ›</span>';
    } else {
      icon = p.icon;
      sub = p.errors.length + ' 个错字 · 接诗 ' + targetPairs(p) + ' 联';
      right = '<span class="lv-go">去闯关 ›</span>';
    }
    return '<button class="level-card' + (!unlocked ? ' locked' : '') + (done ? ' done' : '') + '" data-lv="' + i + '" type="button">' +
      '<span class="lv-icon">' + icon + '</span>' +
      '<span class="lv-main">' +
        '<span class="lv-title' + longT + '">' + U.esc(p.title) + '<small>' + U.esc(p.author) + '</small></span>' +
        '<span class="lv-sub">' + (unlocked ? p.icon + ' ' : '') + sub + '</span>' +
      '</span>' +
      '<span class="lv-right">' + right + '</span>' +
    '</button>';
  }

  function openHelp() {
    U.sfx.tap();
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('happy') + '</div>' +
      '<h2>怎么玩喵？</h2>' +
      '<div class="help-list">' +
        '<div class="help-item"><span class="hi-ic">1</span><div class="hi-tx"><b>找错字</b>诗里藏了 <em>2 个错别字</em>，点一下它们：点对变粉红 ✓ 并告诉小朋友为什么错；点错会掉 1 条小鱼干（共 3 条）。限时内找齐就过关。</div></div>' +
        '<div class="help-item"><span class="hi-ic">2</span><div class="hi-tx"><b>接诗配对</b>每次拿一摞最上面那张牌；<em>「上」句牌 + 它的「下」句牌</em>进诗笈会自动消除。收齐这首诗的全部联就过关；诗笈 7 格，放满会失败。带 <em>✦</em> 金边的是这首诗的牌。</div></div>' +
        '<div class="help-item"><span class="hi-ic">3</span><div class="hi-tx"><b>领诗签和墨点</b>每收齐一首诗点亮 1 张诗签、解锁小窝装饰；墨点可以在小窝买家具、在萌宠页投喂伙伴，还能在衣橱换装扮。</div></div>' +
        '<div class="help-item"><span class="hi-ic">?</span><div class="hi-tx"><b>小鱼干和墨点不一样</b>小鱼干只管关卡里点错/复活；墨点是存进小窝的奖励，回小屋、萌宠页、装扮页都能花。</div></div>' +
      '</div>' +
      '<div class="acts"><button class="btn primary block" id="ovHelpOk" type="button">知道啦，去闯关喵！</button></div>'
    );
    const ok = $('ovHelpOk');
    if (ok) ok.addEventListener('click', function () { U.sfx.tap(); closeOverlay(); });
  }

  function bindHome() {
    XJ.soundBtn($('btnSound'));
    const hb = $('btnHelp');
    if (hb) hb.addEventListener('click', openHelp);
    const ts = $('tutSkip');
    if (ts) ts.addEventListener('click', function () {
      U.sfx.tap();
      save.tut.skipped = true;
      persist();
      renderTab();
      U.toast('已跳过新手引导，可随时点右上角「?」看玩法喵～', 1500);
    });
    const cat = $('hubCat'), bubble = $('hubBubble');
    const moods = ['idle', 'happy', 'worried', 'cheer'];
    const lines = [
      '今天背哪首诗喵？帮我集齐 ' + POEMS.length + ' 张诗签吧！',
      '喵呜～谢谢你陪我背诗！',
      '喵…我背错字的时候，你别笑我喵。',
      '喵喵喵！我们又收了一张诗签！'
    ];
    let mi = 0;
    cat.addEventListener('click', function () {
      mi = (mi + 1) % moods.length;
      cat.classList.remove('hop'); void cat.offsetWidth;
      cat.innerHTML = '<img class="cat-pic" src="' + XJ.catPicSrc(moods[mi]) + '" alt="诗喵">';
      cat.classList.add('hop');
      bubble.innerHTML = lines[mi];
      U.sfx.meow(moods[mi] === 'worried' ? 'sad' : 'ok');
    });
    $('btnStart').addEventListener('click', function () { U.sfx.tap(); openLevel(firstPlayableIndex()); });
    const list = document.querySelector('.level-list');
    list.addEventListener('click', function (ev) {
      const card = ev.target.closest('.level-card');
      if (!card) return;
      openLevel(Number(card.dataset.lv));
    });
  }

  /* ---------- 诗册 ---------- */
  function bookHtml() {
    const got = POEMS.filter((_, i) => isDone(i)).length;
    return '' +
      '<div class="brand-row">' +
        '<div class="brand"><span class="seal">喵</span><span>我的诗册</span></div>' +
        '<button class="icon-btn" id="btnSound" aria-label="音效开关">♪</button>' +
      '</div>' +
      '<div class="page-head">' +
        '<div class="page-title">📜 诗签收集 <b>' + got + '/' + POEMS.length + '</b></div>' +
        '<div class="page-sub">每收齐一首诗，点亮一张诗签；点一下点亮的诗签，就能看全诗和易错字喵～</div>' +
      '</div>' +
      '<div class="sec-title"><span>🏅 里程碑收藏</span><span class="sec-sub">贴纸 ' + (save.milestones ? save.milestones.small.length : 0) + '/11 · 摆件 ' + (save.milestones ? save.milestones.big.length : 0) + '/4</span></div>' +
      milestoneCardsHtml('book') +
      '<div class="sec-title"><span>📜 全部诗签</span><span class="sec-sub">共 ' + POEMS.length + ' 首</span></div>' +
      '<div class="poem-grid">' + POEMS.map(bookCardHtml).join('') + '</div>' +
      '<div class="foot-note">集齐 ' + POEMS.length + ' 张诗签，小窝就装满啦！</div>';
  }

  function bookCardHtml(p, i) {
    const unlocked = isUnlocked(i), done = isDone(i);
    const tn = Array.from(p.title).length;
    const longT = tn >= 9 ? ' long xlong' : (tn >= 6 ? ' long' : '');
    if (!done) {
      return '<div class="bm-card locked" data-idx="' + i + '">' +
        '<div class="bm-top"><span>第 ' + (i + 1) + ' 首</span><span class="bm-lock">' + (unlocked ? '待收' : '未解锁') + '</span></div>' +
        '<div class="bm-ic">' + (unlocked ? svgUse('scroll', 'ui-ic') : svgUse('lock', 'ui-ic')) + '</div>' +
        '<div class="bm-title">' + (unlocked ? '待收集' : '未解锁') + '</div>' +
        '<div class="bm-hint">' + (unlocked ? '去闯关收诗签 ›' : '通关上一首解锁') + '</div>' +
      '</div>';
    }
    return '<div class="bm-card unlocked" data-idx="' + i + '" role="button" tabindex="0">' +
      '<div class="bm-top"><span>第 ' + (i + 1) + ' 首</span><span class="bm-stars">' + starStr(bestStars(i)) + '</span></div>' +
      '<div class="bm-ic">' + p.icon + '</div>' +
      '<div class="bm-title' + longT + '">' + U.esc(p.title) + '<small>' + U.esc(p.author) + '</small></div>' +
      '<div class="bm-lines">' + p.lines.map((l) => '<span>' + l + '</span>').join('') + '</div>' +
    '</div>';
  }

  function bindBook() {
    XJ.soundBtn($('btnSound'));
    document.querySelectorAll('.bm-card.unlocked').forEach((card) => {
      card.addEventListener('click', function () { openPoemSheet(Number(card.dataset.idx)); });
    });
    document.querySelectorAll('.bm-card.locked').forEach((card) => {
      card.addEventListener('click', function () {
        const i = Number(card.dataset.idx);
        U.sfx.tap();
        U.toast(isUnlocked(i) ? '《' + POEMS[i].title + '》还没收集到，去闯关吧喵～' : '先通关上一首，解锁《' + POEMS[i].title + '》喵～', 1400);
      });
    });
  }

  function openPoemSheet(i) {
    const p = POEMS[i];
    U.sfx.tap();
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('cheer') + '</div>' +
      '<h2>' + U.esc(p.title) + ' · 诗笺卡</h2>' +
      '<div class="sub">' + U.esc(p.author) + ' · <span class="stars-inline">' + starStr(bestStars(i)) + '</span></div>' +
      poemCardHtml(p) +
      '<div class="unlock-line">🏠 小窝装饰：<b>' + p.decor + ' ' + U.esc(p.decorName) + '</b></div>' +
      '<div class="acts">' +
        '<button class="btn primary block" id="ovPoemShare" type="button">🎉 晒一晒这张诗签</button>' +
        '<button class="btn ghost block" id="ovPoemClose" type="button">收起</button>' +
      '</div>'
    );
    $('ovPoemShare').onclick = function () {
      const txt = '喵～我收集到了《' + p.title + '》诗签：' + p.lines.join('，') + '。——' + p.author + '（来自《喵星人背古诗》）';
      U.copy(txt).then((ok) => U.toast(ok ? '诗签文案已复制，去晒一晒吧' : '复制失败，请手动截图', 1500));
    };
    $('ovPoemClose').onclick = function () { U.sfx.tap(); closeOverlay(); };
  }

  /* ---------- 3D 资源按需加载（P0-2 首包瘦身：首屏不再同步加载 three + pets3d_tex + pets3d） ---------- */
  let p3dLoadPromise = null;
  let p3dLoadState = 'idle'; // idle | loading | done
  let p3dOkNow = false;
  const OUTFIT_OWNER_DEFAULT = { of_tu: 'cat', of_hu: 'fox', of_xiong: 'panda', of_dan: 'chick', of_jiuwei: 'feifei', of_lushu: 'lushu', of_feng: 'chenghuang', of_long: 'hamster', of_wenyao: 'puppy', of_feifei: 'rabbit' };
  function p3dOk() { return !!(p3dOkNow && window.XJ && XJ.pet3d && XJ.pet3d.ok); }
  function p3dLoading() { return p3dLoadState === 'loading'; }
  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('script load failed: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function ensureP3D() {
    if (p3dLoadPromise) return p3dLoadPromise;
    if (window.XJ && XJ.pet3d) {
      p3dOkNow = !!(XJ.pet3d && XJ.pet3d.ok);
      p3dLoadState = 'done';
      p3dLoadPromise = Promise.resolve(p3dOkNow);
      return p3dLoadPromise;
    }
    p3dLoadState = 'loading';
    const srcs = ['vendor/three.min.js', 'pets3d_tex.js', 'pets3d.js'];
    // async=false 的动态 script 会并行下载、按插入顺序执行：three → 贴图 → pets3d，比串行等快点一倍
    p3dLoadPromise = Promise.all(srcs.map(function (src) { return loadScriptOnce(src); })).then(function () {
      p3dOkNow = !!(window.XJ && XJ.pet3d && XJ.pet3d.ok);
      p3dLoadState = 'done';
      return p3dOkNow;
    }).catch(function () {
      p3dOkNow = false;
      p3dLoadState = 'done';
      return false;
    });
    return p3dLoadPromise;
  }

  /* ---------- 装扮：《山海衣橱》——3D 萌宠当模特，10 件装扮直接穿在宠物身上（2026-12-19 改版） ---------- */
  let dressSay = '';
  let petSay = '';
  let stage3d = null;      // 当前页面的 3D 舞台（XJ.pet3d.mount 返回值）
  let dressPreview = '';   // 点未解锁装扮时，信息卡预览它的出处与故事
  // 专属装扮：每件装扮只给固定的一只宠物穿（不在 pets3d.owner 里时默认给诗喵）
  function outfitOwnerId(o) {
    const m = (window.XJ && XJ.pet3d && XJ.pet3d.owner) || OUTFIT_OWNER_DEFAULT;
    return m[o.id] || OUTFIT_OWNER_DEFAULT[o.id] || 'cat';
  }
  const PET_SHORT = { cat: '诗喵', hamster: '仓鼠', rabbit: '兔兔', chick: '小鸡', puppy: '小狗', fox: '狐狸', panda: '熊猫', ciwei: '刺猬', feifei: '朏朏', jiuwei: '九尾狐', qie: '企鹅', lushu: '鹿蜀', chenghuang: '乘黄', wenyao: '文鳐', jingwei: '精卫', xiaolu: '小鹿' };
  function petShortName(pid) { return PET_SHORT[pid] || petNameOf(pid); }

  function disposeStage() { if (stage3d) { try { stage3d.dispose(); } catch (e) {} stage3d = null; } }
  function currentPetId() {
    if (save.showPet === 'cat') return 'cat';
    const pt = PET_BY_ID[save.showPet];
    return (pt && petUnlocked(pt)) ? pt.id : 'cat';
  }
  function petNameOf(pid) { if (pid === 'cat') return '诗喵'; return PET_BY_ID[pid] ? PET_BY_ID[pid].name : '诗喵'; }
  function petOutfitId(pid) {
    const o = OUTFIT_BY_ID[save.petOutfits[pid]];
    return (o && outfitUnlocked(o) && outfitOwnerId(o) === pid) ? o.id : '';
  }
  function petAvatarHtml(pid, cls) {
    if (pid === 'cat') return '<img class="' + (cls || 'pc-img') + '" src="' + XJ.catPicSrc('idle') + '" alt="诗喵">';
    const pt = PET_BY_ID[pid];
    return pt ? petIconHtml(pt, cls || 'pc-img') : '';
  }
  function dressFocusOutfit() {
    const pid = currentPetId();
    if (dressPreview && OUTFIT_BY_ID[dressPreview]) return OUTFIT_BY_ID[dressPreview];
    const worn = petOutfitId(pid);
    if (worn) return OUTFIT_BY_ID[worn];
    const o = OUTFIT_BY_ID[save.showOutfit];
    if (o && outfitUnlocked(o)) return o;
    return OUTFITS[0];
  }
  function wearPetChipsHtml(pid) {
    const ids = ['cat'].concat(unlockedPetIds());
    return ids.map(function (id) {
      const on = id === pid;
      const w = petOutfitId(id);
      return '<button class="pc-chip' + (on ? ' on' : '') + '" data-pid="' + id + '" type="button">' +
        '<span class="pc-av">' + petAvatarHtml(id, 'pc-img') + '</span>' +
        '<span class="pc-nm">' + U.esc(petNameOf(id)) + '</span>' +
        (w ? '<span class="pc-dot">' + U.esc(OUTFIT_BY_ID[w].name) + '</span>' : '') +
      '</button>';
    }).join('');
  }
  function dressInfoHtml(cur) {
    const pid = currentPetId(), pn = petNameOf(pid);
    const on = outfitUnlocked(cur);
    const owner = outfitOwnerId(cur), ownName = petNameOf(owner);
    const ownerReady = owner === 'cat' || (PET_BY_ID[owner] && petUnlocked(PET_BY_ID[owner]));
    const mine = on && petOutfitId(pid) === cur.id;
    const st = mine ? '✅ ' + pn + ' 正穿着它 · 再点一次脱下'
      : on && !ownerReady ? '🔒 先解锁专属萌宠「' + ownName + '」（' + petCondText(PET_BY_ID[owner]) + '）才能穿'
      : on ? '✨ 已收入衣橱 · 点卡片给' + ownName + '穿上' + (owner !== pid ? '（自动换上它）' : '')
      : '🔒 解锁条件：' + cur.cond;
    return '<div class="wr-src">' + U.esc(cur.source) + '</div>' +
      '<div class="wr-name">' + U.esc(cur.name) + '<span class="wr-owner">专属 · ' + U.esc(ownName) + '</span></div>' +
      '<div class="wr-desc">' + U.esc(cur.desc) + '</div>' +
      '<div class="wr-status' + (mine ? ' on' : '') + '">' + U.esc(st) + '</div>';
  }
  function dressHtml() {
    const got = unlockedOutfitIds().length;
    const pid = currentPetId();
    const wornId = petOutfitId(pid);
    const cur = dressFocusOutfit();
    const say = dressSay || (got
      ? '欢迎来到山海衣橱！点装扮卡片，直接给 3D 萌宠穿上或脱下～'
      : '衣橱还空着喵～ 通关就能解锁第一件装扮！');
    dressSay = '';
    const wo = OUTFIT_BY_ID[wornId];
    return '' +
      '<div class="brand-row">' +
        '<div class="brand"><span class="seal">喵</span><span>山海衣橱</span></div>' +
        '<button class="icon-btn" id="btnSound" aria-label="音效开关">♪</button>' +
      '</div>' +
      '<div class="wardrobe">' +
        '<div class="wr-stage p3d-stage" id="wrStage">' +
          '<span class="wr-spark s1">✦</span><span class="wr-spark s2">✧</span><span class="wr-spark s3">✦</span>' +
          (p3dOk()
            ? '<div class="p3d-host" id="wear3d"></div>'
            : '<div class="wr-frame"><img class="wr-img" id="wrImg" src="' + cur.img + '" alt="' + U.esc(cur.name) + '" draggable="false"></div>') +
          (p3dOk() ? '<div class="p3d-hint">👆 按住拖动转圈 · 点一下蹦一蹦</div>' : '') +
          (p3dLoading() ? '<div class="p3d-loading" id="p3dLoadingDress">✨ 3D 萌宠加载中…</div>' : '') +
          (p3dOk() ? '<button class="p3d-off' + (wornId ? '' : ' hidden') + '" id="btnTakeOff" type="button">脱下</button>' : '') +
          '<span class="wr-tag ' + (wo ? wo.kind : 'animal') + '" id="wrTag">' + U.esc(wo ? wo.name : '山海衣橱') + '</span>' +
        '</div>' +
        (p3dOk() ? '<div class="pc-row" id="wearPetChips">' + wearPetChipsHtml(pid) + '</div>' : '') +
        '<div class="wr-info" id="wearInfo">' + dressInfoHtml(cur) + '</div>' +
      '</div>' +
      '<div class="page-head">' +
        '<div class="page-title">🎀 装扮收集 <b>' + got + '/' + OUTFITS.length + '</b></div>' +
        '<div class="page-sub">' + U.esc(say) + '</div>' +
      '</div>' +
      '<div class="outfit-grid" id="outfitGrid">' + OUTFITS.map(function (o) { return outfitCardHtml(o, wornId, cur.id); }).join('') + '</div>' +
      '<div class="foot-note">山海经神兽 & 动物朋友主题装扮 · 每只萌宠都能存一套自己的穿搭</div>';
  }

  function outfitCardHtml(o, wornId, focusId) {
    const on = outfitUnlocked(o);
    const sel = wornId === o.id;
    if (!on) {
      const pv = focusId === o.id;
      return '<div class="of-card locked' + (pv ? ' sel' : '') + '" data-id="' + o.id + '">' +
        '<div class="of-thumb"><img src="' + o.img + '" alt="" draggable="false"><span class="of-lock">🔒</span></div>' +
        '<div class="of-name">' + U.esc(o.name) + '</div>' +
        '<div class="of-cond">' + U.esc(o.cond) + '</div>' +
      '</div>';
    }
    return '<button class="of-card' + (sel ? ' sel' : '') + '" data-id="' + o.id + '" type="button">' +
      '<div class="of-thumb"><img src="' + o.img + '" alt="" draggable="false">' + (sel ? '<span class="of-check">✓</span>' : '') + '</div>' +
      '<div class="of-name">' + U.esc(o.name) + '</div>' +
      '<div class="of-cond' + (sel ? ' on' : '') + '">' + (sel ? '穿着中' : '专属·' + U.esc(petShortName(outfitOwnerId(o)))) + '</div>' +
    '</button>';
  }

  function setDressSub(txt) { const sub = document.querySelector('.screen.tab-dress .page-sub'); if (sub) sub.textContent = txt; }

  function bindOutfitCards() {
    document.querySelectorAll('#outfitGrid .of-card').forEach(function (card) {
      card.addEventListener('click', function () { tapOutfit(OUTFIT_BY_ID[card.dataset.id]); });
    });
  }

  function refreshDressDom() {
    const pid = currentPetId(), wornId = petOutfitId(pid), cur = dressFocusOutfit();
    const grid = $('outfitGrid');
    if (grid) grid.innerHTML = OUTFITS.map(function (o) { return outfitCardHtml(o, wornId, cur.id); }).join('');
    const info = $('wearInfo'); if (info) info.innerHTML = dressInfoHtml(cur);
    const chips = $('wearPetChips'); if (chips) chips.innerHTML = wearPetChipsHtml(pid);
    bindOutfitCards(); bindChips();
    const off = $('btnTakeOff'); if (off) off.classList.toggle('hidden', !wornId);
    const tag = $('wrTag'); if (tag) { const wo = OUTFIT_BY_ID[wornId]; tag.className = 'wr-tag ' + (wo ? wo.kind : 'animal'); tag.textContent = wo ? wo.name : '山海衣橱'; }
  }

  function tapOutfit(o) {
    if (!o) return;
    if (!outfitUnlocked(o)) {
      U.sfx.tap();
      dressPreview = o.id;
      refreshDressDom();
      U.toast('解锁条件：' + o.cond + ' 喵～', 1500);
      return;
    }
    // 专属装扮：点卡片直接换上它的专属宠物；再点一次＝脱下
    const owner = outfitOwnerId(o), ownName = petNameOf(owner);
    if (owner !== 'cat' && !(PET_BY_ID[owner] && petUnlocked(PET_BY_ID[owner]))) {
      U.sfx.tap();
      dressPreview = o.id;
      refreshDressDom();
      U.toast('先收下专属萌宠「' + ownName + '」（' + petCondText(PET_BY_ID[owner]) + '）才能穿这件喵～', 1700);
      U.sfx.bad();
      return;
    }
    const prev = currentPetId();
    const wasOn = petOutfitId(owner) === o.id;
    dressPreview = '';
    if (wasOn) {
      delete save.petOutfits[owner];
    } else {
      save.petOutfits[owner] = o.id;
      save.showOutfit = o.id;
    }
    save.showPet = owner === 'cat' ? '' : owner;
    persist();
    if (stage3d) {
      if (owner !== prev) stage3d.setPet(owner);
      stage3d.setOutfit(wasOn ? '' : o.id);
    }
    if (wasOn) {
      U.sfx.tap();
      dressSay = '已给' + ownName + '脱下「' + o.name + '」～';
      U.toast(ownName + ' 脱下了「' + o.name + '」', 1300);
    } else {
      U.sfx.ok(2); U.sfx.meow('ok');
      dressSay = '「' + o.name + '」是' + ownName + '的专属装扮，已经穿上啦～';
      U.toast(ownName + ' 穿上了「' + o.name + '」！', 1300);
    }
    setDressSub(dressSay);
    refreshDressDom();
  }

  function bindChips() {
    document.querySelectorAll('#wearPetChips .pc-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const pid = chip.dataset.pid;
        if (!pid || pid === currentPetId()) return;
        save.showPet = pid === 'cat' ? '' : pid;
        dressPreview = '';
        persist();
        U.sfx.tap(); U.sfx.meow('ok');
        if (stage3d) { stage3d.setPet(pid); stage3d.setOutfit(petOutfitId(pid)); }
        const w = petOutfitId(pid);
        dressSay = '现在看看「' + petNameOf(pid) + '」' + (w ? '，它穿着「' + OUTFIT_BY_ID[w].name + '」' : '（每件装扮只属于固定的那只萌宠，点装扮卡片会自动换上它的专属宠物）');
        setDressSub(dressSay);
        refreshDressDom();
      });
    });
  }

  function bindDress() {
    XJ.soundBtn($('btnSound'));
    dressPreview = '';
    bindOutfitCards();
    bindChips();
    const off = $('btnTakeOff');
    if (off) off.addEventListener('click', function () {
      const pid = currentPetId(), worn = petOutfitId(pid);
      if (!worn) return;
      delete save.petOutfits[pid]; persist();
      dressPreview = '';
      if (stage3d) stage3d.setOutfit('');
      U.sfx.tap();
      dressSay = petNameOf(pid) + ' 把「' + OUTFIT_BY_ID[worn].name + '」脱下来啦～';
      setDressSub(dressSay);
      refreshDressDom();
    });
    if (p3dOk()) {
      const pid = currentPetId();
      stage3d = XJ.pet3d.mount($('wear3d'), {
        pet: pid, outfit: petOutfitId(pid),
        onTap: function (id) {
          U.sfx.meow('ok');
          if (id === 'cat') { U.toast('诗喵：喵～转个圈给你看！', 1200); return; }
          const pt = PET_BY_ID[id];
          U.toast(pt ? petCallText(pt) : '喵～', 1400);
        }
      });
    } else {
      const img = $('wrImg');
      if (img) img.addEventListener('click', function () {
        const cur = dressFocusOutfit();
        img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
        U.sfx.meow('ok');
        U.toast(cur.name + '：' + cur.desc, 1700);
      });
    }
  }

  /* ---------- 萌宠（3D 舞台 + 收集 + 投喂 + 满心奖励） ---------- */
  function petNowHtml() {
    const pid = currentPetId();
    const w = petOutfitId(pid);
    return '<div class="pet-now" id="petNow">' +
      '<span class="pn-av">' + petAvatarHtml(pid, 'pn-img') + '</span>' +
      '<span class="pn-tx"><b>' + U.esc(petNameOf(pid)) + '</b><em>' + (w ? '穿着「' + U.esc(OUTFIT_BY_ID[w].name) + '」' : '还没穿装扮') + '</em></span>' +
      '<button class="pn-btn primary" id="btnGoDress" type="button">🎀 去换装</button>' +
      (pid !== 'cat' ? '<button class="pn-btn ghost" id="btnShowCat" type="button">🐱 诗喵</button>' : '') +
    '</div>';
  }

  function petsHtml() {
    const unlocked = PETS.filter(petUnlocked);
    const say = petSay;
    petSay = '';
    const pid = currentPetId();
    const parkPets = unlocked.length
      ? unlocked.map(function (pt, i) {
          return '<span class="pp-pet" data-id="' + pt.id + '" style="animation-delay:' + (i * 0.15).toFixed(2) + 's" title="' + U.esc(pt.name) + '">' + petIconHtml(pt, 'pp-img') + '</span>';
        }).join('')
      : '<span class="pp-empty">收齐第 1 首诗，迎来第一只萌宠伙伴！</span>';
    const parkSky = '<span class="pp-sun">☀️</span><span class="pp-cloud c1">☁️</span><span class="pp-cloud c2">☁️</span>';
    const park = p3dOk()
      ? '<div class="pet-park p3d-park" id="petPark">' +
          parkSky +
          '<div class="p3d-host" id="pet3dHost"></div>' +
          '<div class="p3d-hint">👆 左右拖动转一圈 · 点任意萌宠上台打招呼</div>' +
        '</div>'
      : p3dLoading()
        ? '<div class="pet-park pet-park-loading" id="petPark">' +
            parkSky +
            '<div class="p3d-loading-card" id="p3dLoadingPets"><span class="plc-paw">🐾</span><b>3D 萌宠乐园加载中…</b><small>马上带毛茸茸们上台和你见面</small></div>' +
          '</div>'
        : '<div class="pet-park">' +
            parkSky +
            '<div class="pp-row">' + parkPets + '</div>' +
          '</div>';
    const shjCount = PETS.filter(function (p) { return p.kind === 'shj' && petUnlocked(p); }).length;
    const shjTotal = PETS.filter(function (p) { return p.kind === 'shj'; }).length;
    return '' +
      '<div class="brand-row">' +
        '<div class="brand"><span class="seal">喵</span><span>萌宠乐园</span></div>' +
        '<button class="icon-btn" id="btnSound" aria-label="音效开关">♪</button>' +
      '</div>' +
      park +
      petNowHtml() +
      (say ? '<div class="pet-say">' + U.esc(say) + '</div>' : '') +
      '<div class="page-head">' +
        '<div class="page-title">🐾 萌宠伙伴 <b>' + unlocked.length + '/' + PETS.length + '</b><span class="pt-sub">山海经 ' + shjCount + '/' + shjTotal + '</span></div>' +
        '<div class="page-sub">萌宠们都站在上面的 3D 乐园里啦——点舞台上的任意一只、或点下面的萌宠卡片，就能请它到中间台上；每来一只新伙伴送 <b>' + PET_MEET_GIFT + ' 墨点</b>。点「投喂」花 ' + PET_FEED_COST + ' 墨点加 1 颗心，集满 ' + PET_HEARTS_MAX + ' 心一次性奖励 <b>' + PET_FEED_REWARD + ' 墨点</b>！</div>' +
      '</div>' +
      '<div class="pet-grid">' + PETS.map(petCardHtml).join('') + '</div>' +
      '<div class="foot-note">点萌宠会和你打招呼；去「装扮」页给每只萌宠挑衣服，解锁的萌宠还会去小窝陪你喵～</div>';
  }

  function petCardHtml(pt) {
    const isShj = pt.kind === 'shj';
    if (!petUnlocked(pt)) {
      const lockIc = pt.img
        ? '<div class="pet-ic has-img locked-pic"><img class="pet-img" src="' + pt.img + '" alt="" draggable="false"><span class="pic-lock">🔒</span></div>'
        : '<div class="pet-ic">🔒</div>';
      return '<div class="pet-card locked' + (isShj ? ' shj' : '') + '" data-id="' + pt.id + '">' +
        '<span class="pet-kind ' + (isShj ? 'shj' : '') + '">' + (isShj ? '山海经' : '动物') + '</span>' +
        lockIc +
        '<div class="pet-name">？？？</div>' +
        '<div class="pet-hearts"><span class="ph-off">🤍</span><span class="ph-off">🤍</span><span class="ph-off">🤍</span><span class="ph-off">🤍</span><span class="ph-off">🤍</span></div>' +
        '<div class="pet-cond">' + petCondText(pt) + '解锁</div>' +
      '</div>';
    }
    const st = petState(pt.id);
    const full = st.hearts >= PET_HEARTS_MAX;
    const onStage = pt.id === currentPetId();
    let hearts = '';
    for (let k = 0; k < PET_HEARTS_MAX; k++) hearts += k < st.hearts ? '<span class="ph-on">❤️</span>' : '<span class="ph-off">🤍</span>';
    return '<div class="pet-card unlocked' + (full ? ' full' : '') + (isShj ? ' shj' : '') + (onStage ? ' on-stage' : '') + '" data-id="' + pt.id + '">' +
      '<span class="pet-lv">' + (full ? '🏆 最佳拍档' : '亲密度 ' + st.hearts + '/' + PET_HEARTS_MAX) + '</span>' +
      '<span class="pet-kind ' + (isShj ? 'shj' : '') + '">' + (isShj ? '山海经' : '动物') + '</span>' +
      '<div class="pet-ic' + (pt.img ? ' has-img' : '') + '" data-act="pet">' + petIconHtml(pt, 'pet-img') + '</div>' +
      '<div class="pet-name">' + U.esc(pt.name) + '</div>' +
      (pt.from ? '<div class="pet-from">' + U.esc(pt.from) + '</div>' : '') +
      '<div class="pet-hearts">' + hearts + '</div>' +
      (full
        ? '<div class="pet-done">🎉 已奖励 +' + PET_FEED_REWARD + ' 墨点</div>'
        : '<button class="btn primary sm pet-feed" data-feed="' + pt.id + '" type="button">🍖 投喂 · ' + PET_FEED_COST + ' 墨点</button>') +
    '</div>';
  }

  function petCallText(pt) { return (pt.emoji ? pt.emoji + ' ' : '') + pt.name + '：' + pt.line; }
  function petFeedText(pt) { return (pt.emoji ? pt.emoji + ' ' : '') + pt.name + '：' + pt.feed; }

  function bindPetNowBtns() {
    const go = $('btnGoDress');
    if (go) go.addEventListener('click', function () { U.sfx.tap(); tab = 'dress'; renderTab(); });
    const cat = $('btnShowCat');
    if (cat) cat.addEventListener('click', function () { chooseStagePet('cat'); });
  }

  function chooseStagePet(pid) {
    if (pid !== 'cat') {
      const pt = PET_BY_ID[pid];
      if (!pt || !petUnlocked(pt)) return;
    }
    if (pid !== currentPetId()) {
      save.showPet = pid === 'cat' ? '' : pid;
      persist();
      if (stage3d) { stage3d.setPet(pid); stage3d.setOutfit(petOutfitId(pid)); }
      const now = $('petNow');
      if (now) { now.outerHTML = petNowHtml(); bindPetNowBtns(); }
      document.querySelectorAll('.pet-card').forEach(function (card) { card.classList.toggle('on-stage', card.dataset.id === pid); });
    }
    U.sfx.meow('ok');
    if (stage3d) stage3d.tap();
    const pt2 = PET_BY_ID[pid];
    U.toast(pid === 'cat' ? '诗喵：喵～今天也要背诗哦！' : (pt2 ? petCallText(pt2) : '喵～'), 1400);
  }

  function bindPets() {
    XJ.soundBtn($('btnSound'));
    bindPetNowBtns();
    document.querySelectorAll('.pet-feed').forEach(function (btn) {
      btn.addEventListener('click', function () { feedPet(btn.dataset.feed); });
    });
    document.querySelectorAll('.pet-ic[data-act="pet"]').forEach(function (el) {
      el.addEventListener('click', function () {
        const pid = el.parentElement.dataset.id;
        if (!PET_BY_ID[pid]) return;
        chooseStagePet(pid);
      });
    });
    document.querySelectorAll('.pp-pet').forEach(function (el) {
      el.addEventListener('click', function () {
        const pt = PET_BY_ID[el.dataset.id];
        if (!pt) return;
        el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble');
        U.sfx.meow('ok');
        U.toast(petCallText(pt), 1400);
      });
    });
    document.querySelectorAll('.pet-card.locked').forEach(function (card) {
      card.addEventListener('click', function () {
        const pt = PET_BY_ID[card.dataset.id];
        if (!pt) return;
        U.sfx.tap();
        U.toast('解锁条件：' + petCondText(pt) + ' 喵～', 1400);
      });
    });
    if (p3dOk()) {
      const pid = currentPetId();
      // 萌宠页 3D 乐园：全部已解锁萌宠同台（诗喵 + 15 只伙伴），点任意一只就请它到中间台上
      const stagePets = [{ id: 'cat', outfit: petOutfitId('cat') }].concat(
        unlockedPetIds().map(function (id) { return { id: id, outfit: petOutfitId(id) }; })
      );
      if (XJ.pet3d.mountPark) {
        stage3d = XJ.pet3d.mountPark($('pet3dHost'), {
          pets: stagePets,
          pet: pid,
          onPick: function (id) { chooseStagePet(id); }
        });
      } else {
        stage3d = XJ.pet3d.mount($('pet3dHost'), {
          pet: pid, outfit: petOutfitId(pid),
          onTap: function (id) {
            U.sfx.meow('ok');
            if (id === 'cat') { U.toast('诗喵：喵～今天也要背诗哦！', 1300); return; }
            const pt = PET_BY_ID[id];
            if (pt) U.toast(petCallText(pt), 1400);
          }
        });
      }
    }
  }

  function feedPet(id) {
    const pt = PET_BY_ID[id];
    if (!pt || !petUnlocked(pt)) return;
    const st = petState(id);
    if (st.hearts >= PET_HEARTS_MAX) { U.toast(pt.name + ' 已经是你的最佳拍档啦 ♥', 1200); return; }
    if (save.ink < PET_FEED_COST) {
      U.sfx.bad();
      U.toast('墨点不够啦…去闯关赚墨点再来投喂喵～', 1500);
      return;
    }
    const beforeOutfits = unlockedOutfitIds();
    save.ink -= PET_FEED_COST;
    st.hearts = Math.min(PET_HEARTS_MAX, st.hearts + 1);
    let fullNow = false;
    if (st.hearts >= PET_HEARTS_MAX && !st.rewarded) {
      st.rewarded = true;
      save.ink += PET_FEED_REWARD;
      fullNow = true;
    }
    save.pets[id] = { hearts: st.hearts, rewarded: st.rewarded };
    const newOutfits = unlockedOutfitIds().filter(function (oid) { return beforeOutfits.indexOf(oid) < 0; });
    if (newOutfits.length) save.showOutfit = newOutfits[newOutfits.length - 1];
    persist();
    U.sfx.ok(Math.min(5, st.hearts)); U.sfx.meow('ok'); U.vibrate(10);
    const sc = $('screen').scrollTop;
    if (fullNow) {
      renderTab();
      $('screen').scrollTop = sc;
      const petPic = pt.img ? '<img src="' + pt.img + '" alt="' + U.esc(pt.name) + '">' : pt.emoji;
      XJ.overlay.open('' +
        '<div class="sheet-cat emoji-cat">' + petPic + '</div>' +
        '<h2>最佳拍档 · ' + U.esc(pt.name) + '！</h2>' +
        '<div class="sub">亲密度集满 ' + PET_HEARTS_MAX + ' 心，奖励 <b>+' + PET_FEED_REWARD + ' 墨点</b>！<br>「' + U.esc(pt.name) + '」会一直在小窝陪你背诗喵～</div>' +
        '<div class="stats">' +
          '<div class="stat"><b>+' + PET_FEED_REWARD + '</b><span>宠物奖励墨点</span></div>' +
          '<div class="stat"><b>' + PET_HEARTS_MAX + ' / ' + PET_HEARTS_MAX + '</b><span>亲密度</span></div>' +
          '<div class="stat"><b>' + save.ink + '</b><span>墨点余额</span></div>' +
        '</div>' +
        (newOutfits.length ? '<div class="unlock-line dress">🎀 还解锁了新装扮：' + newOutfits.map(function (oid) { return '<b>' + U.esc(OUTFIT_BY_ID[oid].name) + '</b>'; }).join('、') + ' <span class="new-tag">去衣橱看看</span></div>' : '') +
        '<div class="acts"><button class="btn primary block" id="ovPetOk" type="button">收下奖励 ♥</button></div>'
      );
      $('ovPetOk').onclick = function () { U.sfx.tap(); closeOverlay(); };
    } else {
      petSay = '喵～' + petFeedText(pt) + '（亲密度 +1）';
      renderTab();
      $('screen').scrollTop = sc;
      U.toast(petFeedText(pt) + ' 亲密度 +1 ♥', 1500);
    }
  }

  /* ---------- 小窝（小屋）：家具商店 + 自由摆放 ---------- */
  function roomHtml() {
    const got = decorCount();
    const full = got === POEMS.length;
    const petIds = unlockedPetIds();
    const positions = roomPositions();
    const ownedFurni = FURNI.filter(function (f) { return furniOwned(f.id); });
    const cap = full
      ? '诗喵的小窝装满啦！' + POEMS.length + ' 张诗签 + ' + petIds.length + ' 只萌宠都来陪你喵 ✨ 展示墙 12 枚 · 家具 ' + ownedFurni.length + '/' + FURNI.length + ' 件'
      : got === 0
        ? '收齐一首诗，解锁一件小窝装饰；集齐 ' + POEMS.length + ' 件把诗喵的小窝装满！诗签墙展示 12 枚，其余点下方诗签册换着摆～'
        : '已解锁 ' + got + ' 件装饰 · 萌宠 ' + petIds.length + '/' + PETS.length + ' · 再收 ' + (POEMS.length - got) + ' 首就满啦！';

    // 诗签展示墙：最多同时摆 12 枚（默认自动摆最新点亮的 12 枚，其余在下方诗签册可点选换着摆）
    let decorRoomHtml = '';
    const placedDecor = [];
    POEMS.forEach(function (p, i) {
      const key = 'd' + i;
      if (isDone(i) && positions[key] && placedDecor.length < ROOM_DECOR_MAX) placedDecor.push(i);
    });
    placedDecor.forEach(function (i) {
      const p = POEMS[i], key = 'd' + i, pos = positions[key];
      decorRoomHtml += '<button type="button" class="ritem room-item on' + (roomSelected === key ? ' sel' : '') + '" data-item="' + i + '" data-key="' + key + '" style="left:' + pos.x + '%;top:' + pos.y + '%;width:34px;height:34px" aria-label="' + U.esc(p.decorName) + '"><span class="ri-ic">' + p.decor + '</span></button>';
    });
    const placedSet = {};
    placedDecor.forEach(function (i) { placedSet[i] = true; });
    let ghostNeed = Math.max(0, ROOM_DECOR_MAX - placedDecor.length), ghostDone = 0;
    for (let gi = 0; gi < POEMS.length && ghostDone < ghostNeed; gi++) {
      if (placedSet[gi]) continue;
      const gs = DECOR_SLOTS[ghostDone];
      decorRoomHtml += '<span class="ritem ghost' + (isDone(gi) ? ' stored' : '') + '" data-item="' + gi + '" aria-hidden="true" style="left:' + gs.x + '%;top:' + gs.y + '%;width:34px;height:34px"><span class="ri-ic">' + POEMS[gi].decor + '</span></span>';
      ghostDone++;
    }
    let furniRoomHtml = '';
    FURNI.forEach(function (f) {
      const key = 'f_' + f.id;
      if (!furniOwned(f.id) || !positions[key]) return;
      const pos = positions[key];
      furniRoomHtml += '<button type="button" class="fitem room-item' + (roomSelected === key ? ' sel' : '') + (roomPending === key ? ' pending' : '') + '" data-fid="' + f.id + '" data-key="' + key + '" style="left:' + pos.x + '%;top:' + pos.y + '%;width:' + f.size + 'px;height:' + f.size + 'px" aria-label="' + U.esc(f.name) + '"><span class="ri-ic">' + furniSvg(f.id) + '</span></button>';
    });
    const lightColors = ['#ffe08a', '#ffb3cc', '#bdeede', '#bcdcff', '#ffe08a', '#ffb3cc'];
    let lightsHtml = '<svg viewBox="0 0 220 34" preserveAspectRatio="none" aria-hidden="true"><path d="M4 4 Q56 26 110 6 T216 8" fill="none" stroke="#d9a3b3" stroke-width="2.2" stroke-linecap="round"/>';
    for (let li = 0; li < 12; li++) {
      const t = (li + 0.5) / 12, lx = 4 + t * 212;
      const ly = 4 + Math.sin(t * Math.PI * 2) * 7 + 6;
      lightsHtml += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="5.5" fill="#fff2bf" opacity=".55"/><circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="3.2" fill="' + lightColors[li % lightColors.length] + '" stroke="#b65c79" stroke-width="1.3"/>';
    }
    lightsHtml += '</svg>';

    let bar;
    if (roomPending) {
      const meta = roomKeyMeta(roomPending);
      bar = '<div class="room-bar placing" id="roomBar"><span>点房间里想放的位置，放下「' + U.esc(meta.name) + '」</span><button type="button" class="rb-act ghost" id="btnRoomCancel">取消</button></div>';
    } else if (roomSelected) {
      const meta = roomKeyMeta(roomSelected);
      bar = '<div class="room-bar selected" id="roomBar"><span>已选中「' + U.esc(meta.name) + '」· 拖动可换位置</span><button type="button" class="rb-act danger" id="btnRoomStore">收进收纳</button><button type="button" class="rb-act ghost" id="btnRoomCancel">取消</button></div>';
    } else {
      bar = '<div class="room-bar" id="roomBar"><span>🖐️ 点诗签册 / 家具，再点房间放下；展示墙最多 12 枚诗签，房间里的可拖动</span></div>';
    }

    const furniShopHtml = FURNI.map(function (f) {
      const key = 'f_' + f.id;
      if (furniOwned(f.id)) {
        const isPlaced = !!positions[key];
        const st = roomPending === key ? '待摆放' : isPlaced ? (roomSelected === key ? '已选中' : '已摆出') : '收纳中';
        return '<button type="button" class="furni-card owned' + (isPlaced ? ' placed' : '') + (roomPending === key || roomSelected === key ? ' on' : '') + '" data-fid="' + f.id + '" data-key="' + key + '">' +
          '<span class="fc-ic">' + furniSvg(f.id) + '</span>' +
          '<span class="fc-nm">' + U.esc(f.name) + '</span>' +
          '<span class="fc-st">' + st + '</span>' +
        '</button>';
      }
      return '<div class="furni-card locked" data-fid="' + f.id + '">' +
        '<span class="fc-ic">' + furniSvg(f.id) + '</span>' +
        '<span class="fc-nm">' + U.esc(f.name) + '</span>' +
        '<button type="button" class="fc-buy" data-buy="' + f.id + '">🖋 ' + f.price + '</button>' +
      '</div>';
    }).join('');

    const decorChipsHtml = POEMS.map(function (p, i) {
      const on = isDone(i);
      const key = 'd' + i;
      const isPlaced = on && !!positions[key];
      const mark = on ? (roomPending === key ? '摆' : isPlaced ? '✓' : '＋') : '';
      return '<button class="decor-chip' + (on ? ' on' : '') + (roomPending === key || roomSelected === key ? ' focus' : '') + '" data-idx="' + i + '" data-key="' + key + '" type="button">' +
        '<span class="dc-ic">' + (on ? p.decor : '🔒') + '</span>' +
        '<span class="dc-txw">' +
          '<span class="dc-tx">' + (on ? U.esc(p.decorName) : '？待解锁') + '</span>' +
          '<span class="dc-from">' + (on ? '《' + U.esc(p.title) + '》' : '收齐《' + U.esc(p.title) + '》') + '</span>' +
        '</span>' +
        (mark ? '<span class="dc-mark' + (isPlaced ? ' on' : '') + '">' + mark + '</span>' : '') +
      '</button>';
    }).join('');

    const skinCls = roomSkinClasses();
    const moonLampHtml = activeSkinId('decor') === 'wd_moon'
      ? '<div class="rb-moonlamp" aria-hidden="true"><svg viewBox="0 0 40 66"><path d="M20 0v18" stroke="#c98a5a" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="36" r="17" fill="#fff2bf" opacity=".8"/><path d="M25 22a14 14 0 1 0 0 28 11.5 11.5 0 0 1 0-28z" fill="#ffe08a" stroke="#b65c79" stroke-width="2"/><path d="M20 53l2.4 5 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z" fill="#ffb3cc" stroke="#b65c79" stroke-width="1.4"/></svg></div>'
      : '';
    return '' +
      '<div class="brand-row">' +
        '<div class="brand"><span class="seal">喵</span><span>诗喵的小窝</span></div>' +
        '<button class="icon-btn" id="btnSound" aria-label="音效开关">♪</button>' +
      '</div>' +
      '<div class="room-hero">' +
        '<div class="room-big' + (roomPending ? ' placing' : '') + (skinCls ? ' ' + skinCls : '') + '" id="roomBig">' +
          '<div class="rb-window"><span class="rb-moon">🌙</span><span class="rb-star s1">✦</span><span class="rb-star s2">✦</span><span class="rb-star s3">✦</span><i class="rb-curtain cl"></i><i class="rb-curtain cr"></i><i class="rb-curtain-rod"></i></div>' +
          '<div class="rb-lights">' + lightsHtml + '</div>' +
          '<div class="rb-frame"><span class="rf-heart">♥</span><span class="rf-paw">🐾</span></div>' +
          moonLampHtml +
          '<div class="rb-plate">诗喵的小窝</div>' +
          '<div class="rb-wainscot"></div>' +
          '<div class="rb-board"><span class="rb-board-tag">诗签展示墙 · 12 枚</span></div>' +
          decorRoomHtml + furniRoomHtml +
          '<div class="rb-rug"></div>' +
          '<div class="rb-cat"><img src="' + XJ.catPicSrc(full ? 'cheer' : (got > 0 ? 'happy' : 'idle')) + '" alt="诗喵"></div>' +
          '<div class="rb-pets">' + petIds.map(function (id) { return '<span class="rb-pet" data-id="' + id + '">' + petIconHtml(PET_BY_ID[id], 'rb-pet-img') + '</span>'; }).join('') + '</div>' +
          (roomPending ? '<div class="room-place-tip">点一下这里放下 · 自动保存</div>' : '') +
        '</div>' +
      '</div>' +
      bar +
      '<div class="room-cap">' + cap + '</div>' +
      '<div class="room-actions">' +
        '<button type="button" class="room-tool" id="btnRoomAuto">✨ 一键自动摆放</button>' +
        '<span class="room-save-note">摆放自动保存 · 点房间里可拖动/收纳</span>' +
      '</div>' +
      '<div class="sec-title"><span>🏅 里程碑陈列</span><span class="sec-sub">每 7 首贴纸 · 每 21 首摆件</span></div>' +
      milestoneCardsHtml('room') +
      '<div class="sec-title"><span>🪑 家具商店</span><span class="ink-pill">🖋 墨点 <b id="roomInk">' + save.ink + '</b></span></div>' +
      '<div class="furni-grid">' + furniShopHtml + '</div>' +
      '<div class="sec-title"><span>🎨 小屋皮肤</span><span class="sec-sub">墙纸 / 地板 / 窗帘 / 墙饰 · 可购买可切换</span></div>' +
      '<div class="skin-shop" id="skinShop">' + skinShopHtml() + '</div>' +
      '<div class="sec-title"><span>🧧 诗签装饰</span><span class="sec-sub">收齐一首诗解锁一件 · 可摆可收纳</span></div>' +
      '<div class="decor-list">' + decorChipsHtml + '</div>' +
      '<div class="foot-note">家具、皮肤用墨点购买（闯关 / 贪吃蛇都能赚墨点）· 装扮去「装扮」页换 · 萌宠去「萌宠」页投喂<br><button class="linkbtn reset-link" id="btnResetSave" type="button">重置进度（从头再玩）</button></div>';
  }

  function roomEventPoint(room, clientX, clientY) {
    const r = room.getBoundingClientRect();
    const cw = room.clientWidth || ROOM_REF_W, ch = room.clientHeight || ROOM_REF_H;
    const px = clientX - (r.left + room.clientLeft);
    const py = clientY - (r.top + room.clientTop);
    return { x: U.clamp(px, 0, cw) / cw * 100, y: U.clamp(py, 0, ch) / ch * 100 };
  }

  function bindRoomItemDrag(el, room) {
    let drag = null;
    el.addEventListener('pointerdown', function (e) {
      if (roomPending) return;
      if (e.button != null && e.button !== 0) return;
      const key = el.dataset.key;
      if (!key || !roomKeyOwned(key)) return;
      const r = room.getBoundingClientRect();
      const it = el.getBoundingClientRect();
      const cw = room.clientWidth || ROOM_REF_W, ch = room.clientHeight || ROOM_REF_H;
      drag = {
        key: key, pointerId: e.pointerId, el: el,
        startX: e.clientX, startY: e.clientY,
        grabX: e.clientX - (it.left + it.width / 2),
        grabY: e.clientY - (it.top + it.height / 2),
        moved: false, map: roomPositions(),
        cw: cw, ch: ch, left: r.left + room.clientLeft, top: r.top + room.clientTop,
        size: it.width || roomKeyMeta(key).size
      };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!drag.moved) { drag.moved = true; el.classList.add('dragging'); roomSelected = drag.key; }
      const half = drag.size / 2;
      const cxpx = U.clamp(e.clientX - drag.grabX - drag.left, half + 2, drag.cw - half - 2);
      const cypx = U.clamp(e.clientY - drag.grabY - drag.top, half + 2, drag.ch - half - 2);
      const x = Math.round(cxpx / drag.cw * 1000) / 10;
      const y = Math.round(cypx / drag.ch * 1000) / 10;
      el.style.left = x + '%';
      el.style.top = y + '%';
      drag.map[drag.key] = { x: x, y: y };
      e.preventDefault();
    });
    const finish = function (e) {
      if (!drag || (e && e.pointerId !== drag.pointerId)) return;
      const d = drag; drag = null;
      el.classList.remove('dragging');
      try { el.releasePointerCapture(d.pointerId); } catch (err) {}
      if (d.moved) {
        setRoomLayoutFromMap(d.map);
        roomSelected = d.key; roomPending = '';
        U.sfx.tap();
      } else {
        roomSelected = d.key; roomPending = '';
      }
      const sc = $('screen').scrollTop;
      renderTab();
      $('screen').scrollTop = sc;
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
    el.addEventListener('click', function (e) { e.stopPropagation(); });
  }

  function bindRoom() {
    XJ.soundBtn($('btnSound'));
    const room = $('roomBig');

    document.querySelectorAll('.decor-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const i = Number(chip.dataset.idx);
        const key = 'd' + i;
        U.sfx.tap();
        if (!isDone(i)) {
          U.toast('收齐《' + POEMS[i].title + '》就能解锁「' + POEMS[i].decorName + '」喵～', 1400);
          return;
        }
        const pos = roomPositions();
        if (pos[key]) {
          roomSelected = key; roomPending = '';
          const sc = $('screen').scrollTop;
          renderTab(); $('screen').scrollTop = sc;
          U.toast('「' + POEMS[i].decorName + '」已经摆在展示墙上啦，可拖动或收进收纳', 1300);
        } else {
          const placedN = Object.keys(pos).filter(function (k) { return k.charAt(0) === 'd'; }).length;
          if (placedN >= ROOM_DECOR_MAX) {
            U.toast('诗签展示墙最多摆 12 枚，先把一枚收进收纳，再换上「' + POEMS[i].decorName + '」喵～', 1700);
            return;
          }
          roomPending = key; roomSelected = '';
          renderTab();
          U.toast('点房间里想放的位置，放下「' + POEMS[i].decorName + '」', 1300);
        }
      });
    });

    document.querySelectorAll('.furni-card.owned').forEach(function (card) {
      card.addEventListener('click', function () {
        const id = card.dataset.fid;
        const key = 'f_' + id;
        const f = FURNI_BY_ID[id];
        U.sfx.tap();
        const pos = roomPositions();
        if (pos[key]) {
          roomSelected = key; roomPending = '';
          const sc = $('screen').scrollTop;
          renderTab(); $('screen').scrollTop = sc;
          U.toast('「' + f.name + '」在小屋里，可直接拖动；选中后可收进收纳', 1300);
        } else {
          roomPending = key; roomSelected = '';
          renderTab();
          U.toast('点房间里想放的位置，放下「' + f.name + '」', 1300);
        }
      });
    });

    document.querySelectorAll('.fc-buy').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = btn.dataset.buy;
        const f = FURNI_BY_ID[id];
        if (!f || furniOwned(id)) return;
        if (save.ink < f.price) {
          U.sfx.bad();
          U.toast('墨点还差 ' + (f.price - save.ink) + '，去闯关或贪吃蛇赚墨点吧～', 1600);
          return;
        }
        save.ink -= f.price;
        save.furni.push(id);
        persist();
        U.sfx.chime();
        const sc = $('screen').scrollTop;
        renderTab(); $('screen').scrollTop = sc;
        if (save.room && save.room.custom) U.toast('买到「' + f.name + '」啦！已放进收纳，点它摆进小屋', 1500);
        else U.toast('买到「' + f.name + '」啦！已经自动摆进小屋 ✨', 1500);
      });
    });

    document.querySelectorAll('.skin-buy').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = btn.dataset.buysid;
        const sk = SKIN_BY_ID[id];
        if (!sk || save.skins.owned.indexOf(id) !== -1) return;
        if (save.ink < sk.price) {
          U.sfx.bad();
          U.toast('墨点还差 ' + (sk.price - save.ink) + '，去闯关或贪吃蛇赚墨点吧～', 1600);
          return;
        }
        save.ink -= sk.price;
        save.skins.owned.push(id);
        save.skins[sk.cat] = id;
        persist();
        U.sfx.chime();
        const sc = $('screen').scrollTop;
        renderTab(); $('screen').scrollTop = sc;
        U.toast('买到「' + sk.name + '」啦！已经换上啦 ✨', 1500);
      });
    });

    document.querySelectorAll('.skin-card.owned[data-apply]').forEach(function (card) {
      card.addEventListener('click', function () {
        const pair = (card.dataset.apply || '').split(':');
        const cat = pair[0], id = pair[1] || '';
        U.sfx.tap();
        if (activeSkinId(cat) === id) { U.toast('正在使用「' + (id ? SKIN_BY_ID[id].name : '原样式') + '」喵～', 1100); return; }
        if (!applySkin(cat, id)) return;
        const sc = $('screen').scrollTop;
        renderTab(); $('screen').scrollTop = sc;
        U.toast(id ? '已换上「' + SKIN_BY_ID[id].name + '」✨' : '已换回原样式喵～', 1300);
      });
    });

    $('btnRoomAuto').addEventListener('click', function () {
      U.sfx.tap();
      save.room = { custom: false, layout: {} };
      roomPending = ''; roomSelected = '';
      persist();
      const sc = $('screen').scrollTop;
      renderTab(); $('screen').scrollTop = sc;
      U.toast('已一键复位 · 自动摆放好啦 ✨', 1300);
    });

    if ($('btnRoomCancel')) $('btnRoomCancel').addEventListener('click', function () {
      U.sfx.tap();
      roomPending = ''; roomSelected = '';
      const sc = $('screen').scrollTop;
      renderTab(); $('screen').scrollTop = sc;
    });
    if ($('btnRoomStore')) $('btnRoomStore').addEventListener('click', function () {
      const key = roomSelected;
      if (!key || !roomKeyOwned(key)) return;
      const cur = roomPositions();
      if (cur[key]) {
        const meta = roomKeyMeta(key);
        delete cur[key];
        setRoomLayoutFromMap(cur);
        roomSelected = ''; roomPending = '';
        const sc = $('screen').scrollTop;
        renderTab(); $('screen').scrollTop = sc;
        U.toast('「' + meta.name + '」已收进收纳，点家具库里的它还能再摆出来', 1400);
      }
    });

    $('btnResetSave').addEventListener('click', function () {
      if (!window.confirm('确定要清空诗签、墨点和小窝，从头再玩吗？')) return;
      resetSave();
    });

    room.querySelectorAll('.room-item').forEach(function (el) { bindRoomItemDrag(el, room); });

    room.addEventListener('click', function (e) {
      if (!roomPending) return;
      const key = roomPending;
      if (!roomKeyOwned(key)) { roomPending = ''; return; }
      const pt = roomEventPoint(room, e.clientX, e.clientY);
      const meta = roomKeyMeta(key);
      const cur = roomPositions();
      cur[key] = clampRoomPos(key, pt.x, pt.y);
      setRoomLayoutFromMap(cur);
      roomPending = ''; roomSelected = key;
      const sc = $('screen').scrollTop;
      renderTab(); $('screen').scrollTop = sc;
      U.sfx.tap();
      U.toast('「' + meta.name + '」摆好啦 ✨', 1100);
    });
  }

  function resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    save = defaultSave();
    play = null;
    roomPending = ''; roomSelected = '';
    closeOverlay();
    tab = 'home';
    renderTab();
    U.toast('进度已清空，从头开始喵～', 1300);
  }

  /* =========================================================
     关卡（阶段 A 找错字 → 阶段 B 接诗配对 → 合并结算）
     ========================================================= */
  function openLevel(i) {
    if (!isUnlocked(i)) {
      U.sfx.bad();
      U.toast('先通关上一首，才能解锁《' + POEMS[i].title + '》喵～', 1500);
      return;
    }
    U.sfx.tap();
    startLevel(i);
  }

  function leavePlay() {
    play = null;
    closeOverlay();
    tab = 'home';
    renderTab();
  }

  function startLevel(i) {
    const p = POEMS[i];
    closeOverlay();
    if (i === 0 && tutActive() && !save.tut.home) { save.tut.home = true; persist(); }
    const timeMax = aTimeFor(i);
    play = {
      idx: i, poem: p, stage: 'A',
      a: { hearts: A_HEARTS, timeLeft: timeMax, timeMax: timeMax, found: {}, foundCount: 0, wrongTaps: 0, hintUsed: false, revived: false, running: true, lastTick: performance.now(), score: 0, timeUsed: 0 },
      b: null
    };
    renderPlayShell();
    startStageA();
  }

  function renderPlayShell() {
    disposeStage();
    const p = play.poem;
    const screen = $('screen');
    $('tabbar').classList.add('hidden');
    screen.className = 'screen play';
    screen.innerHTML = '' +
      '<header class="nav">' +
        '<button class="back" id="btnBack" aria-label="返回首页" type="button">‹</button>' +
        '<span class="nav-title" id="playTitle">' + U.esc(p.title) + ' · 两关</span>' +
        '<div class="brand-tools">' +
          '<button class="icon-btn" id="btnHelpPlay" aria-label="玩法帮助" type="button">?</button>' +
          '<button class="icon-btn" id="btnSound" aria-label="音效开关" type="button">♪</button>' +
        '</div>' +
      '</header>' +
      '<div class="step-bar">' +
        '<span class="step" id="stepA">① 找错字</span>' +
        '<span class="step-arrow">→</span>' +
        '<span class="step" id="stepB">② 接诗配对</span>' +
      '</div>' +
      '<div id="stageA"></div>' +
      '<div id="stageB" class="hidden"></div>';
    XJ.soundBtn($('btnSound'));
    const hp = $('btnHelpPlay');
    if (hp) hp.addEventListener('click', openHelp);
    $('btnBack').addEventListener('click', function () { U.sfx.tap(); leavePlay(); });
    screen.scrollTop = 0;
  }

  /* ---------- 阶段 A：找错字 ---------- */
  function skipTutorial() {
    save.tut.skipped = true;
    persist();
    document.querySelectorAll('.tut-card.inline, .tut-bar').forEach(function (el) { el.classList.add('hidden'); });
    document.querySelectorAll('.pcard.tut-hi').forEach(function (el) { el.classList.remove('tut-hi'); });
    U.toast('已跳过新手引导，可随时点右上角「?」看玩法喵～', 1500);
  }

  function startStageA() {
    closeOverlay();
    const p = play.poem;
    const a = play.a;
    a.timeMax = aTimeFor(play.idx);
    a.hearts = A_HEARTS; a.timeLeft = a.timeMax; a.found = {}; a.foundCount = 0;
    a.wrongTaps = 0; a.hintUsed = false; a.revived = false; a.running = true;
    a.lastTick = performance.now(); a.score = 0; a.timeUsed = 0;
    play.stage = 'A';
    const showTutA = tutActive() && play.idx === 0 && !save.tut.a;
    const sa = $('stageA'), sb = $('stageB');
    sa.classList.remove('hidden'); sb.classList.add('hidden');
    $('stepA').classList.add('on'); $('stepA').classList.remove('done'); $('stepB').classList.remove('on'); $('stepB').classList.remove('done');
    sa.innerHTML = '' +
      '<div class="a-hud">' +
        '<div class="fish-row" id="hearts" aria-label="小鱼干"></div>' +
        '<div class="a-timer">' +
          '<div class="a-time-num">⏱ <span id="timeNum">' + a.timeMax + '</span> 秒</div>' +
          '<div class="a-time-bar"><div class="a-time-fill" id="timeFill"></div></div>' +
        '</div>' +
        '<div class="a-progress">已抓 <b id="progFound">0</b>/' + p.errors.length + '</div>' +
      '</div>' +
      '<div class="cat-row">' +
        '<div class="cat-box" id="catA"></div>' +
        '<div class="cat-bubble" id="bubbleA">这首《' + U.esc(p.title) + '》我背错了 <b>' + p.errors.length + ' 个字</b>，帮我找出来喵～</div>' +
      '</div>' +
      (showTutA ? '<div class="tut-card inline" id="tutA">' +
        '<div class="tut-head"><span class="tut-step">新手引导 · 第 1 步 / 共 3 步 · 点错字</span><button class="tut-skip" id="tutASkip" type="button">跳过引导</button></div>' +
        '<div class="tut-body"><span class="tut-num">1</span> 点一下诗里写错的字：点对会变粉红 ✓，还会告诉你为什么错喵～' +
          '<div class="tut-sub">点错会掉 1 条小鱼干；找齐 2 个错字就进入第 2 关「接诗配对」</div></div>' +
      '</div>' : '') +
      '<div class="find-card">' +
        '<div class="find-head">' +
          '<div class="find-title">' + U.esc(p.title) + '</div>' +
          '<div class="find-author">' + U.esc(p.author) + '</div>' +
        '</div>' +
        '<div class="find-tip">✏️ 这首诗里藏了 <b>' + p.errors.length + '</b> 个错别字，点出来！</div>' +
        '<div class="poem-rows" id="poemRows"></div>' +
        '<div class="found-notes" id="foundNotes"></div>' +
      '</div>' +
      '<div class="a-acts">' +
        '<button class="btn ghost sm" id="btnHint" type="button"><span>💡 提示 1 个错字</span><span class="tip-tag">本关 1 次</span></button>' +
      '</div>' +
      '<div class="a-notes-line">点对变粉红 ✓，还告诉小朋友为什么错<br>点错掉一条小鱼干；掉光或超时 → 看视频可以复活喵</div>';
    $('catA').innerHTML = XJ.catFace('idle');
    buildPoemGrid();
    renderAHud();
    renderANotes();
    $('btnHint').addEventListener('click', useAHint);
    const tas = $('tutASkip');
    if (tas) tas.addEventListener('click', function () { U.sfx.tap(); skipTutorial(); });
    ensureTick();
    const sc = $('screen'); if (sc) sc.scrollTop = 0;
  }

  function buildPoemGrid() {
    const p = play.poem;
    const rows = wrongRows(p);
    const wrap = $('poemRows');
    wrap.innerHTML = '';
    rows.forEach((row, r) => {
      const rw = document.createElement('div');
      rw.className = 'poem-row' + (row.length < 5 ? ' short' : '');
      rw.style.gridTemplateColumns = row.length < 5 ? 'repeat(' + row.length + ', 58px)' : 'repeat(' + row.length + ', 1fr)';
      row.forEach((ch, c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'poem-char';
        b.textContent = ch;
        b.dataset.key = r + '-' + c;
        b.addEventListener('click', function () { onCharClick(b); });
        rw.appendChild(b);
      });
      wrap.appendChild(rw);
    });
  }

  function findErr(key) {
    const p = play.poem;
    for (let i = 0; i < p.errors.length; i++) {
      const e = p.errors[i];
      if ((e.r + '-' + e.c) === key) return e;
    }
    return null;
  }

  function renderAHud() {
    const a = play.a, p = play.poem;
    const heartsEl = $('hearts'); if (!heartsEl) return;
    heartsEl.innerHTML = Array.from({ length: A_HEARTS }, (_, i) =>
      '<span class="fish' + (i < a.hearts ? '' : ' lost') + '">🐟</span>').join('');
    const tn = $('timeNum'), tf = $('timeFill'), pf = $('progFound');
    if (tn) tn.textContent = Math.max(0, Math.ceil(a.timeLeft));
    if (tf) {
      tf.style.width = (U.clamp(a.timeLeft / (a.timeMax || A_TIME), 0, 1) * 100).toFixed(1) + '%';
      tf.classList.toggle('low', a.timeLeft < 10);
    }
    if (pf) pf.textContent = a.foundCount;
  }

  function renderANotes() {
    const a = play.a, p = play.poem;
    const box = $('foundNotes'); if (!box) return;
    const foundErrs = p.errors.filter((e) => a.found[e.r + '-' + e.c]);
    if (!foundErrs.length) {
      box.innerHTML = '<div class="found-empty">找到的错字会记在这里</div>';
      return;
    }
    box.innerHTML = foundErrs.map((e) =>
      '<div class="found-note"><b>' + e.wrong + ' → ' + e.right + '</b><span>' + U.esc(e.note) + '</span></div>').join('');
  }

  function setCatA(mood, html) {
    const box = $('catA'); if (!box) return;
    box.classList.remove('hop'); void box.offsetWidth;
    box.innerHTML = XJ.catFace(mood);
    box.classList.add('hop');
    const b = $('bubbleA');
    if (html && b) {
      b.innerHTML = html;
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    }
  }

  function onCharClick(btn) {
    const a = play.a, p = play.poem;
    if (!a.running || play.stage !== 'A') return;
    const key = btn.dataset.key;
    if (a.found[key]) return;
    const err = findErr(key);
    if (err) {
      a.found[key] = true;
      a.foundCount++;
      a.score += 50;
      btn.classList.remove('hint');
      btn.classList.add('found', 'tap-ok');
      U.sfx.ok(a.foundCount); U.sfx.meow('ok'); U.vibrate(10);
      if (play.idx === 0 && tutActive() && !save.tut.a) {
        save.tut.a = true; persist();
        const tb = $('tutA'); if (tb) tb.classList.add('hidden');
      }
      renderANotes(); renderAHud();
      if (a.foundCount === p.errors.length) {
        a.running = false;
        a.timeUsed = Math.max(1, Math.round((a.timeMax || A_TIME) - a.timeLeft));
        a.score += Math.max(0, Math.ceil(a.timeLeft)) * 2;
        setCatA('cheer', '喵喵喵！' + p.errors.length + ' 个错字都抓到啦，谢谢你喵！');
        setTimeout(stageAClear, 650);
      } else {
        setCatA('happy', '喵呜！抓到「' + err.wrong + '」，应该写 <b>' + err.right + '</b> 喵！');
        U.toast('抓到 1 个错字！还有 ' + (p.errors.length - a.foundCount) + ' 个喵', 1100);
      }
    } else {
      a.wrongTaps++; a.hearts--;
      btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
      U.sfx.bad(); U.sfx.meow('sad'); U.vibrate([10, 25, 10]);
      renderAHud();
      if (a.hearts > 0) {
        setCatA('worried', '喵？这个字没错呀，掉了一条小鱼干…');
        U.toast('这个字没错 · 掉了一条小鱼干', 1200);
      } else {
        stageAFail('hearts');
      }
    }
  }

  function useAHint() {
    const a = play.a, p = play.poem;
    if (!a.running || play.stage !== 'A' || a.hintUsed) return;
    const err = p.errors.find((e) => !a.found[e.r + '-' + e.c]);
    if (!err) return;
    a.hintUsed = true;
    const btn = $('btnHint');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>💡 本关提示已用</span><span class="tip-tag">本关已用</span>';
    }
    const cell = document.querySelector('.poem-char[data-key="' + err.r + '-' + err.c + '"]');
    if (cell) cell.classList.add('hint');
    U.sfx.tap();
    setCatA('idle', '看！闪闪发光那个字就是错字喵～点它！');
  }

  function stageAFail(reason) {
    const a = play.a, p = play.poem;
    a.running = false;
    const remain = p.errors.filter((e) => !a.found[e.r + '-' + e.c]).length;
    const title = reason === 'time' ? '时 间 到 啦' : '小 鱼 干 掉 光 了';
    const sub = reason === 'time'
      ? '还差 ' + remain + ' 个错字没找到。' + (a.timeMax || A_TIME) + ' 秒比想象中紧吧喵？'
      : '还差 ' + remain + ' 个错字没找到。点错太多啦，看清楚再出手喵。';
    setCatA('worried', reason === 'time' ? '时间到啦喵…还差 ' + remain + ' 个字没找到' : '呜…小鱼干掉光了，还差 ' + remain + ' 个字没找到');
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('worried') + '</div>' +
      '<h2>' + title + '</h2>' +
      '<div class="sub">' + sub + '</div>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + a.foundCount + ' / ' + p.errors.length + '</b><span>已抓错字</span></div>' +
        '<div class="stat"><b>' + a.wrongTaps + '</b><span>点错次数</span></div>' +
        '<div class="stat"><b>' + Math.max(0, Math.ceil(a.timeLeft)) + '</b><span>剩余秒数</span></div>' +
      '</div>' +
      '<div class="acts">' +
        '<button class="btn primary block" id="ovRevive" type="button">📺 看视频复活：+1 条小鱼干 +10 秒</button>' +
        '<div class="row2">' +
          '<button class="btn ghost sm" id="ovAgain" type="button">🔄 重开第一关</button>' +
          '<button class="btn ghost sm" id="ovHomeAA" type="button">回首页</button>' +
        '</div>' +
      '</div>'
    );
    $('ovRevive').onclick = function () {
      a.hearts = 1; a.revived = true;
      a.timeLeft = Math.max(a.timeLeft, 0) + 10;
      a.lastTick = performance.now();
      a.running = true;
      closeOverlay();
      renderAHud();
      U.sfx.tap();
      setCatA('idle', '又有力气啦喵！再找找看～');
      U.toast('复活成功：+1 条小鱼干 +10 秒！', 1500);
    };
    $('ovAgain').onclick = function () { U.sfx.tap(); startStageA(); };
    $('ovHomeAA').onclick = function () { U.sfx.tap(); leavePlay(); };
  }

  function stageAClear() {
    if (!play || play.stage !== 'A') return;
    const a = play.a, p = play.poem;
    $('stepA').classList.remove('on'); $('stepA').classList.add('done');
    U.sfx.chime();
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('cheer') + '</div>' +
      '<h2>第一关 · 找错字过关！</h2>' +
      '<div class="sub">《' + U.esc(p.title) + '》' + p.errors.length + ' 个错字都改好啦 · 用时 ' + a.timeUsed + ' 秒 · 点错 ' + a.wrongTaps + ' 次</div>' +
      '<div class="stats">' +
        '<div class="stat"><b>+' + inkForRaw(a.score) + '</b><span>第一关墨点</span></div>' +
        '<div class="stat"><b>' + a.timeUsed + ' 秒</b><span>用时</span></div>' +
        '<div class="stat"><b>' + a.wrongTaps + '</b><span>点错</span></div>' +
      '</div>' +
      '<div class="acts">' +
        '<button class="btn primary block" id="ovToB" type="button">第二关：接诗配对 ›</button>' +
        '<div class="row2">' +
          '<button class="btn ghost sm" id="ovReA" type="button">再找一遍</button>' +
          '<button class="btn ghost sm" id="ovHomeAC" type="button">回首页</button>' +
        '</div>' +
      '</div>'
    );
    $('ovToB').onclick = function () { U.sfx.tap(); startStageB(); };
    $('ovReA').onclick = function () { U.sfx.tap(); startStageA(); };
    $('ovHomeAC').onclick = function () { U.sfx.tap(); leavePlay(); };
  }

  /* ---------- 阶段 B：接诗配对 ---------- */
  function dealB(targetIdx) {
    const p = POEMS[targetIdx];
    const tp = targetPairs(p);
    const pairs = [];
    for (let k = 0; k < tp; k++) {
      pairs.push({ pid: pairs.length, poemIdx: targetIdx, target: true, lines: [p.lines[2 * k], p.lines[2 * k + 1]] });
    }
    // 干扰牌：从其他诗里随机抽「上下句对」，凑满 8 对（16 张牌）；长诗目标对多，干扰对相应减少
    const pool = [];
    POEMS.forEach((op, oi) => {
      if (oi === targetIdx) return;
      for (let k = 0; k + 1 < op.lines.length; k += 2) pool.push({ oi: oi, k: k });
    });
    const picked = U.shuffle(pool, Math.random).slice(0, B_STACKS - tp);
    picked.forEach((it) => {
      const op = POEMS[it.oi];
      pairs.push({ pid: pairs.length, poemIdx: it.oi, target: false, lines: [op.lines[it.k], op.lines[it.k + 1]] });
    });
    const cards = [];
    pairs.forEach((pr) => {
      cards.push({ pid: pr.pid, role: 'u', line: pr.lines[0], poemIdx: pr.poemIdx, target: pr.target });
      cards.push({ pid: pr.pid, role: 'l', line: pr.lines[1], poemIdx: pr.poemIdx, target: pr.target });
    });
    // 发牌：保证最上面 8 张里至少有一对「上句 + 下句」可接（新手引导才能稳定高亮示范；猫爪接一联也随时可用）
    let stacks;
    for (let tries = 0; tries < 40; tries++) {
      const deck = U.shuffle(cards, Math.random);
      stacks = Array.from({ length: B_STACKS }, () => []);
      for (let i = 0; i < B_STACKS; i++) {
        stacks[i].push(deck[i]);
        stacks[i].push(deck[B_STACKS + i]);
      }
      const seen = {};
      let hasPair = false;
      for (let i = 0; i < stacks.length; i++) {
        const top = stacks[i][stacks[i].length - 1];
        if (seen[top.pid]) { hasPair = true; break; }
        seen[top.pid] = true;
      }
      if (hasPair) break;
    }
    return { stacks: stacks, pairs: pairs };
  }

  function startStageB() {
    closeOverlay();
    const p = play.poem;
    play.stage = 'B';
    const dealt = dealB(play.idx);
    play.b = {
      stacks: dealt.stacks, pairs: dealt.pairs, tray: [],
      targetPairs: targetPairs(p),
      clearedTarget: 0, clearedOther: 0, cleared: 0,
      score: 0, combo: 0, maxCombo: 0, hintUsed: false, undoUsed: false, failed: false,
      elapsedMs: 0, lastTs: performance.now(), running: true, busy: false, maxTray: 0
    };
    $('stageA').classList.add('hidden');
    const sb = $('stageB');
    sb.classList.remove('hidden');
    $('stepB').classList.add('on');
    sb.innerHTML = '' +
      '<div class="b-topline">' +
        '<span>🎯 收齐《<b>' + U.esc(p.title) + '</b>》的 ' + play.b.targetPairs + ' 联</span>' +
        '<span>⏱ <b id="bTime">0</b> 秒 · 已收 <b id="bDone">0</b>/' + play.b.targetPairs + ' 联</span>' +
      '</div>' +
      '<div class="cat-row">' +
        '<div class="cat-box" id="catB"></div>' +
        '<div class="cat-bubble" id="bubbleB"></div>' +
      '</div>' +
      '<div class="tut-card inline hidden" id="tutB">' +
        '<div class="tut-head"><span class="tut-step">新手引导 · 第 2 步 / 共 3 步 · 接一联</span><button class="tut-skip" id="tutBSkip" type="button">跳过引导</button></div>' +
        '<div class="tut-body" id="tutBBody"></div>' +
      '</div>' +
      '<div class="rule-card">' +
        '<div class="rule-line"><span class="badge u">上</span> 上句牌 ＋ <span class="badge l">下</span> 它的下句牌 → 进诗笈自动接上消失</div>' +
        '<div class="rule-sub">带 <b>✦</b> 金边的是《' + U.esc(p.title) + '》的牌，先收齐它！配对 +' + inkForRaw(100) + ' 墨点起 · 连击加分</div>' +
      '</div>' +
      '<div class="pile-wrap"><div class="pile-board" id="bBoard"></div></div>' +
      '<div class="tray">' +
        '<div class="tray-head">' +
          '<span>🐾 诗笈 <b>（最多 ' + B_TRAY_MAX + ' 格，接上自动清 2 格）</b></span>' +
          '<b id="bTrayCount">0 / ' + B_TRAY_MAX + '</b>' +
        '</div>' +
        '<div class="tray-slots" id="bTray"></div>' +
        '<div class="tray-note">牌被压住了？先拿最上面那张 · 上句粉色，下句薄荷绿</div>' +
      '</div>' +
      '<div class="play-rewards">' +
        '<div class="reward-score">✨ <b id="bScore">0</b><small>墨点</small></div>' +
        '<div class="reward-combo" id="bCombo">🐾 配对连击</div>' +
        '<div class="reward-stars" id="bStars">☆☆</div>' +
      '</div>' +
      '<div class="b-acts">' +
        '<button class="btn ghost sm" id="btnBHint" type="button">🐾 猫爪接一联 <span class="tip-tag">本关 1 次</span></button>' +
        '<button class="btn ghost sm" id="btnBUndo" type="button">🐟 鱼干撤回 <span class="tip-tag">本关 1 次</span></button>' +
      '</div>' +
      '<button class="linkbtn stage-link" id="btnBRestart" type="button">🔄 重新开始这一关</button>';
    $('catB').innerHTML = XJ.catFace('idle');
    $('btnBHint').addEventListener('click', function () { U.sfx.tap(); useBHint(); });
    $('btnBUndo').addEventListener('click', useBUndo);
    $('btnBRestart').addEventListener('click', function () { U.sfx.tap(); startLevel(play.idx); });
    const tbs = $('tutBSkip');
    if (tbs) tbs.addEventListener('click', function () { U.sfx.tap(); skipTutorial(); });
    const sc = $('screen'); if (sc) sc.scrollTop = 0;
    renderB();
    const showTutB = tutActive() && play.idx === 0 && !save.tut.b;
    setCatB('idle', showTutB
      ? '跟着金框提示试一次：先点金框里的「上」句牌，再点它的「下」句牌，就会进诗笈消失啦！'
      : '把《' + U.esc(p.title) + '》的上下句接起来，收齐 ' + play.b.targetPairs + ' 联就过关喵！');
  }

  function tutPairTops() {
    const b = play && play.b;
    if (!b) return null;
    const tops = [];
    b.stacks.forEach(function (st, si) { if (st.length) tops.push({ c: st[st.length - 1], si: si }); });
    const byPid = {};
    tops.forEach(function (t) { (byPid[t.c.pid] = byPid[t.c.pid] || []).push(t); });
    const pids = Object.keys(byPid).map(Number).filter(function (p) { return byPid[p].length === 2; });
    if (!pids.length) return null;
    const targetPid = pids.find(function (p) { return b.pairs[p] && b.pairs[p].target; });
    const pid = targetPid != null ? targetPid : pids[0];
    return byPid[pid];
  }

  function markTutB() {
    if (play && play.idx === 0 && tutActive() && !save.tut.b) { save.tut.b = true; persist(); }
  }

  function updateTutB() {
    const box = $('tutB');
    if (!box) return;
    const show = !!(play && play.stage === 'B' && tutActive() && play.idx === 0 && !save.tut.b);
    document.querySelectorAll('.pcard.tut-hi').forEach(function (el) { el.classList.remove('tut-hi'); });
    if (!show) { box.classList.add('hidden'); return; }
    const pair = tutPairTops();
    box.classList.remove('hidden');
    const body = $('tutBBody');
    if (body) body.innerHTML = pair
      ? '<span class="tut-num">2</span> 接一联：金框里的两张是一对——先点 <b>「上」句牌</b>，再点它的 <b>「下」句牌</b>，就会手拉手进诗笈消失啦！' +
        '<div class="tut-sub">带 <b>✦</b> 金边的是这首诗的牌，先收齐本诗的目标联喵～</div>'
      : '<span class="tut-num">2</span> 接一联：先点一张牌放进诗笈，再找它的「上句 + 下句」配成一对就能消掉～' +
        '<div class="tut-sub">带 <b>✦</b> 金边的是这首诗的牌，先收齐本诗的目标联喵～</div>';
    if (pair) {
      pair.forEach(function (it) {
        const el = document.querySelector('.pstack[data-si="' + it.si + '"] .pcard.top');
        if (el) el.classList.add('tut-hi');
      });
    }
  }

  function renderB() {
    const b = play.b;
    if (!b) return;
    renderBBoard();
    renderBTray();
    $('bTime').textContent = Math.floor(b.elapsedMs / 1000);
    $('bDone').textContent = b.clearedTarget;
    $('bScore').textContent = inkForRaw(b.score);
    $('bCombo').textContent = b.combo ? '🐾 连击 ×' + b.combo : '🐾 配对连击';
    $('bCombo').classList.toggle('hot', b.combo >= 2);
    $('bStars').textContent = '★'.repeat(b.clearedTarget) + '☆'.repeat(Math.max(0, play.b.targetPairs - b.clearedTarget));
    const undo = $('btnBUndo');
    if (undo && !b.undoUsed) undo.disabled = b.tray.length === 0 || !b.running;
    updateTutB();
  }

  function renderBBoard() {
    const b = play.b, board = $('bBoard');
    if (!board) return;
    board.innerHTML = '';
    b.stacks.forEach((st, si) => {
      const stackEl = document.createElement('div');
      stackEl.className = 'pstack';
      stackEl.dataset.si = String(si);
      st.forEach((card, idx) => {
        const isTop = idx === st.length - 1;
        const el = document.createElement('div');
        el.className = 'pcard ' + (isTop ? 'top' : 'covered') + (isTop && card.target ? ' target' : '');
        el.style.bottom = ((st.length - 1 - idx) * 13) + 'px';
        el.style.zIndex = String(idx + 1);
        if (isTop) {
          el.innerHTML =
            '<span class="badge ' + card.role + '">' + (card.role === 'u' ? '上' : '下') + '</span>' +
            '<span class="pline">' + U.esc(card.line) + '</span>' +
            (card.target ? '<span class="pstar">✦</span>' : '');
          el.addEventListener('click', function () { onPickB(si); });
        } else {
          el.addEventListener('click', function () { onCoveredB(el); });
        }
        stackEl.appendChild(el);
      });
      board.appendChild(stackEl);
    });
  }

  function renderBTray() {
    const b = play.b, trayEl = $('bTray');
    if (!trayEl) return;
    const boxes = [];
    for (let i = 0; i < B_TRAY_MAX; i++) {
      const c = b.tray[i];
      boxes.push(c
        ? '<span class="tslot filled ' + (c.role === 'u' ? 'up' : 'low') + '"><span class="tline">' + U.esc(c.line) + '</span></span>'
        : '<span class="tslot"></span>');
    }
    trayEl.innerHTML = boxes.join('');
    const count = $('bTrayCount');
    if (count) {
      count.textContent = b.tray.length + ' / ' + B_TRAY_MAX;
      count.classList.toggle('danger', b.tray.length >= B_TRAY_MAX - 1);
    }
    const undo = $('btnBUndo');
    if (undo && !b.undoUsed) undo.disabled = b.tray.length === 0 || !b.running;
  }

  function setCatB(mood, html) {
    const box = $('catB'); if (!box) return;
    box.classList.remove('hop'); void box.offsetWidth;
    box.innerHTML = XJ.catFace(mood);
    box.classList.add('hop');
    const bub = $('bubbleB');
    if (html && bub) {
      bub.innerHTML = html;
      bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
    }
  }

  function onCoveredB(el) {
    const b = play.b;
    if (!b || !b.running || b.busy) return;
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    U.sfx.tap();
    U.toast('被压住了喵，先拿这一摞最上面那张', 1100);
    setCatB('surprised', '喵？被压住了啦，先拿这一摞最上面那张牌！');
  }

  function onPickB(si) {
    const b = play.b;
    if (!b || !b.running || b.busy) return;
    const st = b.stacks[si];
    if (!st.length) return;
    const card = st[st.length - 1];
    const el = document.querySelector('.pstack[data-si="' + si + '"] .pcard.top');
    b.busy = true;
    if (el) el.classList.add('picked-ok');
    U.sfx.tap(); U.vibrate(6);
    setTimeout(function () {
      b.busy = false;
      if (!play || play.stage !== 'B') return;
      st.pop();
      b.tray.push({ pid: card.pid, role: card.role, line: card.line, si: si, target: card.target, poemIdx: card.poemIdx });
      if (b.tray.length > b.maxTray) b.maxTray = b.tray.length;
      const up = b.tray.find(function (c) { return c.role === 'u' && b.tray.some(function (d) { return d.role === 'l' && d.pid === c.pid; }); });
      if (up) {
        const low = b.tray.find(function (c) { return c.role === 'l' && c.pid === up.pid; });
        b.tray = b.tray.filter(function (c) { return c !== up && c !== low; });
        const pr = b.pairs[up.pid];
        b.cleared++;
        markTutB();
        if (pr.target) b.clearedTarget++; else b.clearedOther++;
        b.combo = b.tray.length === 0 ? b.combo + 1 : 1;
        b.maxCombo = Math.max(b.maxCombo, b.combo);
        const points = 100 + Math.min(Math.max(0, b.combo - 1), 4) * 25;
        const scoreBefore = b.score;
        b.score += points;
        const inkDelta = inkForRaw(b.score) - inkForRaw(scoreBefore);
        U.sfx.ok(Math.min(5, b.combo)); U.sfx.meow('ok'); U.vibrate(12);
        if (pr.target) {
          setCatB('cheer', '接上啦！《' + U.esc(play.poem.title) + '》已收 <b>' + b.clearedTarget + '/' + play.b.targetPairs + '</b> 联 · +' + inkDelta + ' 墨点 · 连击 ×' + b.combo + '！');
        } else {
          setCatB('cheer', '这是《' + U.esc(POEMS[pr.poemIdx].title) + '》的句子，也接上啦！+' + inkDelta + ' 墨点 · 连击 ×' + b.combo);
        }
        renderB();
        if (b.clearedTarget >= play.b.targetPairs) {
          b.running = false;
          U.sfx.chime();
          setTimeout(levelClear, 700);
        }
        return;
      }
      if (b.tray.length >= B_TRAY_MAX) {
        renderB();
        stageBFail();
        return;
      }
      renderB();
      const left = B_TRAY_MAX - b.tray.length;
      if (left <= 2) setCatB('worried', '诗笈只剩 <b>' + left + '</b> 格了喵！快找能接上的两句！');
      else setCatB('happy', '收进诗笈啦～快找它的另一半喵！');
    }, 170);
  }

  function useBHint() {
    const b = play.b;
    if (!b || !b.running || b.busy || b.hintUsed) return;
    const tops = [];
    b.stacks.forEach(function (st, si) { if (st.length) tops.push({ c: st[st.length - 1], si: si }); });
    const byPid = {};
    tops.forEach(function (t) { (byPid[t.c.pid] = byPid[t.c.pid] || []).push(t); });
    const pids = Object.keys(byPid).map(Number).filter(function (p) { return byPid[p].length === 2; });
    if (!pids.length) { U.toast('现在没有能直接配的对子啦，先翻一张牌喵', 1300); return; }
    const targetPid = pids.find(function (p) { return b.pairs[p].target; });
    const pid = targetPid != null ? targetPid : pids[0];
    b.hintUsed = true;
    const hint = $('btnBHint');
    if (hint) {
      hint.disabled = true;
      hint.innerHTML = '🐾 猫爪帮忙已用 <span class="tip-tag">本关已用</span>';
    }
    const pair = byPid[pid];
    pair.forEach(function (it) {
      const st = b.stacks[it.si];
      const i = st.indexOf(it.c);
      if (i >= 0) st.splice(i, 1);
    });
    const pr = b.pairs[pid];
    b.cleared++;
    markTutB();
    if (pr.target) b.clearedTarget++; else b.clearedOther++;
    b.combo = b.tray.length === 0 ? b.combo + 1 : 1;
    b.maxCombo = Math.max(b.maxCombo, b.combo);
    const points = 100 + Math.min(Math.max(0, b.combo - 1), 4) * 25;
    const scoreBefore = b.score;
    b.score += points;
    const inkDelta = inkForRaw(b.score) - inkForRaw(scoreBefore);
    U.sfx.ok(Math.min(5, b.combo)); U.sfx.meow('ok');
    setCatB('cheer', pr.target
      ? '猫爪帮你接上《' + U.esc(play.poem.title) + '》的一联！已收 <b>' + b.clearedTarget + '/' + play.b.targetPairs + '</b> 联 · +' + inkDelta + ' 墨点'
      : '猫爪帮你接上《' + U.esc(POEMS[pr.poemIdx].title) + '》的一联！+' + inkDelta + ' 墨点');
    renderB();
    if (b.clearedTarget >= play.b.targetPairs) {
      b.running = false;
      U.sfx.chime();
      setTimeout(levelClear, 650);
    }
  }

  function useBUndo() {
    const b = play.b;
    if (!b || !b.running || b.busy || b.undoUsed || !b.tray.length) return;
    const card = b.tray.pop();
    const stack = b.stacks[card.si];
    if (!stack) return;
    stack.push({ pid: card.pid, role: card.role, line: card.line, target: card.target, poemIdx: card.poemIdx });
    b.undoUsed = true;
    b.combo = 0;
    const undo = $('btnBUndo');
    if (undo) {
      undo.disabled = true;
      undo.innerHTML = '🐟 鱼干已用 <span class="tip-tag">本关限 1 次</span>';
    }
    U.sfx.tap(); U.sfx.meow('ok');
    setCatB('happy', '鱼干奖励来啦！刚才那张已经放回去了，诗笈腾出一格喵～');
    U.toast('鱼干撤回成功 · 牌放回原来那一摞', 1200);
    renderB();
  }

  function stageBFail() {
    const b = play.b;
    if (!b) return;
    b.running = false; b.failed = true;
    setCatB('worried', '呜…诗笈放满了 ' + B_TRAY_MAX + ' 张，还没接上两句');
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('worried') + '</div>' +
      '<h2>诗笈放满啦喵</h2>' +
      '<div class="sub">' + B_TRAY_MAX + ' 格里还没有能接上的「上句 + 下句」。<br>先看清牌上的上/下小标记，再挑能凑成一对的牌。</div>' +
      '<div class="stats">' +
        '<div class="stat"><b>' + b.clearedTarget + ' / ' + play.b.targetPairs + '</b><span>已收本诗联数</span></div>' +
        '<div class="stat"><b>' + b.tray.length + ' / ' + B_TRAY_MAX + '</b><span>诗笈已占</span></div>' +
        '<div class="stat"><b>' + Math.floor(b.elapsedMs / 1000) + '</b><span>已用秒数</span></div>' +
      '</div>' +
      '<div class="acts">' +
        '<button class="btn primary block" id="ovBClear" type="button">📺 看视频：把诗笈里的牌放回牌堆，接着接</button>' +
        '<div class="row2">' +
          '<button class="btn ghost sm" id="ovBAgain" type="button">🔄 重新接诗</button>' +
          '<button class="btn ghost sm" id="ovHomeBF" type="button">回首页</button>' +
        '</div>' +
      '</div>'
    );
    $('ovBClear').onclick = function () {
      b.tray.slice().reverse().forEach(function (c) {
        const st = b.stacks[c.si];
        if (st) st.push({ pid: c.pid, role: c.role, line: c.line, target: c.target, poemIdx: c.poemIdx });
      });
      b.tray = [];
      b.lastTs = performance.now();
      b.running = true;
      closeOverlay();
      renderB();
      U.sfx.tap();
      setCatB('idle', '诗笈清空啦！牌放回牌堆顶了，重新挑喵～');
      U.toast('诗笈里的牌已放回牌堆顶，接着接喵～', 1400);
    };
    $('ovBAgain').onclick = function () { U.sfx.tap(); startStageB(); };
    $('ovHomeBF').onclick = function () { U.sfx.tap(); leavePlay(); };
  }

  /* ---------- 合并结算（诗签 + 墨点 + 小窝装饰） ---------- */
  function poemCardHtml(p) {
    const rows = plainRows(p);
    const fixAt = {};
    p.errors.forEach(function (e) { fixAt[e.r + '-' + e.c] = true; });
    const linesHtml = rows.map(function (row, r) {
      return '<span class="ln">' + row.map(function (ch, c) {
        return fixAt[r + '-' + c] ? '<span class="fix">' + ch + '</span>' : ch;
      }).join('') + '</span>';
    }).join('');
    const note = p.errors.map(function (e) { return '<b>' + e.right + '</b>' + U.esc(e.short); }).join('　');
    return '<div class="poem-card">' +
      '<div class="pc-head"><span>🐱 诗喵 · 诗笺卡</span><span>易错字 ' + p.errors.length + '</span></div>' +
      '<div class="pc-title">' + U.esc(p.title) + '<small>' + U.esc(p.author) + '</small></div>' +
      '<div class="pc-lines">' + linesHtml + '</div>' +
      '<div class="pc-note">' + note + '</div>' +
    '</div>';
  }

  function levelClear() {
    if (!play || play.stage !== 'B') return;
    const p = play.poem, a = play.a, b = play.b;
    const bTime = Math.max(1, Math.round(b.elapsedMs / 1000));
    let stars = 3;
    const aLoose = a.wrongTaps >= 2 || a.revived;
    const bLoose = b.hintUsed || b.undoUsed || b.failed;
    if (aLoose || bLoose) stars = 2;
    if (aLoose && bLoose) stars = 1;
    const inkGain = inkForRaw(a.score + b.score + 100);
    const firstClear = !isDone(play.idx);
    const prev = save.poems[p.id] || {};
    const beforeOutfits = unlockedOutfitIds();
    const beforePets = unlockedPetIds();
    save.ink += inkGain;
    save.poems[p.id] = {
      stars: Math.max(prev.stars || 0, stars),
      bestInk: Math.max(prev.bestInk || 0, inkGain),
      clears: (prev.clears || 0) + 1
    };
    if (play.idx + 1 < POEMS.length && save.cleared < play.idx + 2) save.cleared = play.idx + 2;

    // 奖励结算：新装扮自动穿上；新萌宠送见面礼墨点
    const newOutfits = unlockedOutfitIds().filter(function (id) { return beforeOutfits.indexOf(id) < 0; });
    const newPets = unlockedPetIds().filter(function (id) { return beforePets.indexOf(id) < 0; });
    if (newOutfits.length) save.showOutfit = newOutfits[newOutfits.length - 1];
    let petGift = 0;
    newPets.forEach(function (id) {
      petGift += PET_MEET_GIFT;
      if (!save.pets[id]) save.pets[id] = { hearts: 0, rewarded: false };
    });
    save.ink += petGift;
    const newMilestones = syncMilestones();
    const tutDoneNow = tutActive() && play.idx === 0;
    if (tutDoneNow) { save.tut.home = true; save.tut.a = true; save.tut.b = true; save.tut.done = true; }
    persist();

    let unlockHtml = '<div class="unlock-line">' + (firstClear
      ? '🏠 小窝解锁：<b>' + p.decor + ' ' + U.esc(p.decorName) + '</b> <span class="new-tag">NEW</span>'
      : '🏠 小窝装饰 <b>' + p.decor + ' ' + U.esc(p.decorName) + '</b> 已收集 · 再赚墨点 +' + inkGain) + '</div>';
    if (newMilestones.small.length) {
      unlockHtml += '<div class="unlock-line mile">🎖️ 里程碑奖励：<b>限定诗签相框贴纸 ×' + newMilestones.small.length + '</b>（' + newMilestones.small.map(function (n) { return '第 ' + n + ' 首'; }).join('、') + '）<span class="new-tag">去小屋看看</span></div>';
    }
    if (newMilestones.big.length) {
      unlockHtml += '<div class="unlock-line mile big">🏮 里程碑大摆件：' + newMilestones.big.map(function (at) {
        const m = MILESTONE_BIG_BY_AT[at];
        return '<b>' + U.esc(m ? m.name : ('第 ' + at + ' 首')) + '</b>';
      }).join('、') + ' <span class="new-tag">NEW</span></div>';
    }
    if (tutDoneNow) {
      unlockHtml += '<div class="unlock-line tut">🎓 新手引导完成：<b>点错字 → 接一联 → 领诗签</b>，后面的诗也这样玩喵！</div>';
    }
    if (newOutfits.length) {
      unlockHtml += '<div class="unlock-line dress">🎀 山海衣橱解锁新装扮：' + newOutfits.map(function (id) {
        const o = OUTFIT_BY_ID[id];
        return '<b>' + U.esc(o.name) + '</b>';
      }).join('、') + ' <span class="new-tag">去衣橱看看</span></div>';
    }
    if (newPets.length) {
      unlockHtml += '<div class="unlock-line pet">🐾 新伙伴：' + newPets.map(function (id) {
        const pt = PET_BY_ID[id];
        return '<b>' + (pt.emoji ? pt.emoji + ' ' : '') + U.esc(pt.name) + '</b>';
      }).join('、') + ' <span class="new-tag">见面礼 +' + petGift + ' 墨点</span></div>';
    }

    const nextIdx = play.idx + 1;
    const hasNext = nextIdx < POEMS.length;
    const starsHtml = [1, 2, 3].map(function (n) { return '<span' + (n <= stars ? '' : ' class="off"') + '>★</span>'; }).join('');
    const share = '喵～我在《喵星人背古诗》帮诗喵《' + p.title + '》抓出 ' + p.errors.length + ' 个错字、接齐 ' + play.b.targetPairs + ' 联，' + stars + ' 星通关！' +
      (firstClear ? '收下诗签、解锁「' + p.decorName + '」！' : '') + '你家小朋友也来试试？';

    U.sfx.chime();
    XJ.overlay.open('' +
      '<div class="sheet-cat">' + XJ.catPic('cheer') + '</div>' +
      '<div class="stars">' + starsHtml + '</div>' +
      '<h2>' + (firstClear ? '《' + U.esc(p.title) + '》收进诗册啦！' : '《' + U.esc(p.title) + '》又收了一次！') + '</h2>' +
      '<div class="sub">找错字 ' + a.timeUsed + ' 秒（点错 ' + a.wrongTaps + ' 次）· 接诗 ' + bTime + ' 秒（最高连击 ×' + Math.max(1, b.maxCombo) + '）· 本关墨点 +' + inkGain + (petGift ? ' + 见面礼 ' + petGift : '') + '</div>' +
      poemCardHtml(p) +
      unlockHtml +
      '<div class="acts">' +
        '<button class="btn primary block" id="ovShare" type="button">🎉 复制战绩 · 发给家长 / 同学</button>' +
        '<div class="row2">' +
          '<button class="btn ghost sm" id="ovAgain" type="button">再玩一次</button>' +
          (hasNext
            ? '<button class="btn ghost sm" id="ovNext" type="button">下一首：' + U.esc(POEMS[nextIdx].title) + ' ›</button>'
            : '<button class="btn ghost sm" id="ovHomeLast" type="button">回到首页</button>') +
        '</div>' +
        (hasNext ? '<button class="linkbtn" id="ovHomeDone" type="button">回到首页</button>' : '') +
      '</div>'
    );
    $('ovShare').onclick = function () {
      U.copy(share).then(function (ok) { U.toast(ok ? '战绩已复制，去粘贴给家长 / 同学' : '复制失败，请手动截图', 1600); });
    };
    $('ovAgain').onclick = function () { U.sfx.tap(); startLevel(play.idx); };
    if ($('ovNext')) $('ovNext').onclick = function () { U.sfx.tap(); startLevel(nextIdx); };
    if ($('ovHomeDone')) $('ovHomeDone').onclick = function () { U.sfx.tap(); leavePlay(); };
    if ($('ovHomeLast')) $('ovHomeLast').onclick = function () { U.sfx.tap(); leavePlay(); };
  }

  /* ---------- 计时（一个 interval：阶段 A 倒计时 / 阶段 B 正计时） ---------- */
  function ensureTick() {
    if (tickTimer) return;
    tickTimer = setInterval(function () {
      if (!play) return;
      const now = performance.now();
      if (play.stage === 'A' && play.a && play.a.running) {
        const dt = Math.min(250, now - play.a.lastTick) / 1000;
        play.a.lastTick = now;
        play.a.timeLeft -= dt;
        if (play.a.timeLeft <= 0) {
          play.a.timeLeft = 0;
          renderAHud();
          stageAFail('time');
        } else {
          renderAHud();
        }
      } else if (play.stage === 'B' && play.b) {
        const dt = Math.min(400, now - play.b.lastTs);
        play.b.lastTs = now;
        if (play.b.running) {
          play.b.elapsedMs += dt;
          const t = $('bTime');
          if (t) t.textContent = Math.floor(play.b.elapsedMs / 1000);
        }
      }
    }, 100);
  }

  /* ---------- 底部导航 ---------- */
  document.querySelectorAll('#tabbar .tabbtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (play) return;
      const t = btn.dataset.tab;
      if (t === tab) return;
      U.sfx.tap();
      roomPending = ''; roomSelected = '';
      tab = t;
      renderTab();
    });
  });

  /* ---------- 调试钩子（自测用） ---------- */
  XJ.ensureP3D = ensureP3D;
  XJ.appDebug = function () {
    return {
      screen: play ? 'play' : tab,
      tab: tab,
      ink: save.ink,
      cleared: save.cleared,
      poems: JSON.parse(JSON.stringify(save.poems)),
      showOutfit: save.showOutfit || '',
      showPet: save.showPet || '',
      currentPet: currentPetId(),
      petOutfits: JSON.parse(JSON.stringify(save.petOutfits || {})),
      wornOutfit: petOutfitId(currentPetId()),
      p3dOk: p3dOk(),
      p3dState: p3dLoadState,
      stage3d: stage3d ? stage3d.debug() : null,
      tut: JSON.parse(JSON.stringify(save.tut || defaultTut())),
      pets: JSON.parse(JSON.stringify(save.pets)),
      skins: JSON.parse(JSON.stringify(save.skins || defaultSkins())),
      milestones: JSON.parse(JSON.stringify(save.milestones || defaultMilestones())),
      furni: save.furni.slice(),
      roomCustom: !!(save.room && save.room.custom),
      roomLayout: JSON.parse(JSON.stringify((save.room && save.room.layout) || {})),
      roomPositions: roomPositions(),
      roomPending: roomPending,
      roomSelected: roomSelected,
      outfitsUnlocked: unlockedOutfitIds(),
      petsUnlocked: unlockedPetIds(),
      doneCount: doneCount(),
      totalStars: totalStars(),
      stage: play ? play.stage : null,
      playIdx: play ? play.idx : null,
      poem: play ? { title: play.poem.title, lines: play.poem.lines, errors: play.poem.errors.map(function (e) { return { r: e.r, c: e.c, wrong: e.wrong, right: e.right }; }) } : null,
      a: (play && play.stage === 'A') ? {
        hearts: play.a.hearts, timeLeft: play.a.timeLeft, timeMax: play.a.timeMax, found: JSON.parse(JSON.stringify(play.a.found)),
        foundCount: play.a.foundCount, wrongTaps: play.a.wrongTaps, hintUsed: play.a.hintUsed,
        revived: play.a.revived, running: play.a.running, score: play.a.score, scoreInk: inkForRaw(play.a.score), timeUsed: play.a.timeUsed
      } : null,
      b: (play && play.b) ? {
        stacks: play.b.stacks.map(function (s) { return s.map(function (c) { return { pid: c.pid, role: c.role, line: c.line, target: c.target, poemIdx: c.poemIdx }; }); }),
        pairs: play.b.pairs.map(function (pr) { return { pid: pr.pid, poemIdx: pr.poemIdx, target: pr.target }; }),
        tray: play.b.tray.map(function (c) { return { pid: c.pid, role: c.role, line: c.line, target: c.target, si: c.si }; }),
        targetPairs: play.b.targetPairs, clearedTarget: play.b.clearedTarget, clearedOther: play.b.clearedOther, cleared: play.b.cleared,
        score: play.b.score, scoreInk: inkForRaw(play.b.score), combo: play.b.combo, maxCombo: play.b.maxCombo, hintUsed: play.b.hintUsed,
        undoUsed: play.b.undoUsed, failed: play.b.failed, running: play.b.running, busy: play.b.busy,
        elapsedMs: play.b.elapsedMs, maxTray: play.b.maxTray
      } : null
    };
  };
  XJ.resetSave = resetSave;

  /* ---------- 启动 ---------- */
  tab = 'home';
  renderTab();
  // 首屏渲染完成约 3 秒后（仍停在首页、没在闯关时）空闲预热 3D 资源：
  // 首屏请求依旧不含 3D 文件；用户看完首页再点「萌宠 / 装扮」，3D 乐园基本已经就绪
  setTimeout(function () {
    if (p3dLoadState === 'idle' && !play && tab === 'home') ensureP3D();
  }, 3000);
})();
