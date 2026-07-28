/* ---- 食材属性库设置 ---- */
function renderIngredientLibrary(){
  const names = Object.keys(DB.ingredientLibrary).sort();
  const fid = DB.currentFridgeId;
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">食材属性库设置</div></div>
    <div class="scroll">
      ${names.map(nm=>{
        const lib = DB.ingredientLibrary[nm];
        const fd = getFridgeDefault(fid, nm) || {};
        return `<div class="ing-row" onclick="App.navigateTo({key:'ingredient-detail', name:'${nm}'})">
          <span class="emoji">${lib.emoji}</span>
          <div class="body"><div class="nm">${nm}</div><div class="meta"><span class="pill pill-sage" style="margin-right:4px;">${{staple:'主食',meat:'肉类',vegetable:'蔬菜',aromatic:'辅料',seasoning:'调料'}[lib.category]||'未分类'}</span>冷藏 ${fd.shelfLifeFridge} 天 · 冷冻 ${fd.shelfLifeFrozen} 天 · 默认${fd.storage==='refrigerated'?'冷藏':'冷冻'}</div></div>
          <div class="arrow">›</div>
        </div>`;
      }).join('')}
      <div style="height:20px;"></div>
    </div>
  `;
}
function renderIngredientDetail(name){
  const lib = DB.ingredientLibrary[name];
  const fid = DB.currentFridgeId;
  const fd = getFridgeDefault(fid, name) || {};
  return `
    <div class="navbar"><div class="back" onclick="App.navigateBack()">‹</div><div class="title">${name}</div></div>
    <div class="scroll">
      <div class="form-row"><div class="lb">冷藏保质期（整数天）</div>
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn btn-ghost btn-sm" onclick="App.adjustShelf('${name}','shelfLifeFridge',-1)">−</button>
          <span style="font-weight:800; min-width:40px; text-align:center;">${fd.shelfLifeFridge}</span>
          <button class="btn btn-ghost btn-sm" onclick="App.adjustShelf('${name}','shelfLifeFridge',1)">＋</button>
        </div>
      </div>
      <div class="form-row"><div class="lb">冷冻保质期（整数天）</div>
        <div style="display:flex; align-items:center; gap:10px;">
          <button class="btn btn-ghost btn-sm" onclick="App.adjustShelf('${name}','shelfLifeFrozen',-1)">−</button>
          <span style="font-weight:800; min-width:40px; text-align:center;">${fd.shelfLifeFrozen}</span>
          <button class="btn btn-ghost btn-sm" onclick="App.adjustShelf('${name}','shelfLifeFrozen',1)">＋</button>
        </div>
      </div>
      <div class="form-row"><div class="lb">分类</div>
        <div class="chip-row">
          ${['staple','meat','vegetable','aromatic','seasoning'].map(c=>`<span class="chip ${c===lib.category?'on':''}" onclick="App.setLibCategory('${name}','${c}')">${{staple:'主食',meat:'肉类',vegetable:'蔬菜',aromatic:'辅料',seasoning:'调料'}[c]}</span>`).join('')}
        </div>
      </div>
      <div class="form-row"><div class="lb">默认存储方式</div>
        <div class="chip-row">
          <span class="chip ${fd.storage==='refrigerated'?'on':''}" onclick="App.setLibStorage('${name}','refrigerated')">冷藏</span>
          <span class="chip ${fd.storage==='frozen'?'on':''}" onclick="App.setLibStorage('${name}','frozen')">冷冻</span>
        </div>
      </div>
      <div class="form-row"><div class="lb">默认单位（点选，不支持自定义输入）</div>
        <div class="chip-row">${lib.units.map(u=>`<span class="chip ${u===fd.unit?'on':''}" onclick="App.setLibUnit('${name}','${u}')">${u}</span>`).join('')}</div>
      </div>
      <div style="height:20px;"></div>
      <div style="height:20px;"></div>
    </div>
  `;
}
App.adjustShelf = (name,key,d)=>{
  const fid = DB.currentFridgeId;
  if(!DB.fridgeOverrides[fid]) DB.fridgeOverrides[fid]={};
  if(!DB.fridgeOverrides[fid][name]) DB.fridgeOverrides[fid][name]={};
  const cur = getFridgeDefault(fid, name);
  DB.fridgeOverrides[fid][name][key] = Math.max(1, (cur[key]||0)+d);
  render();
};
App.setLibCategory = (name,c)=>{ DB.ingredientLibrary[name].category=c; render(); };
App.setLibStorage = (name,s)=>{
  const fid = DB.currentFridgeId;
  if(!DB.fridgeOverrides[fid]) DB.fridgeOverrides[fid]={};
  if(!DB.fridgeOverrides[fid][name]) DB.fridgeOverrides[fid][name]={};
  DB.fridgeOverrides[fid][name].storage = s;
  render();
};
App.setLibUnit = (name,u)=>{
  const fid = DB.currentFridgeId;
  if(!DB.fridgeOverrides[fid]) DB.fridgeOverrides[fid]={};
  if(!DB.fridgeOverrides[fid][name]) DB.fridgeOverrides[fid][name]={};
  DB.fridgeOverrides[fid][name].unit = u;
  render();
};

