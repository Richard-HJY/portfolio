
function moduleCardHTML(m) {
  return `
    <div class="module-card" onclick="Router.navigate('${m.page}')">
      <div class="module-icon">${m.icon}</div>
      <div class="module-name">${m.name}</div>
    </div>`;
}

// ── 管理员工作台 ──
function renderAdminDashboard() {
  const tasks = AppState.tasks;
  const pending = tasks.filter(t => t.status === '待检验').length;
  const running = tasks.filter(t => t.status === '检验中').length;
  const reviewing = tasks.filter(t => t.status === '待审核').length;
  const inspectorCount = AppState.users.filter(u => u.role === 'inspector').length;

  // 待审核任务（最多5条）
  const reviewTasks = tasks.filter(t => t.status === '待审核').slice(0, 5);

  return `
    <div class="main">
      <div class="welcome">
        <h2>欢迎回来，${AppState.currentUser.realName}</h2>
        <p id="welcome-date"></p>
      </div>
      <div class="stats">
        <div class="stat-card"><div class="stat-label">待检验</div><div class="stat-value pending">${pending}</div></div>
        <div class="stat-card"><div class="stat-label">检验中</div><div class="stat-value running">${running}</div></div>
        <div class="stat-card"><div class="stat-label">待审核</div><div class="stat-value reviewing">${reviewing}</div></div>
        <div class="stat-card"><div class="stat-label">检验员数量</div><div class="stat-value users">${inspectorCount}</div></div>
      </div>
      ${reviewTasks.length > 0 ? `
      <div class="panel-title" style="margin-bottom:12px;">待审核任务</div>
      <div class="dashboard-review-list">
        ${reviewTasks.map(t => `
          <div class="dashboard-review-item">
            <div class="dashboard-review-info">
              <span class="mono" style="font-weight:600;">${t.taskNo}</span>
              <span style="color:var(--c-ink-soft);">${t.sampleName}</span>
              <span style="color:var(--c-ink-faint);">${t.inspector}</span>
              <span style="color:var(--c-ink-faint);">${t.date}</span>
            </div>
            <button class="btn btn-primary btn-sm" onclick="Router.navigate('inspect_review',{openTask:'${t.taskNo}'})">审核</button>
          </div>
        `).join('')}
      </div>
      ` : ''}
    </div>`;
}

// ── 检验员工作台（含完整任务分组列表） ──
function inspectorTaskActionBtn(task) {
  switch (task.status) {
    case '检验中': return `<button class="btn btn-primary" onclick="mtViewRunning('${task.taskNo}')">查看运行</button>`;
    // ★ 待检验（含曾放弃复位的任务）统一使用"开始检验"（PRD 6.4）
    case '待检验': return `<button class="btn btn-primary" onclick="mtStartTest('${task.taskNo}')">开始检验</button>`;
    case '被驳回': return `<button class="btn btn-warning" onclick="mtStartTest('${task.taskNo}')">重新检验</button>`;
    case '待提交审核': return `<button class="btn btn-success" onclick="mtSubmitReview('${task.taskNo}')">提交审核</button>`;
    case '已完成': return `<button class="btn btn-outline" onclick="mtViewReport('${task.taskNo}')">查看报表</button>`;
    default: return '';
  }
}

function renderInspectorDashboard() {
  const me = AppState.currentUser.realName;
  const myTasks = AppState.tasks.filter(t => t.inspector === me);
  const toComplete = myTasks.filter(t => ['待检验','检验中','被驳回','待提交审核'].includes(t.status)).length;
  const reviewing = myTasks.filter(t => t.status === '待审核').length;
  const completed = myTasks.filter(t => t.status === '已完成').length;

  // ★ 按 PRD 5.2.1 状态机：放弃检验后任务复位回"待检验"，不再单独成组，
  //   仅在待检验分组内以"曾放弃"标签区分（见下方卡片渲染）
  const groups = [
    { status: '检验中', icon: '🔄', items: myTasks.filter(t => t.status === '检验中') },
    { status: '待检验', icon: '📋', items: myTasks.filter(t => t.status === '待检验') },
    { status: '被驳回', icon: '❌', items: myTasks.filter(t => t.status === '被驳回') },
    { status: '待提交审核', icon: '📤', items: myTasks.filter(t => t.status === '待提交审核') },
    { status: '待审核', icon: '⏳', items: myTasks.filter(t => t.status === '待审核') },
    { status: '已完成', icon: '✅', items: myTasks.filter(t => t.status === '已完成') }
  ];

  return `
    <div class="main">
      <div class="welcome">
        <h2>欢迎回来，${me}</h2>
        <p id="welcome-date"></p>
      </div>
      <div class="stats">
        <div class="stat-card"><div class="stat-label">待完成</div><div class="stat-value pending">${toComplete}</div></div>
        <div class="stat-card"><div class="stat-label">待审核</div><div class="stat-value reviewing">${reviewing}</div></div>
        <div class="stat-card"><div class="stat-label">已完成</div><div class="stat-value completed">${completed}</div></div>
      </div>
      ${groups.map(g => `
        <div class="task-group">
          <div class="group-header">
            <span class="group-icon">${g.icon}</span>
            <span class="group-title">${g.status}</span>
            <span class="group-count">${g.items.length}</span>
          </div>
          ${g.items.length === 0 ? '<div class="empty-state">暂无任务</div>' : ''}
          ${g.items.map(t => `
            <div class="task-card">
              <div class="task-info">
                <div class="task-no">
                  ${t.taskNo} - ${t.sampleName} (${t.nominalDensity}den)
                  ${t.status === '待检验' && t.everAbandoned ? '<span class="tag-abandoned" style="margin-left:8px;font-size:11px;padding:2px 6px;border-radius:4px;background:var(--c-warning-soft,#fff4e5);color:var(--c-warning,#c07a1f);">曾放弃</span>' : ''}
                </div>
                <div class="task-meta">
                  <span>📅 ${t.date}</span>
                  ${t.avgDensity ? `<span>📊 平均纤度: ${t.avgDensity} den</span>` : ''}
                  ${t.progress ? `<span>${t.progress}</span>` : ''}
                  ${t.approveTime ? `<span>通过: ${t.approveTime}</span>` : ''}
                </div>
                ${t.rejectReason ? `<div class="task-reject-reason">❌ 驳回原因: ${t.rejectReason}</div>` : ''}
                ${t.status === '待检验' && t.everAbandoned && t.abandonReason ? `<div class="task-reject-reason">⏸ 上次放弃原因: ${t.abandonReason}</div>` : ''}
              </div>
              <div class="task-actions">${inspectorTaskActionBtn(t)}</div>
            </div>
          `).join('')}
        </div>
      `).join('')}
      <div class="modal-overlay" id="mt-modal">
        <div class="modal" style="width:900px;">
          <div class="modal-header">
            <span class="modal-title">检验报告</span>
            <button class="modal-close" onclick="document.getElementById('mt-modal').classList.remove('show')">✕</button>
          </div>
          <div class="modal-body" id="mt-modal-body"></div>
        </div>
      </div>
    </div>`;
}

// 工作台渲染后绑定模态框关闭事件
renderInspectorDashboard.afterRender = function() {
  document.getElementById('mt-modal').addEventListener('click', function(e) {
    if (e.target === this) this.classList.remove('show');
  });
};

// 根据当前登录角色返回应跳转的工作台路由，供各二级页面"返回"按钮使用
function dashboardForRole() {
  return AppState.currentUser.role === 'admin' ? 'admin_dashboard' : 'inspector_dashboard';
}
