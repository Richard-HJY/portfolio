// ============================================================
// 登录页
// ============================================================
/* ============================================================
   RENDER
   ============================================================ */
function render(){
  if(state.currentUser&&state.currentPage!=='login'&&state.currentPage!=='exam-taking'&&state.currentPage!=='practice-taking'){
    switch(state.currentPage){
      case 'dashboard':renderDashboard();break;
      case 'sample-grid':renderSampleGrid();break;
      case 'sample-detail':renderSampleDetail();break;
      case 'sample-manage':renderSampleManage();break;
      case 'exam-list':renderExamList();break;
      case 'exam-result':renderExamResult();break;
      case 'practice-list':renderPracticeList();break;
      case 'practice-result':renderPracticeResult();break;
      case 'user-manage':renderUserManage();break;
      case 'inst-manage':renderInstManage();break;
      default:renderDashboard();
    }
  }else if(state.currentPage==='exam-taking'){renderExamTaking()}
  else if(state.currentPage==='practice-taking'){renderPracticeTaking()}
  else{renderLogin()}
}

/* ---------- LOGIN ---------- */
function renderLogin(){
  app.innerHTML=`<div class="login-page">
    <div class="login-card">
      <div class="login-header">
        <div class="logo-icon">茧</div>
        <h1>蚕茧电子样照系统</h1>
        <p class="subtitle">虚拟实训平台 · 欢迎登录</p>
      </div>
      <div class="login-body">
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">账号</label>
            <input class="form-input" id="login-user" placeholder="请输入账号" autocomplete="off">
            <div class="error-text hidden" id="login-user-err">请输入账号</div>
          </div>
          <div class="form-group">
            <label class="form-label">密码</label>
            <input class="form-input" id="login-pass" type="password" placeholder="请输入密码">
            <div class="error-text hidden" id="login-pass-err">请输入密码</div>
          </div>
          <button type="submit" class="btn btn-primary">登 录</button>
        </form>
        <details class="login-accounts" open>
          <summary>🎯 点击快速登录</summary>
          <div class="account-grid">
            <div class="account-item quick-login" data-user="admin" data-pass="123456"><span class="role">系统管理员</span><code>admin</code></div>
            <div class="account-item quick-login" data-user="zj_admin" data-pass="123456"><span class="role">机构管理员(浙江)</span><code>zj_admin</code></div>
            <div class="account-item quick-login" data-user="js_admin" data-pass="123456"><span class="role">机构管理员(江苏)</span><code>js_admin</code></div>
            <div class="account-item quick-login" data-user="zj_admin2" data-pass="123456"><span class="role">机构管理员(浙江·陈刚)</span><code>zj_admin2</code></div>
            <div class="account-item quick-login" data-user="zj_insp01" data-pass="123456"><span class="role">检验员(浙江)</span><code>zj_insp01</code></div>
          </div>
        </details>
      </div>
    </div>
  </div>`;
  document.getElementById('login-form').addEventListener('submit',handleLogin);

  // 快速登录
  document.querySelectorAll('.quick-login').forEach(el=>{
    el.addEventListener('click',()=>{
      const username=el.dataset.user;
      const password=el.dataset.pass;
      const user=USERS.find(u=>u.username===username&&u.password===password);
      if(user){
        state.currentUser=user;
        showToast('登录成功，'+user.realName,'success');
        navigate('dashboard');
      }
    });
  });
}
function handleLogin(e){
  e.preventDefault();
  const username=document.getElementById('login-user').value.trim(),password=document.getElementById('login-pass').value;
  let valid=true;
  if(!username){document.getElementById('login-user-err').classList.remove('hidden');valid=false}else document.getElementById('login-user-err').classList.add('hidden');
  if(!password){document.getElementById('login-pass-err').classList.remove('hidden');valid=false}else document.getElementById('login-pass-err').classList.add('hidden');
  if(!valid)return;
  const user=USERS.find(u=>u.username===username&&u.password===password);
  if(!user){showToast('账号或密码错误','error');return}
  if(user.status!=='active'){showToast('账号已被停用，请联系管理员','error');return}
  state.currentUser=user;showToast('登录成功，'+user.realName,'success');navigate('dashboard');
}

/* ---------- DASHBOARD ---------- */
