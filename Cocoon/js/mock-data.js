// ============================================================
// 模拟数据 — 蚕茧类型、机构、用户、样本、考试
// ============================================================
const PERMANENT_DELETE_GRACE_PERIOD = 3 * 24 * 60 * 60 * 1000; // 3天软删除宽限期

// --- localStorage persistence helpers ---
function loadFromStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored);
  } catch(e) {}
  return fallback;
}
function saveToStorage(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch(e) {}
}

// --- 类别数据（支持软删除） ---
let COCOON_TYPES = loadFromStorage('cocoon_types', [
  {id:1,name:'上车茧',color:'#3b82f6',abbr:'SCJ',deletedAt:null},
  {id:2,name:'黄斑茧',color:'#f59e0b',abbr:'HBJ',deletedAt:null},
  {id:3,name:'条柴印茧',color:'#8b5cf6',abbr:'TCYJ',deletedAt:null},
  {id:4,name:'平板柴印茧',color:'#ec4899',abbr:'PBYJ',deletedAt:null},
  {id:5,name:'印头茧',color:'#10b981',abbr:'YTJ',deletedAt:null},
  {id:6,name:'口茧',color:'#ef4444',abbr:'KJ',deletedAt:null},
  {id:7,name:'双宫茧',color:'#06b6d4',abbr:'SGJ',deletedAt:null}
]);

function persistTypes() { saveToStorage('cocoon_types', COCOON_TYPES); }

/** 获取活跃类别（未删除），用于下拉列表、筛选等 */
function getActiveTypes() {
  cleanupExpiredTypes();
  return COCOON_TYPES.filter(t => !t.deletedAt);
}

/** 获取所有类别（含软删除），仅用于类别管理 */
function getAllTypes() {
  cleanupExpiredTypes();
  return [...COCOON_TYPES];
}

/**
 * 判断某个样照是否已被正式考核或模拟练习引用。
 * 被引用的样照不允许物理删除（无论是手动删除还是类别到期级联清除）。
 */
function isSampleReferenced(sampleId) {
  // 正式考核：题目在创建时即锁定，只要出现在任意考核的 questions 列表中就算被引用
  if (typeof EXAMS !== 'undefined' && EXAMS.some(e => (e.questions || []).some(q => q.sampleId === sampleId))) return true;
  // 已提交的考核作答明细（双重保险，防止极端情况下 exam.questions 丢失）
  try {
    const answers = JSON.parse(localStorage.getItem('examAnswers') || '[]');
    if (answers.some(a => a.sampleId === sampleId)) return true;
  } catch (e) {}
  // 模拟练习：扫描所有练习场次的抽题记录
  try {
    const sessions = JSON.parse(localStorage.getItem('practiceSessions') || '[]');
    for (const s of sessions) {
      const qs = JSON.parse(localStorage.getItem('practiceQuestions_' + s.id) || '[]');
      if (qs.some(q => q.sampleId === sampleId)) return true;
    }
  } catch (e) {}
  return false;
}

/**
 * 清理超过宽限期的软删除类别及其关联数据。
 * 若类别下存在已被考核/练习引用的样照，这些样照不物理删除，类别本身也保留
 * （仍处于软删除状态，下次清理时再次尝试），并返回受阻情况供 UI 提示。
 */
function cleanupExpiredTypes() {
  const now = Date.now();
  const candidates = COCOON_TYPES.filter(t => t.deletedAt && (now - t.deletedAt) >= PERMANENT_DELETE_GRACE_PERIOD);
  if (candidates.length === 0) return [];
  const blockedInfo = [];
  candidates.forEach(t => {
    const samplesOfType = SAMPLES.filter(s => s.typeId === t.id);
    const blocked = samplesOfType.filter(s => isSampleReferenced(s.id));
    const removable = samplesOfType.filter(s => !isSampleReferenced(s.id));
    if (removable.length > 0) {
      const removeIds = new Set(removable.map(s => s.id));
      SAMPLES = SAMPLES.filter(s => !removeIds.has(s.id));
    }
    if (blocked.length === 0) {
      COCOON_TYPES = COCOON_TYPES.filter(x => x.id !== t.id);
    } else {
      blockedInfo.push({ typeId: t.id, typeName: t.name, blockedCount: blocked.length });
    }
  });
  persistTypes();
  saveToStorage('samples', SAMPLES);
  if (blockedInfo.length > 0) {
    saveToStorage('cleanup_blocked_types', blockedInfo);
  } else {
    localStorage.removeItem('cleanup_blocked_types');
  }
  return blockedInfo;
}

/** 软删除类别 */
function softDeleteType(typeId) {
  const type = COCOON_TYPES.find(t => t.id === typeId);
  if (type && !type.deletedAt) {
    type.deletedAt = Date.now();
    persistTypes();
    return true;
  }
  return false;
}

/** 恢复软删除的类别 */
function restoreType(typeId) {
  const type = COCOON_TYPES.find(t => t.id === typeId);
  if (type && type.deletedAt) {
    type.deletedAt = null;
    persistTypes();
    return true;
  }
  return false;
}

const GRADES = [1,2,3,4,5,6,7];
const GRADE_NAMES = {1:'一级',2:'二级',3:'三级',4:'四级',5:'五级',6:'六级',7:'七级'};
const INSTITUTIONS = [
  {id:1,name:'浙江纤检所',abbr:'ZJ',province:'浙江省',city:'杭州市',contactName:'李明',contactPhone:'0571-88001001',status:'active'},
  {id:2,name:'江苏纤检所',abbr:'JS',province:'江苏省',city:'南京市',contactName:'王芳',contactPhone:'025-86002002',status:'active'},
  {id:3,name:'四川纤检所',abbr:'SC',province:'四川省',city:'成都市',contactName:'张伟',contactPhone:'028-87003003',status:'active'},
  {id:4,name:'广东纤检所',abbr:'GD',province:'广东省',city:'广州市',contactName:'陈华',contactPhone:'020-88004004',status:'disabled'}
];
let USERS = [
  // 系统管理员
  {id:1,username:'admin',password:'123456',realName:'系统管理员',role:'sysadmin',institutionId:null,status:'active',pwdResetRequired:false},
  // 浙江纤检所
  {id:2,username:'zj_admin',password:'123456',realName:'李明',role:'admin',institutionId:1,status:'active',pwdResetRequired:false},
  {id:5,username:'zj_insp01',password:'123456',realName:'赵丽',role:'inspector',institutionId:1,status:'active',pwdResetRequired:false},
  {id:6,username:'zj_insp02',password:'123456',realName:'孙强',role:'inspector',institutionId:1,status:'active',pwdResetRequired:false},
  {id:7,username:'zj_insp03',password:'123456',realName:'周敏',role:'inspector',institutionId:1,status:'disabled',pwdResetRequired:false},
  // 江苏纤检所
  {id:3,username:'js_admin',password:'123456',realName:'王芳',role:'admin',institutionId:2,status:'active',pwdResetRequired:false},
  {id:8,username:'js_insp01',password:'123456',realName:'吴昊',role:'inspector',institutionId:2,status:'active',pwdResetRequired:true},
  {id:9,username:'js_insp02',password:'123456',realName:'郑雅',role:'inspector',institutionId:2,status:'active',pwdResetRequired:false},
  // 四川纤检所
  {id:4,username:'sc_admin',password:'123456',realName:'张伟',role:'admin',institutionId:3,status:'active',pwdResetRequired:false},
  {id:10,username:'sc_insp01',password:'123456',realName:'黄磊',role:'inspector',institutionId:3,status:'active',pwdResetRequired:false},
  {id:11,username:'sc_insp02',password:'123456',realName:'林静',role:'inspector',institutionId:3,status:'disabled',pwdResetRequired:false},
  // 浙江纤检所第二个管理员（演示同机构多管理员场景）
  {id:12,username:'zj_admin2',password:'123456',realName:'陈刚',role:'admin',institutionId:1,status:'active',pwdResetRequired:false}
];
let SAMPLES = loadFromStorage('samples', [
  // ==================== 浙江纤检所 - 已发布 ====================
  {id:'ZJ-SCJ-1-001',typeId:1,typeName:'上车茧',grade:1,collectionDate:'2024-03-15',institutionId:1,institution:'浙江纤检所',pointCount:115000,status:'published',remark:'一级标准样照，茧层均匀无瑕疵，适合作为培训教材',defectFile:null},
  {id:'ZJ-SCJ-2-001',typeId:1,typeName:'上车茧',grade:2,collectionDate:'2024-03-20',institutionId:1,institution:'浙江纤检所',pointCount:112000,status:'published',remark:'茧层厚度适中，轻微黄斑',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-SCJ-4-001',typeId:1,typeName:'上车茧',grade:4,collectionDate:'2024-04-02',institutionId:1,institution:'浙江纤检所',pointCount:108000,status:'published',remark:'四级样照，茧层较薄，有明显缺陷',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-HBJ-3-001',typeId:2,typeName:'黄斑茧',grade:3,collectionDate:'2024-03-25',institutionId:1,institution:'浙江纤检所',pointCount:110000,status:'published',remark:'黄斑面积约占30%，中度缺陷',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-TCYJ-1-001',typeId:3,typeName:'条柴印茧',grade:1,collectionDate:'2024-04-12',institutionId:1,institution:'浙江纤检所',pointCount:114000,status:'published',remark:'一级条柴印茧，轻微痕迹',defectFile:null},
  {id:'ZJ-PBYJ-3-001',typeId:4,typeName:'平板柴印茧',grade:3,collectionDate:'2024-04-05',institutionId:1,institution:'浙江纤检所',pointCount:111000,status:'published',remark:'平板状印痕，中等程度',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-YTJ-5-001',typeId:5,typeName:'印头茧',grade:5,collectionDate:'2024-04-22',institutionId:1,institution:'浙江纤检所',pointCount:106000,status:'published',remark:'头部印痕明显，五级缺陷',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-KJ-4-001',typeId:6,typeName:'口茧',grade:4,collectionDate:'2024-06-05',institutionId:1,institution:'浙江纤检所',pointCount:107000,status:'published',remark:'四级口茧样照，口部开裂较大',defectFile:'pb2-dilated.ply'},
  {id:'ZJ-SGJ-4-001',typeId:7,typeName:'双宫茧',grade:4,collectionDate:'2024-04-15',institutionId:1,institution:'浙江纤检所',pointCount:120000,status:'published',remark:'双宫茧，两个蚕蛹，四级品质',defectFile:null},
  // ==================== 江苏纤检所 - 已发布 ====================
  {id:'JS-SCJ-3-001',typeId:1,typeName:'上车茧',grade:3,collectionDate:'2024-05-10',institutionId:2,institution:'江苏纤检所',pointCount:109000,status:'published',remark:'三级标准样照，品质中等',defectFile:null},
  {id:'JS-HBJ-1-001',typeId:2,typeName:'黄斑茧',grade:1,collectionDate:'2024-04-10',institutionId:2,institution:'江苏纤检所',pointCount:113000,status:'published',remark:'轻微黄斑，不影响品质，一级样照',defectFile:null},
  {id:'JS-HBJ-5-001',typeId:2,typeName:'黄斑茧',grade:5,collectionDate:'2024-05-08',institutionId:2,institution:'江苏纤检所',pointCount:105000,status:'published',remark:'黄斑严重，五级样照，缺陷明显',defectFile:'pb2-dilated.ply'},
  {id:'JS-TCYJ-2-001',typeId:3,typeName:'条柴印茧',grade:2,collectionDate:'2024-04-25',institutionId:2,institution:'江苏纤检所',pointCount:109000,status:'published',remark:'轻微条状印痕，二级样照',defectFile:null},
  {id:'JS-PBYJ-2-001',typeId:4,typeName:'平板柴印茧',grade:2,collectionDate:'2024-05-20',institutionId:2,institution:'江苏纤检所',pointCount:112000,status:'published',remark:'二级平板柴印茧，轻微印痕',defectFile:null},
  {id:'JS-YTJ-2-001',typeId:5,typeName:'印头茧',grade:2,collectionDate:'2024-03-30',institutionId:2,institution:'江苏纤检所',pointCount:110000,status:'published',remark:'头部轻微印痕，二级样照',defectFile:null},
  {id:'JS-KJ-1-001',typeId:6,typeName:'口茧',grade:1,collectionDate:'2024-03-28',institutionId:2,institution:'江苏纤检所',pointCount:114000,status:'published',remark:'轻微口部瑕疵，一级标准',defectFile:null},
  {id:'JS-SGJ-3-001',typeId:7,typeName:'双宫茧',grade:3,collectionDate:'2024-05-25',institutionId:2,institution:'江苏纤检所',pointCount:117000,status:'published',remark:'三级双宫茧，品质中等',defectFile:null},
  // ==================== 四川纤检所 - 已发布 ====================
  {id:'SC-SCJ-1-001',typeId:1,typeName:'上车茧',grade:1,collectionDate:'2024-04-20',institutionId:3,institution:'四川纤检所',pointCount:116000,status:'published',remark:'一级优质样照，茧层厚实均匀',defectFile:null},
  {id:'SC-HBJ-2-001',typeId:2,typeName:'黄斑茧',grade:2,collectionDate:'2024-06-01',institutionId:3,institution:'四川纤检所',pointCount:111000,status:'published',remark:'轻微黄斑，二级样照',defectFile:null},
  {id:'SC-TCYJ-4-001',typeId:3,typeName:'条柴印茧',grade:4,collectionDate:'2024-04-18',institutionId:3,institution:'四川纤检所',pointCount:107000,status:'published',remark:'印痕较深，四级样照',defectFile:'pb2-dilated.ply'},
  {id:'SC-TCYJ-7-001',typeId:3,typeName:'条柴印茧',grade:7,collectionDate:'2024-05-02',institutionId:3,institution:'四川纤检所',pointCount:102000,status:'published',remark:'严重印痕，七级，最差品质',defectFile:'pb2-dilated.ply'},
  {id:'SC-PBYJ-6-001',typeId:4,typeName:'平板柴印茧',grade:6,collectionDate:'2024-05-12',institutionId:3,institution:'四川纤检所',pointCount:104000,status:'published',remark:'六级样照，印痕严重',defectFile:'pb2-dilated.ply'},
  {id:'SC-YTJ-3-001',typeId:5,typeName:'印头茧',grade:3,collectionDate:'2024-05-15',institutionId:3,institution:'四川纤检所',pointCount:108000,status:'published',remark:'三级印头茧，中度缺陷',defectFile:null},
  {id:'SC-KJ-3-001',typeId:6,typeName:'口茧',grade:3,collectionDate:'2024-04-08',institutionId:3,institution:'四川纤检所',pointCount:109000,status:'published',remark:'口部开裂，三级样照',defectFile:'pb2-dilated.ply'},
  {id:'SC-SGJ-2-001',typeId:7,typeName:'双宫茧',grade:2,collectionDate:'2024-05-01',institutionId:3,institution:'四川纤检所',pointCount:118000,status:'published',remark:'双宫茧品质较好，二级样照',defectFile:null},
  // ==================== 草稿状态 ====================
  {id:'ZJ-SCJ-3-001',typeId:1,typeName:'上车茧',grade:3,collectionDate:'2024-06-15',institutionId:1,institution:'浙江纤检所',pointCount:110000,status:'draft',remark:'新采集三级样照，待整理提交',defectFile:null},
  {id:'JS-HBJ-2-001',typeId:2,typeName:'黄斑茧',grade:2,collectionDate:'2024-06-10',institutionId:2,institution:'江苏纤检所',pointCount:112000,status:'draft',remark:'新采集二级黄斑茧，待补充缺陷文件',defectFile:null},
  {id:'SC-SCJ-3-001',typeId:1,typeName:'上车茧',grade:3,collectionDate:'2024-06-08',institutionId:3,institution:'四川纤检所',pointCount:109000,status:'draft',remark:'三级样照，正在整理备注信息',defectFile:'pb2-dilated.ply'},
  // ==================== 待审核状态 ====================
  {id:'ZJ-HBJ-1-001',typeId:2,typeName:'黄斑茧',grade:1,collectionDate:'2024-06-05',institutionId:1,institution:'浙江纤检所',pointCount:114000,status:'pending',remark:'一级黄斑茧，已上传缺陷文件，请审核',defectFile:'pb2-dilated.ply'},
  {id:'SC-SCJ-2-001',typeId:1,typeName:'上车茧',grade:2,collectionDate:'2024-05-28',institutionId:3,institution:'四川纤检所',pointCount:113000,status:'pending',remark:'二级上车茧样照，含缺陷标注',defectFile:'pb2-dilated.ply'},
  {id:'JS-TCYJ-3-001',typeId:3,typeName:'条柴印茧',grade:3,collectionDate:'2024-06-02',institutionId:2,institution:'江苏纤检所',pointCount:108000,status:'pending',remark:'三级条柴印茧，等待系统管理员审核',defectFile:null},
  // ==================== 已拒绝状态 ====================
  {id:'JS-SCJ-5-001',typeId:1,typeName:'上车茧',grade:5,collectionDate:'2024-04-15',institutionId:2,institution:'江苏纤检所',pointCount:105000,status:'rejected',remark:'数据不完整，缺少部分区域，请重新采集',defectFile:null},
  {id:'SC-HBJ-6-001',typeId:2,typeName:'黄斑茧',grade:6,collectionDate:'2024-05-20',institutionId:3,institution:'四川纤检所',pointCount:101000,status:'rejected',remark:'样照质量不符合标准，噪点过多',defectFile:null},
  // ==================== 已下架状态 ====================
  {id:'ZJ-TCYJ-3-001',typeId:3,typeName:'条柴印茧',grade:3,collectionDate:'2023-12-10',institutionId:1,institution:'浙江纤检所',pointCount:108000,status:'offline',remark:'旧版样照，已被新版本替换',defectFile:null},
  {id:'JS-PBYJ-4-001',typeId:4,typeName:'平板柴印茧',grade:4,collectionDate:'2023-11-20',institutionId:2,institution:'江苏纤检所',pointCount:106000,status:'offline',remark:'设备校准后需重新采集，暂时下架',defectFile:null}
]);

function persistSamples() { saveToStorage('samples', SAMPLES); }
// 缺陷标注已改为缺陷文件显示，不再使用HOTSPOTS数据
const HOTSPOTS = {};
// --- 时间辅助：以"现在"为基准生成相对时间，避免写死的历史日期导致状态永远变成"已结束" ---
const DAY_MS = 24 * 60 * 60 * 1000;
function fmtLocal(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function relTime(offsetMs) { return fmtLocal(Date.now() + offsetMs); }

/**
 * 考核状态由 startTime / endTime 与当前时间动态计算得出，不落库存储
 * （对应架构文档 5.4 节 exams_with_status 视图 + 决策记录 #10）。
 */
function getExamStatus(exam) {
  const now = Date.now();
  const start = new Date(exam.startTime).getTime();
  const end = new Date(exam.endTime).getTime();
  if (now < start) return 'upcoming';
  if (now < end) return 'ongoing';
  return 'finished';
}

/** 按 100 分总分与题数，生成每题分值（尽量均分，余数分给前几题，保证合计恰好 100） */
function buildScoreWeights(totalQuestions) {
  const base = Math.floor(100 / totalQuestions);
  const remainder = 100 - base * totalQuestions;
  const weights = [];
  for (let i = 0; i < totalQuestions; i++) weights.push(base + (i < remainder ? 1 : 0));
  return weights;
}

/** 根据样照编号列表构造锁定题目（考核创建/发布时即锁定，所有参与者共用同一套题） */
function buildQuestionsFromSampleIds(sampleIds) {
  const weights = buildScoreWeights(sampleIds.length);
  return sampleIds.map((sid, i) => {
    const s = SAMPLES.find(x => x.id === sid);
    return { seqNo: i + 1, sampleId: sid, correctTypeId: s ? s.typeId : null, correctGrade: s ? s.grade : null, scoreWeight: weights[i] };
  });
}

let EXAMS = loadFromStorage('exams', [
  // ==================== 进行中的考核 ====================
  {id:1,name:'2024年Q4全国蚕茧检验技能考核',institutionIds:[1,2,3],totalQuestions:5,timeLimitMinutes:15,startTime:relTime(-2*DAY_MS),endTime:relTime(5*DAY_MS),createdBy:1,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-2-001','JS-HBJ-5-001','SC-TCYJ-4-001','ZJ-PBYJ-3-001','JS-YTJ-2-001'])},
  {id:5,name:'四川纤检所11月技能考核',institutionIds:[3],totalQuestions:5,timeLimitMinutes:15,startTime:relTime(-1*DAY_MS),endTime:relTime(6*DAY_MS),createdBy:4,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['SC-SCJ-1-001','SC-HBJ-2-001','SC-TCYJ-4-001','SC-PBYJ-6-001','SC-YTJ-3-001'])},
  {id:8,name:'浙江纤检所11月业务考核',institutionIds:[1],totalQuestions:3,timeLimitMinutes:10,startTime:relTime(-3*DAY_MS),endTime:relTime(4*DAY_MS),createdBy:2,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-2-001','ZJ-HBJ-3-001','ZJ-TCYJ-1-001'])},
  {id:9,name:'江苏纤检所11月技能考核',institutionIds:[2],totalQuestions:5,timeLimitMinutes:12,startTime:relTime(-1*DAY_MS),endTime:relTime(6*DAY_MS),createdBy:3,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['JS-SCJ-3-001','JS-HBJ-1-001','JS-TCYJ-2-001','JS-PBYJ-2-001','JS-YTJ-2-001'])},
  {id:10,name:'全国纤检机构联合考核',institutionIds:[1,2,3],totalQuestions:5,timeLimitMinutes:20,startTime:relTime(-4*DAY_MS),endTime:relTime(3*DAY_MS),createdBy:1,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-1-001','JS-HBJ-5-001','SC-TCYJ-7-001','ZJ-PBYJ-3-001','SC-YTJ-3-001'])},
  // ==================== 未开始的考核（题目已锁定，尚未开考） ====================
  {id:2,name:'浙江纤检所新员工入职考核',institutionIds:[1],totalQuestions:5,timeLimitMinutes:10,startTime:relTime(5*DAY_MS),endTime:relTime(12*DAY_MS),createdBy:2,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-1-001','ZJ-HBJ-3-001','ZJ-TCYJ-1-001','ZJ-PBYJ-3-001','ZJ-YTJ-5-001'])},
  {id:6,name:'江苏纤检所年度综合考核',institutionIds:[2],totalQuestions:5,timeLimitMinutes:20,startTime:relTime(6*DAY_MS),endTime:relTime(13*DAY_MS),createdBy:3,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['JS-SCJ-3-001','JS-HBJ-1-001','JS-TCYJ-2-001','JS-PBYJ-2-001','JS-KJ-1-001'])},
  {id:11,name:'2024年度全国蚕茧检验能力考核',institutionIds:[1,2,3],totalQuestions:5,timeLimitMinutes:15,startTime:relTime(8*DAY_MS),endTime:relTime(15*DAY_MS),createdBy:1,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['SC-SCJ-1-001','ZJ-HBJ-3-001','JS-TCYJ-2-001','SC-PBYJ-6-001','ZJ-SGJ-4-001'])},
  // ==================== 已结束的考核 ====================
  {id:3,name:'2024年Q3蚕茧检验技能考核',institutionIds:[1,2,3],totalQuestions:5,timeLimitMinutes:12,startTime:relTime(-60*DAY_MS),endTime:relTime(-53*DAY_MS),createdBy:1,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-1-001','JS-HBJ-1-001','JS-TCYJ-2-001','SC-PBYJ-6-001','SC-YTJ-3-001'])},
  {id:4,name:'江苏纤检所10月内部考核',institutionIds:[2],totalQuestions:3,timeLimitMinutes:8,startTime:relTime(-90*DAY_MS),endTime:relTime(-83*DAY_MS),createdBy:3,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['JS-HBJ-1-001','JS-TCYJ-2-001','JS-YTJ-2-001'])},
  {id:7,name:'浙江纤检所Q3业务考核',institutionIds:[1],totalQuestions:3,timeLimitMinutes:10,startTime:relTime(-55*DAY_MS),endTime:relTime(-48*DAY_MS),createdBy:2,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-1-001','ZJ-HBJ-3-001','ZJ-TCYJ-1-001'])},
  {id:12,name:'四川纤检所10月业务考核',institutionIds:[3],totalQuestions:3,timeLimitMinutes:10,startTime:relTime(-70*DAY_MS),endTime:relTime(-63*DAY_MS),createdBy:4,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['SC-SCJ-1-001','SC-HBJ-2-001','SC-TCYJ-4-001'])},
  // 浙江第二个管理员创建的考核（演示"看得到但改不了"）
  {id:13,name:'浙江纤检所12月专项考核',institutionIds:[1],totalQuestions:3,timeLimitMinutes:10,startTime:relTime(3*DAY_MS),endTime:relTime(10*DAY_MS),createdBy:12,random:true,typeRatio:null,gradeRatio:null,
    questions:buildQuestionsFromSampleIds(['ZJ-SCJ-1-001','ZJ-HBJ-3-001','ZJ-KJ-4-001'])}
]);
function persistExams() { saveToStorage('exams', EXAMS); }

// 启动时清理过期软删除类别（必须放在 SAMPLES / EXAMS 都声明之后，否则 TDZ 报错）
cleanupExpiredTypes();

const ROLE_NAMES = {sysadmin:'系统管理员',admin:'机构管理员',inspector:'检验员'};
