// ============================================================
// 页面布局包装
// ============================================================
/* ============================================================
   LAYOUT WRAPPER
   ============================================================ */
const MENU_ITEMS=[
  {key:'dashboard',icon:'bar-chart-3',label:'统计看板',roles:['all']},
  {key:'sample-grid',icon:'search',label:'样照总览',roles:['all']},
  {key:'sample-manage',icon:'file-text',label:'样照管理',roles:['sysadmin','admin']},
  {key:'exam-list',icon:'edit-3',label:'考核管理',roles:['all']},
  {key:'practice-list',icon:'dumbbell',label:'模拟练习',roles:['inspector']},
  {key:'user-manage',icon:'users',label:'用户管理',roles:['sysadmin','admin']},
  {key:'inst-manage',icon:'building-2',label:'机构管理',roles:['sysadmin']}
];

const PAGE_BACK={dashboard:null,'sample-grid':'dashboard','sample-manage':'dashboard','exam-list':'dashboard','practice-list':'dashboard','user-manage':'dashboard','inst-manage':'dashboard','sample-detail':'sample-grid','exam-taking':'exam-list','exam-result':'exam-list','practice-taking':'practice-list','practice-result':'practice-list'};

function wrapLayout(title,breadcrumb,content){
  const user=getUser();
  const visible=MENU_ITEMS.filter(m=>m.roles.includes('all')||m.roles.includes(user.role));
  const backTarget=PAGE_BACK[state.currentPage];
  const backBtn=backTarget?`<button class="btn btn-ghost btn-sm" id="page-back-btn" style="margin-left:1rem;"><i data-lucide="chevron-left" style="width:16px;height:16px;"></i>返回</button>`:'<div style="width:80px;margin-left:1rem;flex-shrink:0;"></div>';

  app.innerHTML=`
  <div class="navbar">
    <div class="logo-area">
      <div class="logo-icon">茧</div>
      <span class="logo-text">蚕茧样照系统</span>
      ${backBtn}
    </div>
    <div class="nav-links">
      ${visible.map(m=>`<a class="${state.currentPage===m.key?'active':''}" data-page="${m.key}"><i data-lucide="${m.icon}" style="width:16px;height:16px;"></i>${m.label}</a>`).join('')}
    </div>
    <div class="user-area">
      <span class="badge badge-published">${ROLE_NAMES[user.role]}</span>
      <span style="font-size:.875rem;color:var(--gray-700)">${user.realName}</span>
      <button class="icon-btn" id="logout-btn" title="退出登录"><i data-lucide="log-out" style="width:18px;height:18px;"></i></button>
    </div>
  </div>
  <div class="page active">
    <div class="main-content">
      <div id="page-body">${content}</div>
    </div>
  </div>`;

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  document.querySelectorAll('.nav-links a').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)));
  document.getElementById('logout-btn').addEventListener('click',()=>{if(state.examTimer)clearInterval(state.examTimer);if(state.practiceTimer)clearInterval(state.practiceTimer);state.currentUser=null;navigate('login')});
  const backEl=document.getElementById('page-back-btn');if(backEl)backEl.addEventListener('click',()=>navigate(backTarget));
}

function wrapLayoutRaw(html){
  const user=getUser();
  const visible=MENU_ITEMS.filter(m=>m.roles.includes('all')||m.roles.includes(user.role));

  app.innerHTML=`
  <div class="navbar">
    <div class="logo-area">
      <div class="logo-icon">茧</div>
      <span class="logo-text">蚕茧样照系统</span>
    </div>
    <div class="nav-links">
      ${visible.map(m=>`<a class="${state.currentPage===m.key?'active':''}" data-page="${m.key}"><i data-lucide="${m.icon}" style="width:16px;height:16px;"></i>${m.label}</a>`).join('')}
    </div>
    <div class="user-area">
      <span class="badge badge-published">${ROLE_NAMES[user.role]}</span>
      <span style="font-size:.875rem;color:var(--gray-700)">${user.realName}</span>
      <button class="icon-btn" id="logout-btn" title="退出登录"><i data-lucide="log-out" style="width:18px;height:18px;"></i></button>
    </div>
  </div>
  <div class="page active">
    <div class="main-content" id="main-content-area"></div>
  </div>`;

  // 初始化图标
  if(typeof lucide!=='undefined') lucide.createIcons();

  document.querySelectorAll('.nav-links a').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page)));
  document.getElementById('logout-btn').addEventListener('click',()=>{if(state.examTimer)clearInterval(state.examTimer);state.currentUser=null;navigate('login')});
  document.getElementById('main-content-area').innerHTML=html;
}

