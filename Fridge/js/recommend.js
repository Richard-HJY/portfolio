/* ======================================================================
   推荐 Tab
   ====================================================================== */
function matchRecipes(candidateNames){
  const set = new Set(candidateNames);
  return DB.recipes.map(r=>{
    const hits = r.main.filter(m=>set.has(m));
    const misses = r.main.filter(m=>!set.has(m));
    return {...r, hitCount:hits.length, missCount:misses.length, missNames:misses};
  });
}
function activeNamesForFridge(){
  return DB.inventory.filter(i=>i.fridgeId===DB.currentFridgeId && i.status==='active').map(i=>i.name);
}
function renderRecommendMain(){
  const view = S.recommendView;
  return `
    <div class="navbar" style="height:0;"></div>
    <div class="scroll">
      <div class="rec-tabs">
        <div class="rec-tab ${view==='default'?'active':''}" onclick="App.setRecView('default')">推荐</div>
        <div class="rec-tab ${view==='filter'?'active':''} ${!S.pendingFilterIds?'disabled':''}" onclick="App.setRecView('filter')">筛选</div>
        <div class="rec-tab ${view==='favorites'?'active':''}" onclick="App.setRecView('favorites')">收藏</div>
      </div>
      ${renderRecView(view)}
      <div style="height:14px;"></div>
    </div>
  `;
}
App.setRecView = (v)=>{
  if(v==='filter' && !S.pendingFilterIds) return;
  S.recommendView = v; render();
};
function renderRecView(view){
  if(view==='favorites'){
    const favs = DB.recipes.filter(r=>DB.favorites.includes(r.id));
    const matched = matchRecipes(activeNamesForFridge());
    if(favs.length===0) return `<div class="empty-state"><div class="glyph">🔖</div><div class="msg">收藏喜欢的菜谱，做菜时快速找到</div></div>`;
    return favs.map(f=>{
      const m = matched.find(x=>x.id===f.id);
      return renderRecipeCard(m, true);
    }).join('');
  }
  let candidates;
  let caption;
  if(view==='filter'){
    const ids = S.pendingFilterIds || [];
    const names = ids.map(id=>{ const it=DB.inventory.find(i=>i.id===id); return it?it.name:null; }).filter(Boolean);
    candidates = names;
    caption = `根据你勾选的 ${names.length} 样食材：${names.join('、')}`;
  } else {
    const advance = currentFridge().reminder.expiryAdvanceDays;
    const soon = DB.inventory.filter(i=>i.fridgeId===DB.currentFridgeId && i.status==='active' && daysLeft(i.expiryDate)<=advance);
    if(soon.length>0){
      candidates = soon.map(i=>i.name);
      caption = `临期优先：${candidates.join('、')} 快过期了，试试这些菜`;
    } else {
      candidates = activeNamesForFridge();
      caption = candidates.length ? '根据你的库存' : '';
    }
  }
  if(candidates.length===0){
    return `<div class="empty-state"><div class="glyph">🛒</div><div class="msg">冰箱还是空的，先去录入食材吧</div>
      <button class="btn btn-primary" style="margin-top:14px;" onclick="App.switchTab('home')">去录入</button></div>`;
  }
  let matched = matchRecipes(candidates).filter(r=>{
    if(DB.preferences.vegetarian && r.main.some(m=>(DB.ingredientLibrary[m]||{}).category==='meat')) return false;
    if(DB.preferences.allergies.some(a=>r.main.includes(a))) return false;
    if(r.missCount>3 && r.category!=='fitness') return false;
    return true;
  }).sort((a,b)=>{
    const negIds = new Set(DB.negativeFeedback.map(n=>n.recipeId));
    const spicyPref = DB.preferences.spicy;
    const score = (r)=>{
      const adjustedHit = negIds.has(r.id||r.recipeId) ? r.hitCount*0.5 : r.hitCount;
      const spicyBoost = spicyPref!=='不辣' && r.spicy===spicyPref ? 2 : 0;
      return adjustedHit*10 - r.missCount*5 + spicyBoost;
    };
    return score(b) - score(a);
  });

  // 卡片展示用全量库存匹配（和详情页一致），排序仍用候选集
  const fullMap = {};
  matchRecipes(activeNamesForFridge()).forEach(m => { fullMap[m.id] = m; });
  matched = matched.map(r => {
    const full = fullMap[r.id];
    return full ? { ...r, missNames: full.missNames, missCount: full.missCount, hitCount: full.hitCount } : r;
  });

  const fitnessOn = DB.preferences.fitness;
  const fitnessList = fitnessOn ? matched.filter(r=>r.category==='fitness') : [];
  const homeList = matched.filter(r=>r.category==='home');

  return `
    <div class="rec-caption">${caption}</div>
    ${fitnessOn && fitnessList.length>0 ? `<div class="fitness-banner">💪 健身推荐</div>${fitnessList.map(r=>renderRecipeCard(r)).join('')}` : ''}
    ${homeList.map(r=>renderRecipeCard(r)).join('')}
    ${matched.length===0?'<div class="empty-state"><div class="glyph">🍳</div><div class="msg">暂时没有匹配的菜谱</div></div>':''}
  `;
}
function renderRecipeCard(r, isFav){
  return `
    <div class="recipe-card" onclick="App.openRecipe('${r.id}')">
      <div class="thumb">${r.img}</div>
      <div class="info">
        <div class="name">${escapeHtml(r.name)}</div>
        <div class="tags">
          ${r.missCount>0
            ?`<span class="pill pill-amber">缺食材：${r.missNames.join('、')}</span>`
            :`<span class="pill pill-green">可做</span>`}
          ${DB.favorites.includes(r.id)?'<span class="pill pill-coral">♥ 已收藏</span>':''}
        </div>
      </div>
    </div>`;
}
App.openRecipe = (id)=>{ App.navigateTo({key:'recipe-detail', recipeId:id}); };

function renderRecipeDetail(id){
  const r = DB.recipes.find(x=>x.id===id);
  const names = activeNamesForFridge();
  const set = new Set(names);
  const isFav = DB.favorites.includes(id);
  const isNeg = DB.negativeFeedback.some(n=>n.recipeId===id);
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">菜谱详情</div>
      <div class="right-slot"><span style="font-size:15px;cursor:pointer;" onclick="showToast('已生成分享卡片（模拟）')">分享</span></div>
    </div>
    <div class="scroll">
      <div class="recipe-detail-hero">
        <div class="name">${r.img} ${escapeHtml(r.name)}</div>
        <div class="tags">
          <span class="pill pill-sage">${r.category==='fitness'?'💪 健身餐':'家常菜'}</span>
          <span class="pill pill-amber">${r.spicy}</span>
        </div>
      </div>
      <div class="section-title">主料</div>
      <div class="hpad" style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
        ${r.main.map(m=>`<span class="ing-chip ${!set.has(m)?'miss':''}">${m}${!set.has(m)?' · 缺':''}</span>`).join('')}
      </div>
      <div class="section-title">调味料</div>
      <div class="hpad" style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
        ${r.seasoning.map(m=>`<span class="ing-chip">${m}</span>`).join('')}
      </div>
      <div class="section-title">做法</div>
      ${r.steps.map((s,i)=>`<div class="step-item"><div class="num">${i+1}</div><div class="txt">${escapeHtml(s)}</div></div>`).join('')}
      <div class="hpad" style="padding-top:14px;">
        <span style="font-size:12px; color:var(--ink-faint); cursor:pointer;" onclick="App.toggleNegative('${id}')">${isNeg?'✕ 取消"不感兴趣"标记':'不感兴趣，减少此类推荐'}</span>
      </div>
      <div style="height:10px;"></div>
    </div>
    <div class="detail-actions">
      <button class="btn ${isFav?'btn-danger':'btn-primary'}" style="flex:1;" onclick="App.toggleFavorite('${id}')">${isFav?'✕ 取消收藏':'♥ 收藏菜谱'}</button>
    </div>
  `;
}
App.toggleFavorite = (id)=>{
  const idx = DB.favorites.indexOf(id);
  if(idx>=0){ DB.favorites.splice(idx,1); showToast('已取消收藏'); } else { DB.favorites.push(id); showToast('已收藏'); }
  render();
};
App.toggleNegative = (id)=>{
  const r = DB.recipes.find(x=>x.id===id);
  const idx = DB.negativeFeedback.findIndex(n=>n.recipeId===id);
  if(idx>=0){ DB.negativeFeedback.splice(idx,1); showToast('已取消"不感兴趣"标记'); } else { DB.negativeFeedback.push({recipeId:id, name:r.name}); showToast('已标记为不感兴趣，后续减少此类推荐'); }
  render();
};

