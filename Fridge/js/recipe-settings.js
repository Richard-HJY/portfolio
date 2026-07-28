/* ---- 食谱设置 ---- */
const ALLERGY_OPTS = ['海鲜','牛肉','羊肉','猪肉','鸡肉','鸡蛋','牛奶','花生','大豆','小麦','香菜','芹菜','菌菇','辣椒'];
const SPICY_OPTS = ['不辣','微辣','中辣','特辣'];
function renderRecipeSettings(){
  const p = DB.preferences;
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">食谱设置</div></div>
    <div class="scroll">
      <div class="mine-list" style="margin:12px 16px;"><div class="mine-row" onclick="App.navigateTo({key:'all-recipes'})"><div class="ic">📖</div><div class="lb">查看所有菜谱</div><div class="rt"></div><div class="arrow">›</div></div></div>

      <div class="pref-block">
        <div class="h">忌口食材</div>
        <div class="tag-grid">${ALLERGY_OPTS.map(a=>`<span class="tag-opt ${p.allergies.includes(a)?'on':''}" onclick="App.toggleAllergy('${a}')">${a}</span>`).join('')}</div>
      </div>
      <div class="pref-block">
        <div class="h">辣度偏好</div>
        <div class="tag-grid">${SPICY_OPTS.map(s=>`<span class="tag-opt ${p.spicy===s?'on':''}" onclick="App.setSpicy('${s}')">${s}</span>`).join('')}</div>
      </div>
      <div class="mine-list" style="margin:0 16px 16px;">
        <div class="setting-row"><div class="lb"><div class="t">素食模式</div><div class="d">开启后过滤含肉类主料的菜谱</div></div>
          <div class="switch ${p.vegetarian?'on':''}" onclick="App.toggleVeg()"><div class="dot"></div></div></div>
        <div class="setting-row"><div class="lb"><div class="t">健身模式</div><div class="d">插入独立健身餐推荐分组</div></div>
          <div class="switch ${p.fitness?'on':''}" onclick="App.toggleFitness()"><div class="dot"></div></div></div>
      </div>

      <div class="section-title">不感兴趣的菜谱</div>
      <div class="mine-list">
        ${DB.negativeFeedback.length===0?`<div style="text-align:center; color:var(--ink-faint); font-size:12.5px; padding:20px 0;">还没有标记过不感兴趣的菜谱</div>`:
          DB.negativeFeedback.map(n=>`<div class="mine-row" style="cursor:default;"><div class="ic">🚫</div><div class="lb">${escapeHtml(n.name)}</div><span style="font-size:12px; color:var(--sage-deep); font-weight:700; cursor:pointer;" onclick="App.toggleNegative('${n.recipeId}')">取消标记</span></div>`).join('')
        }
      </div>
      <div style="height:20px;"></div>
    </div>
  `;
}
App.toggleAllergy = (a)=>{ const p=DB.preferences; const i=p.allergies.indexOf(a); i>=0?p.allergies.splice(i,1):p.allergies.push(a); render(); };
App.setSpicy = (s)=>{ DB.preferences.spicy=s; render(); };
App.toggleVeg = ()=>{ DB.preferences.vegetarian=!DB.preferences.vegetarian; render(); };
App.toggleFitness = ()=>{ DB.preferences.fitness=!DB.preferences.fitness; render(); };

function renderAllRecipes(){
  const kw = (S.searchKw||'').trim();
  const matched = matchRecipes(activeNamesForFridge());
  const list = matched.filter(r=>!kw || r.name.includes(kw));
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">所有菜谱</div></div>
    <div class="search-box"><span>🔍</span><input type="text" placeholder="搜索菜谱名称" value="${escapeHtml(kw)}" oninput="App.setSearch(this.value)"></div>
    <div class="scroll">
      ${list.map(r=>renderRecipeCard(r)).join('')}
      ${list.length===0?'<div class="empty-state"><div class="glyph">🔍</div><div class="msg">没有找到相关菜谱</div></div>':''}
      <div style="height:20px;"></div>
    </div>
  `;
}
App.setSearch = (v)=>{ S.searchKw=v; render(); setTimeout(()=>{ const el=document.querySelector('.search-box input'); if(el){el.focus(); el.selectionStart=el.selectionEnd=el.value.length;} },0); };

