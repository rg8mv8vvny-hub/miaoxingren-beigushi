/* 弹层 + 音效按钮（对比原型共用） */
(function () {
  const U = XJ.U;
  XJ.overlay = {
    open(html) {
      const o = document.getElementById('overlay');
      o.innerHTML = '<div class="sheet">' + html + '</div>';
      o.classList.remove('hidden');
    },
    close() {
      const o = document.getElementById('overlay');
      o.classList.add('hidden');
      o.innerHTML = '';
    }
  };
  XJ.soundBtn = function (el) {
    if (!el) return;
    el.textContent = U.soundOn() ? '♪' : '✕';
    el.addEventListener('click', function () {
      U.setSound(!U.soundOn());
      el.textContent = U.soundOn() ? '♪' : '✕';
      U.toast(U.soundOn() ? '音效已开' : '音效已关', 1000);
    });
  };
})();
