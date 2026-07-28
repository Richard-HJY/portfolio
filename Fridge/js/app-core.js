const App = {};
window.App = App;

/* ======================================================================
   导航：每个 Tab 独立页面栈，navigateTo 压栈，switchTab 只切前台 Tab
   ====================================================================== */
App.switchTab = function(tab){
  S.activeTab = tab;
  S.fridgeDropdownOpen = false;
  if(tab === 'home'){
    S.pendingFilterIds = null;
    if(S.recommendView === 'filter') S.recommendView = 'default';
  }
  S.stacks[tab] = [{key:'main-'+tab}];
  render();
};
App.navigateTo = function(pageObj){
  S.stacks[S.activeTab].push(pageObj);
  render();
};
App.navigateBack = function(){
  const st = S.stacks[S.activeTab];
  if(st.length>1) st.pop();
  render();
};
App.resetStackTo = function(tab, pageObj){
  S.stacks[tab] = [pageObj];
  S.activeTab = tab;
  render();
};

/* ======================================================================
   渲染主控
   ====================================================================== */
function render(){
  document.querySelectorAll('.tab-item').forEach(t=>{
    t.classList.toggle('active', t.dataset.tab===S.activeTab && !S.onboarding);
  });
  document.getElementById('tabbar').style.display = S.onboarding ? 'none' : 'flex';

  const root = document.getElementById('page-stack');

  if(S.onboarding){
    root.innerHTML = renderOnboarding();
    return;
  }

  if(!S.stacks[S.activeTab].length) S.stacks[S.activeTab]=[{key:'main-'+S.activeTab}];
  let html = '';
  S.stacks[S.activeTab].forEach((pg, idx)=>{
    const isTop = idx === S.stacks[S.activeTab].length-1;
    html += `<div class="page" style="z-index:${idx};">${renderPage(pg)}</div>`;
  });
  root.innerHTML = html;
  // overlays (fridge dropdown/confirm drawer/toast/multibar/delete confirm) live inside the top page container appended globally
  attachGlobalOverlays();
  wireScrollables();
}

function renderPage(pg){
  if(pg.key === 'main-home') return renderHome();
  if(pg.key === 'main-recommend') return renderRecommendMain();
  if(pg.key === 'main-mine') return renderMineMain();
  if(pg.key === 'recipe-detail') return renderRecipeDetail(pg.recipeId, pg.from);
  if(pg.key === 'fridge-manage') return renderFridgeManage();
  if(pg.key === 'reminder-settings') return renderReminderSettings();
  if(pg.key === 'monthly-report') return renderMonthlyReport();
  if(pg.key === 'ingredient-library') return renderIngredientLibrary();
  if(pg.key === 'ingredient-detail') return renderIngredientDetail(pg.name);
  if(pg.key === 'recipe-settings') return renderRecipeSettings();
  if(pg.key === 'all-recipes') return renderAllRecipes();
  return '<div class="empty-state">页面未找到</div>';
}

function attachGlobalOverlays(){
  const top = document.querySelector('.page-stack .page:last-child');
  if(!top) return;
  top.insertAdjacentHTML('beforeend', `
    <div class="dropdown ${S.fridgeDropdownOpen?'show':''}" id="fridge-dropdown">${renderFridgeDropdownInner()}</div>
    <div class="overlay-mask ${S.fridgeDropdownOpen?'show':''}" id="fridge-mask" onclick="App.closeFridgeDropdown()"></div>
    <div class="toast" id="toast"></div>
    <div class="multi-bar ${S.multiSelect?'show':''}" id="multi-bar">
      <span class="cnt">已选 ${S.selected.size} 项</span>
      <button ${S.selected.size===0?'disabled':''} onclick="App.goRecommendFromSelection()">看看能做什么</button>
    </div>
    <div class="confirm-modal-wrap" id="confirm-modal-wrap">
      <div class="mask" onclick="closeConfirm(false)"></div>
      <div class="confirm-modal">
        <div class="t"></div>
        <div class="d"></div>
        <div class="btns">
          <button class="cancel" onclick="closeConfirm(false)">取消</button>
          <button class="ok" onclick="closeConfirm(true)">确定</button>
        </div>
      </div>
    </div>
    <div class="overlay-mask" id="sheet-mask" onclick="App.closeConfirmDrawer()"></div>
    <div class="sheet" id="confirm-drawer">${renderConfirmDrawerInner()}</div>
  `);
  if(S.parsedDraft){
    document.getElementById('sheet-mask').classList.add('show');
    document.getElementById('confirm-drawer').classList.add('show');
  }
}
function wireScrollables(){}
