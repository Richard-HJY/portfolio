// 顶部提示条
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast toast-${type} show`;
  setTimeout(() => toast.classList.remove('show'), 2000);
}

function fmtTime() {
  return new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
}

// 实时时钟：驱动侧边栏时间、导航栏时间与欢迎页日期（只启动一次）
let _clockStarted = false;
function startClock() {
  if (_clockStarted) {
    // 页面切换后立即刷新一次时间
    const timeStr = fmtTime();
    document.querySelectorAll('.sidebar-time, .navbar-time').forEach(el => el.textContent = timeStr);
    const dateEl = document.getElementById('welcome-date');
    if (dateEl) {
      const now = new Date();
      dateEl.textContent = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日`;
    }
    return;
  }
  _clockStarted = true;
  const update = () => {
    const timeStr = fmtTime();
    document.querySelectorAll('.sidebar-time, .navbar-time').forEach(el => el.textContent = timeStr);
    const dateEl = document.getElementById('welcome-date');
    if (dateEl) {
      const now = new Date();
      dateEl.textContent = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日`;
    }
  };
  update();
  setInterval(update, 1000);
}
