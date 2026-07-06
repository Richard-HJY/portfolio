
function renderSystemManage() {
  const s = AppState.settings;
  const loopOptions = Array.from({length: 100}, (_, i) => i + 1)
    .map(i => `<option value="${i}" ${i == s.loopCount ? 'selected' : ''}>${i}</option>`).join('');
  const sel = (val, cur) => val == cur ? 'selected' : '';
  return `
      <div class="main" style="padding:16px;display:flex;flex-direction:column;">
        <div class="panel" style="flex:1;">
          <div class="panel-header"><span class="panel-title">系统配置</span></div>
          <div style="padding:20px;flex:1;overflow-y:auto;">
            <div class="sys-form-section">
              <div class="sys-form-section-title">基本信息</div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">单位编号</label><input type="text" class="form-input" id="sm-unitNo" value="${s.unitNo}"></div>
                <div class="form-group"><label class="form-label">设备名称</label><input type="text" class="form-input" id="sm-deviceName" value="${s.deviceName}"></div>
                <div class="form-group"><label class="form-label">设备编号</label><input type="text" class="form-input" id="sm-deviceNo" value="${s.deviceNo}"></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">执行标准</label><input type="text" class="form-input" id="sm-standard" value="${s.standard}"></div>
                <div class="form-group"><label class="form-label">设备状态</label>
                  <select class="form-select" id="sm-deviceStatus">
                    <option ${sel('正常', s.deviceStatus)}>正常</option>
                    <option ${sel('维护中', s.deviceStatus)}>维护中</option>
                    <option ${sel('故障', s.deviceStatus)}>故障</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">圈数调整</label><select class="form-select" id="sm-loopCount">${loopOptions}</select></div>
              </div>
            </div>
            <div class="sys-form-section">
              <div class="sys-form-section-title">串口设置</div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">串口号</label>
                  <select class="form-select" id="sm-comPort">
                    ${['COM1','COM2','COM3','COM4','COM5'].map(p => `<option ${sel(p, s.comPort)}>${p}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"><label class="form-label">波特率</label>
                  <select class="form-select" id="sm-baudRate">
                    ${['4800','9600','19200','38400','57600','115200'].map(b => `<option ${sel(b, s.baudRate)}>${b}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"><label class="form-label">数据位</label>
                  <select class="form-select" id="sm-dataBits"><option ${sel('7', s.dataBits)}>7</option><option ${sel('8', s.dataBits)}>8</option></select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">停止位</label>
                  <select class="form-select" id="sm-stopBits"><option ${sel('1', s.stopBits)}>1</option><option ${sel('2', s.stopBits)}>2</option></select>
                </div>
                <div class="form-group"><label class="form-label">校验位</label>
                  <select class="form-select" id="sm-parity">
                    ${['无','奇校验','偶校验'].map(p => `<option ${sel(p, s.parity)}>${p}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"></div>
              </div>
            </div>
          </div>
          <div class="form-footer">
            <button class="btn btn-outline" onclick="document.getElementById('sm-reset-modal').classList.add('show')">恢复默认</button>
            <button class="btn btn-primary" onclick="smSave()">保存设置</button>
          </div>
        </div>
      </div>
      <div class="modal-overlay" id="sm-reset-modal">
        <div class="modal" style="width:380px;">
          <div class="modal-header"><span class="modal-title">确认恢复默认</span><button class="modal-close" onclick="document.getElementById('sm-reset-modal').classList.remove('show')">✕</button></div>
          <div class="modal-body"><p style="color:var(--c-ink-soft)">确定要恢复默认设置吗？所有配置将恢复为初始值。</p></div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="document.getElementById('sm-reset-modal').classList.remove('show')">取消</button>
            <button class="btn btn-primary" onclick="smReset()">确定</button>
          </div>
        </div>
      </div>`;
}

function smSave() {
  const s = AppState.settings;
  ['unitNo','deviceName','deviceNo','standard','deviceStatus','loopCount','comPort','baudRate','dataBits','stopBits','parity'].forEach(k => {
    s[k] = document.getElementById('sm-' + k).value;
  });
  // ★ PRD 6.11 AC1：保存后需明确提示"重启设备连接后生效"
  showToast('设置已保存，重启设备连接后生效');
}

function smReset() {
  AppState.settings = { ...AppState.defaultSettings };
  document.getElementById('sm-reset-modal').classList.remove('show');
  window.renderPage('system_manage');
  showToast('已恢复默认设置');
}


window.smSave = smSave;
window.smReset = smReset;
