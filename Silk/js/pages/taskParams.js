
function renderTaskParams(params) {
  const task = AppState.tasks.find(t => t.taskNo === params.task);
  if (!task) {
    setTimeout(() => { alert('任务不存在'); window.Router.navigate('inspector_dashboard'); }, 0);
    return '<div class="page active"></div>';
  }
  const v = (val, def) => val !== undefined && val !== '' ? val : def;
  return `
      <div class="main">
        <div class="page-header"><h1 class="page-title">检验参数确认 - ${task.taskNo}</h1></div>
        <div class="form-grid">
          <div class="params-card">
            <div class="card-header">基本信息</div>
            <div class="card-body"><div class="form-row">
              <div class="form-group"><label class="form-label">任务编号</label><input type="text" class="form-input" id="tp-taskNo" value="${task.taskNo}" disabled></div>
              <div class="form-group"><label class="form-label">检验编号</label><input type="text" class="form-input" id="tp-testNo" value="${task.testNo}" disabled></div>
              <div class="form-group"><label class="form-label">检验日期</label><input type="date" class="form-input" id="tp-testDate" value="${task.date}"></div>
            </div></div>
          </div>
          <div class="params-card">
            <div class="card-header">样品信息</div>
            <div class="card-body">
              <div class="form-row">
                <div class="form-group"><label class="form-label">样品编号</label><input type="text" class="form-input" id="tp-sampleNo" value="${task.sampleNo || task.testNo.replace('TEST','S')}" disabled></div>
                <div class="form-group"><label class="form-label">样品名称</label><input type="text" class="form-input" id="tp-sampleName" value="${task.sampleName}"></div>
                <div class="form-group"><label class="form-label">样品状态</label><select class="form-select" id="tp-sampleStatus"><option>正常</option><option>异常</option></select></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">样品数量</label><input type="number" class="form-input" id="tp-sampleCount" value="${v(task.sampleCount, 50)}"></div>
                <div class="form-group"></div><div class="form-group"></div>
              </div>
            </div>
          </div>
          <div class="params-card">
            <div class="card-header">设备信息</div>
            <div class="card-body"><div class="form-row">
              <div class="form-group"><label class="form-label">设备名称</label><input type="text" class="form-input" id="tp-deviceName" value="${v(task.deviceName, '电子纤度仪')}"></div>
              <div class="form-group"><label class="form-label">设备编号</label><input type="text" class="form-input" id="tp-deviceNo" value="${v(task.deviceNo, 'DEV-001')}"></div>
              <div class="form-group"><label class="form-label">执行标准</label><input type="text" class="form-input" id="tp-standard" value="${task.standard}"></div>
            </div></div>
          </div>
          <div class="params-card">
            <div class="card-header">环境信息</div>
            <div class="card-body"><div class="form-row">
              <div class="form-group"><label class="form-label">温度 (℃)</label><input type="number" class="form-input" id="tp-temperature" value="${task.temperature}"></div>
              <div class="form-group"><label class="form-label">湿度 (%)</label><input type="number" class="form-input" id="tp-humidity" value="${task.humidity}"></div>
              <div class="form-group"><label class="form-label">平衡时间</label><input type="text" class="form-input" id="tp-balanceTime" value="${v(task.balanceTime, '12h')}"></div>
            </div></div>
          </div>
          <div class="params-card">
            <div class="card-header">其他信息</div>
            <div class="card-body"><div class="form-row">
              <!-- ★ PRD 6.5：检验参数（每绞100圈、10轮×4绞）为系统固定值，只读不可编辑 -->
              <div class="form-group"><label class="form-label">绞丝回数</label><input type="number" class="form-input" id="tp-circuit" value="${v(task.circuitCount, 100)}" disabled></div>
              <div class="form-group"><label class="form-label">总绞丝数</label><input type="number" class="form-input" id="tp-total" value="${v(task.totalCircuits, 200)}" disabled></div>
              <div class="form-group"><label class="form-label">检验员</label><input type="text" class="form-input" id="tp-inspector" value="${task.inspector}" disabled></div>
            </div></div>
          </div>
        </div>
        <div class="action-bar" style="justify-content:flex-end;">
          <button class="btn btn-outline" onclick="window.Router.navigate('inspector_dashboard')">取消</button>
          <button class="btn btn-primary" onclick="tpStart('${task.taskNo}')">开始检验</button>
        </div>
      </div>`;
}

function tpStart(taskNo) {
  const running = trHasOtherRunningTask(taskNo);
  if (running) {
    return alert(`设备正被任务 ${running.taskNo} 占用（检验中），请等其完成或放弃后再开始新的检验`);
  }
  const required = ['tp-testDate','tp-sampleName','tp-sampleCount','tp-circuit','tp-total','tp-deviceName','tp-deviceNo','tp-standard','tp-temperature','tp-humidity'];
  for (const id of required) {
    if (!document.getElementById(id).value) return alert('请填写完整的检验参数');
  }
  const task = AppState.tasks.find(t => t.taskNo === taskNo);
  if (task) {
    // ★ 保存用户在参数确认页填写的所有配置到 task
    task.date = document.getElementById('tp-testDate').value;
    task.sampleName = document.getElementById('tp-sampleName').value;
    task.sampleCount = document.getElementById('tp-sampleCount').value;
    task.deviceName = document.getElementById('tp-deviceName').value;
    task.deviceNo = document.getElementById('tp-deviceNo').value;
    task.standard = document.getElementById('tp-standard').value;
    task.temperature = document.getElementById('tp-temperature').value;
    task.humidity = document.getElementById('tp-humidity').value;
    task.balanceTime = document.getElementById('tp-balanceTime').value;
    task.circuitCount = document.getElementById('tp-circuit').value;
    task.totalCircuits = document.getElementById('tp-total').value;
    task.status = '检验中';
    task.progress = '检验进行中';
    delete task.rejectReason;
    delete task.abandonReason;
  }
  window.Router.navigate('test_running', { task: taskNo });
}


window.tpStart = tpStart;
