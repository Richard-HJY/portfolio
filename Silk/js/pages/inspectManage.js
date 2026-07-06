
function renderInspectManage() {
  const inspectors = AppState.users.filter(u => u.role === 'inspector');
  // ★ 指派检验员下拉只允许选择"启用"状态的账号（PRD 6.3 AC3）
  const activeInspectors = inspectors.filter(u => u.status === '启用');
  return `
      <div class="split-main">
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title">已发布检验记录</span>
            <span class="panel-count" id="im-count">共 0 条</span>
          </div>
          <div class="filter-bar" style="margin:0;border:none;border-bottom:1px solid var(--c-divider);border-radius:0;padding:10px 20px;">
            <select class="filter-select" id="im-filter-status" onchange="imFilter()">
              <option value="">全部状态</option>
              <option value="待检验">待检验</option>
              <option value="检验中">检验中</option>
              <option value="被驳回">被驳回</option>
              <option value="待提交审核">待提交审核</option>
              <option value="待审核">待审核</option>
              <option value="已完成">已完成</option>
            </select>
            <select class="filter-select" id="im-filter-inspector" onchange="imFilter()">
              <option value="">全部检验员</option>
              ${inspectors.map(i => `<option value="${i.realName}">${i.realName}</option>`).join('')}
            </select>
          </div>
          <div class="record-list" id="im-list"></div>
        </div>
        <div class="panel">
          <div class="panel-header"><span class="panel-title">发布检验</span></div>
          <div class="form-body">
            <div id="im-success" class="success-msg">发布成功！</div>
            <div class="form-section">
              <div class="form-section-title">基本信息</div>
              <div class="form-item"><label class="form-label required">任务编号</label><input type="text" class="form-input" id="im-taskNo" placeholder="请输入任务编号"></div>
              <div class="form-item"><label class="form-label required">检验编号</label><input type="text" class="form-input" id="im-testNo" placeholder="请输入检验编号"></div>
              <div class="form-item"><label class="form-label">检验日期</label><input type="date" class="form-input" id="im-testDate" value="2024-06-07"></div>
            </div>
            <div class="form-section">
              <div class="form-section-title">样品信息</div>
              <div class="form-item"><label class="form-label required">样品编号</label><input type="text" class="form-input" id="im-sampleNo" placeholder="请输入样品编号"></div>
              <div class="form-item"><label class="form-label">样品名称</label><input type="text" class="form-input" id="im-sampleName" value="生丝A类"></div>
              <div class="form-item"><label class="form-label">名义纤度</label><input type="number" class="form-input" id="im-nominal" value="20"></div>
              <div class="form-item"><label class="form-label">样品数量</label><input type="number" class="form-input" id="im-sampleCount" value="50"></div>
            </div>
            <div class="form-section">
              <div class="form-section-title">设备信息</div>
              <div class="form-item"><label class="form-label">设备名称</label><input type="text" class="form-input" id="im-deviceName" value="电子纤度仪"></div>
              <div class="form-item"><label class="form-label">设备编号</label><input type="text" class="form-input" id="im-deviceNo" value="DEV-001"></div>
              <div class="form-item"><label class="form-label">执行标准</label><input type="text" class="form-input" id="im-standard" value="GB/T 1798-2008"></div>
            </div>
            <div class="form-section">
              <div class="form-section-title">环境信息</div>
              <div class="form-item"><label class="form-label">温度 (℃)</label><input type="number" class="form-input" id="im-temperature" value="23"></div>
              <div class="form-item"><label class="form-label">湿度 (%)</label><input type="number" class="form-input" id="im-humidity" value="65"></div>
              <div class="form-item"><label class="form-label">平衡时间</label><input type="text" class="form-input" id="im-balanceTime" value="12h"></div>
            </div>
            <div class="form-section">
              <div class="form-section-title">检验参数</div>
              <!-- ★ PRD 6.3/6.5：检验参数（每绞100圈、10轮×4绞）为系统固定值，管理员发布时同样只读不可编辑 -->
              <div class="form-item"><label class="form-label">绞丝回数</label><input type="number" class="form-input" id="im-circuit" value="100" disabled></div>
              <div class="form-item"><label class="form-label">总绞丝数</label><input type="number" class="form-input" id="im-total" value="200" disabled></div>
            </div>
            <div class="form-section">
              <div class="form-section-title">分配检验员</div>
              <div class="form-item">
                <label class="form-label required">检验员</label>
                <select class="form-select" id="im-assignee">
                  <option value="">请选择检验员</option>
                  ${activeInspectors.map(i => `<option value="${i.realName}">${i.realName}</option>`).join('')}
                </select>
                ${inspectors.length > activeInspectors.length ? '<div style="font-size:12px;color:var(--c-ink-faint);margin-top:4px;">已停用的检验员不在可选范围内</div>' : ''}
              </div>
            </div>
          </div>
          <div class="form-footer">
            <button class="btn btn-outline" onclick="imReset()">取消</button>
            <button class="btn btn-primary" onclick="imPublish()">发布检验</button>
          </div>
        </div>
      </div>`;
}

renderInspectManage.afterRender = function() { imFilter(); };

function imFilter() {
  const status = document.getElementById('im-filter-status').value;
  const inspector = document.getElementById('im-filter-inspector').value;
  let data = [...AppState.tasks];
  if (status) data = data.filter(r => r.status === status);
  if (inspector) data = data.filter(r => r.inspector === inspector);

  const list = document.getElementById('im-list');
  document.getElementById('im-count').textContent = `共 ${data.length} 条`;
  if (data.length === 0) {
    list.innerHTML = '<div class="empty-state">暂无记录</div>';
    return;
  }
  list.innerHTML = data.map(r => `
    <div class="record-item">
      <div class="record-info">
        <div class="record-no">${r.taskNo}</div>
        <div class="record-meta">
          <span>${r.sampleName}</span>
          <span>${r.inspector || '未分配'}</span>
          <span>${r.date}</span>
        </div>
      </div>
      <span class="status-tag status-${getStatusClass(r.status)}">${r.status}</span>
    </div>
  `).join('');
}

function imPublish() {
  const taskNo = document.getElementById('im-taskNo').value.trim();
  const testNo = document.getElementById('im-testNo').value.trim();
  const sampleNo = document.getElementById('im-sampleNo').value.trim();
  const assignee = document.getElementById('im-assignee').value;
  if (!taskNo || !testNo) return alert('请填写任务编号和检验编号');
  if (!sampleNo) return alert('请填写样品编号');
  if (!assignee) return alert('请选择分配检验员');

  // ★ 任务编号查重（PRD 6.3 边界情况）
  if (AppState.tasks.some(t => t.taskNo === taskNo)) return alert('任务编号已存在');

  // ★ 兜底校验：被指派检验员必须为启用状态（PRD 6.3 AC3）
  const assigneeUser = AppState.users.find(u => u.realName === assignee && u.role === 'inspector');
  if (!assigneeUser || assigneeUser.status !== '启用') {
    return alert('所选检验员账号已停用，请重新选择');
  }

  AppState.tasks.unshift({
    taskNo, testNo, sampleNo,
    sampleName: document.getElementById('im-sampleName').value,
    nominalDensity: parseInt(document.getElementById('im-nominal').value) || 20,
    inspector: document.getElementById('im-assignee').value,
    status: '待检验',
    date: document.getElementById('im-testDate').value,
    temperature: document.getElementById('im-temperature').value,
    humidity: document.getElementById('im-humidity').value,
    standard: document.getElementById('im-standard').value,
    deviceName: document.getElementById('im-deviceName').value,
    deviceNo: document.getElementById('im-deviceNo').value,
    balanceTime: document.getElementById('im-balanceTime').value,
    sampleCount: document.getElementById('im-sampleCount').value,
    circuitCount: document.getElementById('im-circuit').value,
    totalCircuits: document.getElementById('im-total').value
  });

  const msg = document.getElementById('im-success');
  msg.classList.add('show');
  setTimeout(() => msg.classList.remove('show'), 2000);
  imFilter();
  document.getElementById('im-taskNo').value = '';
  document.getElementById('im-testNo').value = '';
  document.getElementById('im-sampleNo').value = '';
}

function imReset() {
  ['im-taskNo','im-testNo','im-sampleNo'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('im-sampleName').value = '生丝A类';
  document.getElementById('im-assignee').value = '';
}


window.imFilter = imFilter;
window.imPublish = imPublish;
window.imReset = imReset;
