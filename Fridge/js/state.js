/* ======================================================================
   全局状态
   ====================================================================== */
let S = {
  activeTab:'home',
  stacks:{home:[], recommend:[], mine:[]},
  zone:'refrigerated',
  expiredCollapsed:{refrigerated:true, frozen:true},
  multiSelect:false,
  selected:new Set(),
  pendingFilterIds:null,
  recommendView:'default',
  fridgeDropdownOpen:false,
  parsedDraft:null,
  toastTimer:null,
  lastConsumeLog:null,
  onboarding: !DB.joined ? 'gate' : null,
  quickFillPicks:new Set(),
};
