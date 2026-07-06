
function renderLogin() {
  return `
    <div class="page active" id="login-page">
      <div class="login-card">
        <h1 class="login-title">生丝纤度快速检测系统</h1>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">角色</label>
            <select id="login-role" class="form-select">
              <option value="admin">管理员</option>
              <option value="inspector">检验员</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">用户名</label>
            <input type="text" id="login-username" class="form-input" placeholder="请输入用户名">
          </div>
          <div class="form-group">
            <label class="form-label">密码</label>
            <input type="password" id="login-password" class="form-input" placeholder="请输入密码">
          </div>
          <div id="login-error" style="color:var(--c-danger);font-size:13px;margin-bottom:16px;display:none;"></div>
          <button type="submit" id="login-submit" class="btn btn-primary" style="width:100%;padding:10px;" disabled>登录</button>
        </form>
        <div class="demo-list">
          <div class="demo-title">演示账号</div>
          <div class="demo-item" onclick="fillLogin('admin','admin','123456')">
            <div class="demo-item-left"><span>👤</span><span class="demo-item-role">管理员</span></div>
            <span class="demo-item-info">admin / 123456</span>
          </div>
          <div class="demo-item" onclick="fillLogin('inspector','inspector','123456')">
            <div class="demo-item-left"><span>👤</span><span class="demo-item-role">检验员</span></div>
            <span class="demo-item-info">inspector / 123456</span>
          </div>
        </div>
      </div>
    </div>`;
}

renderLogin.afterRender = function () {
  const form = document.getElementById('login-form');
  form.addEventListener('submit', handleLogin);
  const syncSubmitState = () => {
    const user = document.getElementById('login-username').value.trim();
    const pwd = document.getElementById('login-password').value.trim();
    document.getElementById('login-submit').disabled = !(user && pwd);
  };
  document.querySelectorAll('#login-form input, #login-form select').forEach(el => {
    el.addEventListener('input', () => {
      document.getElementById('login-error').style.display = 'none';
      syncSubmitState();
    });
  });
  syncSubmitState();
};

// ★ 登录失败次数与锁定状态（用户名 -> { count, lockUntil }），仅存于内存，模拟服务端节流
const loginAttempts = {};
const LOCK_DURATION_MS = 10 * 60 * 1000; // 10 分钟
const MAX_FAIL_COUNT = 3;

function fillLogin(role, user, pwd) {
  document.getElementById('login-role').value = role;
  document.getElementById('login-username').value = user;
  document.getElementById('login-password').value = pwd;
  document.getElementById('login-error').style.display = 'none';
  const submitBtn = document.getElementById('login-submit');
  if (submitBtn) submitBtn.disabled = !(user && pwd);
}

function handleLogin(e) {
  e.preventDefault();
  const role = document.getElementById('login-role').value;
  const user = document.getElementById('login-username').value;
  const pwd = document.getElementById('login-password').value;
  const err = document.getElementById('login-error');

  const showErr = (msg) => { err.textContent = msg; err.style.display = 'block'; };

  if (!user || !pwd) return showErr('请输入用户名和密码');

  // ★ 账号锁定校验（连续 3 次密码错误锁定 10 分钟）
  const attempt = loginAttempts[user];
  if (attempt && attempt.lockUntil && Date.now() < attempt.lockUntil) {
    const remainMin = Math.ceil((attempt.lockUntil - Date.now()) / 60000);
    return showErr(`账号已被锁定，请 ${remainMin} 分钟后重试`);
  }

  const u = AppState.users.find(x => x.username === user);

  if (!u || pwd !== u.password) {
    // ★ 记录失败次数，达到阈值则锁定
    const rec = loginAttempts[user] || { count: 0, lockUntil: 0 };
    rec.count += 1;
    if (rec.count >= MAX_FAIL_COUNT) {
      rec.lockUntil = Date.now() + LOCK_DURATION_MS;
      rec.count = 0;
      loginAttempts[user] = rec;
      return showErr('连续输入错误已达上限，账号锁定10分钟');
    }
    loginAttempts[user] = rec;
    return showErr('用户名或密码错误');
  }

  // ★ 停用账号禁止登录（PRD 6.1 AC4）
  if (u.status !== '启用') return showErr('账号已被停用，请联系管理员');

  if (u.role !== role) return showErr('角色不匹配');

  // 登录成功，清空该账号的失败计数
  delete loginAttempts[user];

  AppState.currentUser = { username: u.username, role: u.role, realName: u.realName };
  Router.navigate(role === 'admin' ? 'admin_dashboard' : 'inspector_dashboard');
}

window.fillLogin = fillLogin;
