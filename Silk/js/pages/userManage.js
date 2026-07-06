
let umEditing = null, umResetting = null, umDeleting = null;

function renderUserManage() {
  return `
      <div class="main" style="padding:16px;">
        <div class="panel" style="height:100%;">
          <div class="panel-header">
            <span class="panel-title" id="um-title">检验员列表</span>
            <button class="btn btn-primary" onclick="umShowAdd()">+ 新增检验员</button>
          </div>
          <div class="table-wrapper">
            <table class="data-table" style="font-size:13px;">
              <thead><tr>
                <th style="text-align:left;">用户名</th>
                <th style="text-align:left;">真实姓名</th>
                <th>角色</th><th>状态</th><th>创建时间</th><th>操作</th>
              </tr></thead>
              <tbody id="um-body"></tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="um-modal">
        <div class="modal" style="width:420px;">
          <div class="modal-header">
            <span class="modal-title" id="um-modal-title">新增检验员</span>
            <button class="modal-close" onclick="umClose('um-modal')">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group"><label class="form-label">用户名 *</label><input type="text" class="form-input" id="um-username" placeholder="请输入用户名"></div>
            <div class="form-group"><label class="form-label">真实姓名 *</label><input type="text" class="form-input" id="um-realname" placeholder="请输入真实姓名"></div>
            <div class="form-group"><label class="form-label">角色</label>
              <select class="form-select" id="um-role">
                <option value="inspector">检验员</option>
                <option value="admin">管理员</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">初始密码</label><input type="text" class="form-input" id="um-password" value="123456"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="umClose('um-modal')">取消</button>
            <button class="btn btn-primary" onclick="umSave()">保存</button>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="um-reset-modal">
        <div class="modal" style="width:420px;">
          <div class="modal-header"><span class="modal-title">重置密码</span><button class="modal-close" onclick="umClose('um-reset-modal')">✕</button></div>
          <div class="modal-body">
            <p style="margin-bottom:16px;color:var(--c-ink-soft)">确定要重置以下用户的密码吗？</p>
            <div class="form-group"><label class="form-label">用户名</label><input type="text" class="form-input" id="um-reset-username" disabled></div>
            <div class="form-group"><label class="form-label">新密码</label><input type="text" class="form-input" id="um-reset-password" value="123456"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="umClose('um-reset-modal')">取消</button>
            <button class="btn btn-primary" onclick="umConfirmReset()">确定重置</button>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="um-del-modal">
        <div class="modal" style="width:420px;">
          <div class="modal-header"><span class="modal-title">确认删除</span><button class="modal-close" onclick="umClose('um-del-modal')">✕</button></div>
          <div class="modal-body"><p style="color:var(--c-ink-soft)">确定要删除用户 <strong id="um-del-name"></strong> 吗？此操作不可恢复。</p></div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="umClose('um-del-modal')">取消</button>
            <button class="btn btn-danger" onclick="umConfirmDelete()">确定删除</button>
          </div>
        </div>
      </div>`;
}

renderUserManage.afterRender = function() { umRender(); };

function umRender() {
  const users = AppState.users;
  const inspectors = users.filter(u => u.role === 'inspector');
  document.getElementById('um-title').textContent = `检验员列表 (${inspectors.length}人)`;
  document.getElementById('um-body').innerHTML = users.map(u => `
    <tr>
      <td class="mono" style="text-align:left;">${u.username}</td>
      <td style="text-align:left;">${u.realName}</td>
      <td><span class="badge ${u.role === 'admin' ? 'badge-admin' : 'badge-inspector'}">${u.role === 'admin' ? '管理员' : '检验员'}</span></td>
      <td><span class="badge ${u.status === '启用' ? 'badge-active' : 'badge-inactive'}">${u.status}</span></td>
      <td>${u.createTime}</td>
      <td>
        <div class="btn-group">
          <button class="btn-sm btn-outline" onclick="umShowEdit('${u.username}')">编辑</button>
          <button class="btn-sm btn-outline" onclick="umShowReset('${u.username}')">重置密码</button>
          ${u.role === 'admin' ? '' : `<button class="btn-sm btn-outline" onclick="umToggleStatus('${u.username}')">${u.status === '启用' ? '停用' : '启用'}</button>`}
          ${u.role === 'inspector' ? `<button class="btn-sm btn-del" onclick="umShowDelete('${u.username}')">删除</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

function umClose(id) { document.getElementById(id).classList.remove('show'); }

function umShowAdd() {
  umEditing = null;
  document.getElementById('um-modal-title').textContent = '新增检验员';
  document.getElementById('um-username').value = '';
  document.getElementById('um-username').disabled = false;
  document.getElementById('um-realname').value = '';
  document.getElementById('um-role').value = 'inspector';
  document.getElementById('um-password').value = '123456';
  document.getElementById('um-modal').classList.add('show');
}

function umShowEdit(username) {
  const user = AppState.users.find(u => u.username === username);
  if (!user) return;
  umEditing = username;
  document.getElementById('um-modal-title').textContent = '编辑用户';
  document.getElementById('um-username').value = user.username;
  document.getElementById('um-username').disabled = true;
  document.getElementById('um-realname').value = user.realName;
  document.getElementById('um-role').value = user.role;
  document.getElementById('um-password').value = user.password;
  document.getElementById('um-modal').classList.add('show');
}

function umSave() {
  const username = document.getElementById('um-username').value.trim();
  const realName = document.getElementById('um-realname').value.trim();
  const role = document.getElementById('um-role').value;
  const password = document.getElementById('um-password').value;
  if (!username) return alert('请输入用户名');
  if (!realName) return alert('请输入真实姓名');

  if (umEditing) {
    const user = AppState.users.find(u => u.username === umEditing);
    if (user) {
      // ★ 防止把系统中唯一的管理员账号改成检验员角色，导致无人可管理系统
      if (user.role === 'admin' && role !== 'admin') {
        const adminCount = AppState.users.filter(u => u.role === 'admin').length;
        if (adminCount <= 1) return alert('系统至少需保留一个管理员账号，无法将其改为检验员');
      }
      user.realName = realName; user.role = role; user.password = password;
    }
  } else {
    if (AppState.users.find(u => u.username === username)) return alert('用户名已存在');
    const now = new Date();
    AppState.users.push({
      username, realName, role, password, status: '启用',
      createTime: `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
    });
  }
  umClose('um-modal');
  umRender();
  showToast('保存成功');
}

function umShowReset(username) {
  umResetting = username;
  document.getElementById('um-reset-username').value = username;
  document.getElementById('um-reset-password').value = '123456';
  document.getElementById('um-reset-modal').classList.add('show');
}

function umConfirmReset() {
  const user = AppState.users.find(u => u.username === umResetting);
  if (user) user.password = document.getElementById('um-reset-password').value;
  umClose('um-reset-modal');
  showToast('密码重置成功');
}

// ★ 启用/停用账号（PRD 6.10 AC4 依赖此开关；管理员账号不可停用）
function umToggleStatus(username) {
  const user = AppState.users.find(u => u.username === username);
  if (!user || user.role === 'admin') return;
  user.status = user.status === '启用' ? '停用' : '启用';
  umRender();
  showToast(`已${user.status === '启用' ? '启用' : '停用'}用户 ${user.realName}`);
}

function umShowDelete(username) {
  // ★ 存在历史检验任务的检验员不允许物理删除，只能停用（PRD 6.10 AC2）
  const hasHistory = AppState.tasks.some(t => {
    const u = AppState.users.find(x => x.username === username);
    return u && t.inspector === u.realName;
  });
  if (hasHistory) {
    showToast('该用户存在历史任务，无法删除，可停用账号', 'error');
    return;
  }
  umDeleting = username;
  document.getElementById('um-del-name').textContent = username;
  document.getElementById('um-del-modal').classList.add('show');
}

function umConfirmDelete() {
  AppState.users = AppState.users.filter(u => u.username !== umDeleting);
  umClose('um-del-modal');
  umRender();
  showToast('删除成功');
}


window.umClose = umClose;
window.umShowAdd = umShowAdd;
window.umShowEdit = umShowEdit;
window.umSave = umSave;
window.umShowReset = umShowReset;
window.umConfirmReset = umConfirmReset;
window.umShowDelete = umShowDelete;
window.umConfirmDelete = umConfirmDelete;
window.umToggleStatus = umToggleStatus;
