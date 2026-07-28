/* ======================================================================
   工具函数
   ====================================================================== */
function todayStr(){ return '2026-07-21'; }
function daysLeft(dateStr){
  const t = new Date('2026-07-21T00:00:00');
  const e = new Date(dateStr+'T00:00:00');
  return Math.round((e-t)/86400000);
}
function fmtDate(dateStr){ const [y,m,dd]=dateStr.split('-'); return `${parseInt(m)}月${parseInt(dd)}日`; }
function expiryColor(days){
  if(days<=1) return {cls:'pill-coral', dot:'var(--coral)'};
  if(days<=5) return {cls:'pill-amber', dot:'var(--amber)'};
  return {cls:'pill-green', dot:'var(--leaf)'};
}
function stepFor(unit){
  const map = {'个':1,'瓶':1,'盒':1,'箱':1,'袋':1,'包':1,'颗':1,'块':1,'根':1,'把':1,
    '两':1,'g':50,'克':50,'斤':0.1,'kg':0.1,'公斤':0.1,'ml':10,'毫升':10,'L':0.1,'升':0.1};
  return map[unit] ?? 1;
}
function currentFridge(){ return DB.fridges.find(f=>f.id===DB.currentFridgeId); }
function isSharedNotMine(){ return currentFridge().creatorId !== DB.currentUserId; }
function getFridgeDefault(fridgeId, name){
  const lib = DB.ingredientLibrary[name];
  if(!lib) return null;
  const ov = (DB.fridgeOverrides[fridgeId]||{})[name] || {};
  return {
    shelfLifeFridge: ov.shelfLifeFridge ?? lib.shelfLifeFridge,
    shelfLifeFrozen: ov.shelfLifeFrozen ?? lib.shelfLifeFrozen,
    storage: ov.storage ?? lib.storage,
    unit: ov.unit ?? lib.units[0],
    category: lib.category,
    emoji: lib.emoji,
    registered: lib.registered ?? true,
    units: lib.units,
  };
}
function invByFridgeZone(zone, status){
  return DB.inventory.filter(i=>i.fridgeId===DB.currentFridgeId && i.storage===zone && i.status===status);
}
function escapeHtml(s){ return (s||'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

function showToast(msg, undoFn){
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${msg}</span>` + (undoFn ? `<span class="undo" onclick="${undoFn}">撤销</span>` : '');
  el.classList.add('show');
  clearTimeout(S.toastTimer);
  S.toastTimer = setTimeout(()=>el.classList.remove('show'), 5000);
}

let confirmModalResolver = null;
function askConfirm({title, desc, okText='确定', cancelText='取消', danger=true}){
  return new Promise(resolve=>{
    const wrap = document.getElementById('confirm-modal-wrap');
    wrap.querySelector('.t').textContent = title;
    wrap.querySelector('.d').textContent = desc;
    const okBtn = wrap.querySelector('.ok');
    okBtn.textContent = okText;
    okBtn.className = 'ok' + (danger? '' : ' safe');
    wrap.querySelector('.cancel').textContent = cancelText;
    wrap.classList.add('show');
    confirmModalResolver = resolve;
  });
}
function closeConfirm(result){
  document.getElementById('confirm-modal-wrap').classList.remove('show');
  if(confirmModalResolver){ confirmModalResolver(result); confirmModalResolver=null; }
}
