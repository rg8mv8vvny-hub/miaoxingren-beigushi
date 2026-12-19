/* 喵星人主角「诗喵」图片素材（豆包 Seedream 5.5 生成，已裁水印）
   idle 日常 / happy 开心·欢呼 / sad 委屈·担心 */
window.XJ = window.XJ || {};
XJ.catFaceSrc = function (mood) {
  if (mood === 'happy' || mood === 'cheer') return 'assets/cat_happy_face.png';
  if (mood === 'worried' || mood === 'surprised' || mood === 'sad') return 'assets/cat_sad_face.png';
  return 'assets/cat_idle_face.png';
};
XJ.catPicSrc = function (mood) {
  if (mood === 'happy' || mood === 'cheer') return 'assets/cat_happy.png';
  if (mood === 'worried' || mood === 'surprised' || mood === 'sad') return 'assets/cat_sad.png';
  return 'assets/cat_idle.png';
};
/* 圆形头像（气泡对话用） */
XJ.catFace = function (mood) {
  return '<img class="cat-img" src="' + XJ.catFaceSrc(mood) + '" alt="诗喵">';
};
/* 方形贴纸图（结算弹层 / 首页大图） */
XJ.catPic = function (mood) {
  return '<img class="cat-pic" src="' + XJ.catPicSrc(mood) + '" alt="诗喵">';
};
