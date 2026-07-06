
// 当前用户头像字符（取真实姓名最后一字）
function userInitial() {
  const name = AppState.currentUser?.realName || '用户';
  return name.charAt(name.length - 1);
}

// 顶部导航栏 HTML，backPage 传入时显示"返回"而非 Logo
function navbarHTML(title, backPage) {
  const u = AppState.currentUser;
  const left = backPage
    ? `<a class="back-btn" onclick="Router.navigate('${backPage}')">← 返回</a><span class="navbar-title">${title}</span>`
    : `<span class="navbar-logo">🧵</span><span class="navbar-title">${title}</span>`;
  return `
    <nav class="navbar">
      <div class="navbar-left">${left}</div>
      <div class="navbar-right">
        <span class="navbar-time"></span>
        <div class="navbar-user">
          <span class="avatar">${userInitial()}</span>
          <span class="username">${u?.realName || ''}</span>
        </div>
        <button class="logout-btn" onclick="handleLogout()">退出</button>
      </div>
    </nav>`;
}

function handleLogout() {
  AppState.currentUser = null;
  // ★ 清空检验运行的全局内存状态（TR），避免下一个登录账号在同一浏览器里
  //   看到上一个检验员遗留的实时检验数据
  if (typeof TR !== 'undefined') {
    if (typeof trClearTimers === 'function') trClearTimers();
    TR.task = null;
    TR.data = null;
    TR.running = false;
    TR.makeupBusy = false;
  }
  // 清空 main-content，避免闪屏
  const mc = document.getElementById('main-content');
  if (mc) mc.innerHTML = '';
  window.Router.navigate('login');
}

window.handleLogout = handleLogout;
