
// ── 侧边栏菜单定义 ──
const ADMIN_MENU = [
  { icon: '📊', label: '工作台',     page: 'admin_dashboard' },
  { icon: '📋', label: '检验管理',   page: 'inspect_manage' },
  { icon: '📈', label: '数据查询',   page: 'data_query' },
  { icon: '📑', label: '报表管理',   page: 'report_manage' },
  { icon: '✅', label: '检验审核',   page: 'inspect_review' },
  { icon: '👥', label: '用户管理',   page: 'user_manage' },
  { icon: '⚙️', label: '系统设置',   page: 'system_manage' }
];

const INSPECTOR_MENU = [
  { icon: '📊', label: '工作台',     page: 'inspector_dashboard' },
  { icon: '📋', label: '检验运行',   handler: 'goToTestEntry' },
  { icon: '📈', label: '数据查询',   page: 'data_query' },
  { icon: '📑', label: '报表管理',   page: 'report_manage' }
];

function getMenuForRole(role) {
  return role === 'admin' ? ADMIN_MENU : INSPECTOR_MENU;
}

function getDashboardForRole(role) {
  return role === 'admin' ? 'admin_dashboard' : 'inspector_dashboard';
}

// ── 页面级角色权限表 ──────────────────────────────────────
// 未列出的页面（如 data_query / report_manage）视为"双角色均可访问"，
// 但页面内部仍需按角色再做数据过滤（见 dataQuery.js / reportManage.js）。
const ADMIN_ONLY_PAGES = ['inspect_manage', 'inspect_review', 'user_manage', 'system_manage', 'admin_dashboard'];
const INSPECTOR_ONLY_PAGES = ['inspector_dashboard', 'my_tasks', 'task_params', 'test_running', 'test_entry'];

function isPageAllowedForRole(page, role) {
  if (ADMIN_ONLY_PAGES.includes(page)) return role === 'admin';
  if (INSPECTOR_ONLY_PAGES.includes(page)) return role === 'inspector';
  return true; // 双角色共用页面
}

// ── 渲染左侧导航栏 ──
function renderSidebar() {
  const u = AppState.currentUser;
  if (!u) return;
  const menu = getMenuForRole(u.role);
  const dashboardPage = getDashboardForRole(u.role);
  const currentPage = AppState.currentPage;

  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  sidebar.innerHTML = `
    <div class="sidebar-logo" onclick="Router.navigate('${dashboardPage}')">
      <span class="sidebar-logo-icon">🧵</span>
      <span class="sidebar-logo-text">生丝纤度<br>快速检测系统</span>
    </div>
    <div class="sidebar-divider"></div>
    <nav class="sidebar-nav">
      ${menu.map(m => {
        const onclick = m.handler ? `onclick="${m.handler}()"` : `onclick="Router.navigate('${m.page}')"`;
        const isActive = m.handler
          ? (currentPage === 'test_running' || currentPage === 'test_entry')
          : currentPage === m.page;
        return `
        <a class="sidebar-item${isActive ? ' active' : ''}" ${onclick}>
          <span class="sidebar-item-icon">${m.icon}</span>
          <span>${m.label}</span>
        </a>`;
      }).join('')}
    </nav>
    <div class="sidebar-divider"></div>
    <div class="sidebar-footer">
      <div class="sidebar-time"></div>
      <div class="sidebar-user">
        <span class="sidebar-avatar">${userInitial()}</span>
        <span class="sidebar-username">${u.realName || ''}</span>
      </div>
      <button class="sidebar-logout" onclick="handleLogout()">退出登录</button>
    </div>
  `;
}

// ── 检验运行智能跳转 ──
function goToTestEntry() {
  const me = AppState.currentUser?.realName;
  if (!me) return;
  const running = AppState.tasks.find(t => t.inspector === me && t.status === '检验中');
  if (running) {
    Router.navigate('test_running', { task: running.taskNo });
  } else {
    Router.navigate('test_entry');
  }
}

// ── 路由表 ──
const renderers = {
  login: renderLogin,
  admin_dashboard: renderAdminDashboard,
  inspector_dashboard: renderInspectorDashboard,
  inspect_manage: renderInspectManage,
  data_query: renderDataQuery,
  report_manage: renderReportManage,
  inspect_review: renderInspectReview,
  user_manage: renderUserManage,
  system_manage: renderSystemManage,
  my_tasks: renderMyTasks,
  task_params: renderTaskParams,
  test_running: renderTestRunning,
  test_entry: renderTestEntry
};

function renderPage(page, params = {}) {
  const app = document.getElementById('app');

  // 登录校验
  if (page !== 'login' && !AppState.currentUser) {
    page = 'login';
  }

  // ★ 角色权限校验：越权访问的页面一律拦截，重定向回本角色工作台
  if (page !== 'login' && AppState.currentUser && !isPageAllowedForRole(page, AppState.currentUser.role)) {
    const fallback = getDashboardForRole(AppState.currentUser.role);
    showToast && showToast('无权访问该页面', 'error');
    page = fallback;
    window.location.hash = fallback;
  }

  // ── 登录页：全屏渲染，清除 sidebar 框架 ──
  if (page === 'login') {
    app.innerHTML = renderLogin(params);
    app.className = 'login-mode';
    AppState.currentPage = page;
    if (typeof renderLogin.afterRender === 'function') {
      renderLogin.afterRender(params);
    }
    return;
  }

  // ── 非登录页：确保 sidebar 框架存在 ──
  app.className = '';
  if (!document.getElementById('sidebar')) {
    app.innerHTML = `
      <div id="sidebar"></div>
      <div id="main-content"></div>
    `;
  }

  // 渲染/刷新侧边栏（切换页面时更新 active 状态）
  renderSidebar();

  // 只刷新右侧内容区
  const mainContent = document.getElementById('main-content');
  const renderer = renderers[page] || renderLogin;
  mainContent.innerHTML = renderer(params);
  AppState.currentPage = page;
  startClock();

  if (typeof renderer.afterRender === 'function') {
    renderer.afterRender(params);
  }
}

const Router = {
  navigate(page, params = {}) {
    // ★ 越权页面提前拦截，避免 hash 先被写成非法页面
    if (page !== 'login' && AppState.currentUser && !isPageAllowedForRole(page, AppState.currentUser.role)) {
      page = getDashboardForRole(AppState.currentUser.role);
    }
    AppState.currentPage = page;
    window.location.hash = page;
    renderPage(page, params);
  },

  init() {
    window.addEventListener('hashchange', () => {
      const page = window.location.hash.slice(1) || 'login';
      if (page !== AppState.currentPage) {
        this.navigate(page);
      }
    });
  }
};

// 模板字符串里大量使用 onclick="Router.navigate(...)"，需挂到全局
window.Router = Router;
window.renderPage = renderPage;
window.goToTestEntry = goToTestEntry;
