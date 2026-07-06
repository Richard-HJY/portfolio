// ============================================================
// 全局状态 + 认证
// ============================================================
const app = document.getElementById('app');

/* ============================================================
   STATE
   ============================================================ */
let state = {currentUser:null,currentPage:'login',pageParams:{},currentExam:null,examQuestions:[],examAnswers:{},examSkipped:[],examCurrentIdx:0,examTimeLeft:0,examTimer:null,currentPractice:null,practiceQuestions:[],practiceAnswers:{},practiceSkipped:[],practiceCurrentIdx:0,practiceTimeLeft:0,practiceTimer:null,viewerAnimId:null,thumbnailCache:{}};

function getUser(){return state.currentUser}
function getExamRecords(){
  try{
    const stored=JSON.parse(localStorage.getItem('examRecords')||'[]');
    if(stored.length>0) return stored.sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
    // 返回示例数据 - 各检验员参与不同考核的记录
    const records=[
      // ==================== 考核1（2024年Q4全国考核）- 进行中，已有部分人参加 ====================
      // 浙江纤检所检验员
      {id:1001,examId:1,userId:5,score:80,correctCount:4,totalQuestions:5,usedSeconds:480,submittedAt:'2024-11-20T09:15:00.000Z',isAutoSubmit:false},  // 赵丽 - 80分
      {id:1002,examId:1,userId:6,score:60,correctCount:3,totalQuestions:5,usedSeconds:520,submittedAt:'2024-11-20T09:18:00.000Z',isAutoSubmit:false},  // 孙强 - 60分
      // 江苏纤检所检验员
      {id:1003,examId:1,userId:8,score:40,correctCount:2,totalQuestions:5,usedSeconds:900,submittedAt:'2024-11-20T09:25:00.000Z',isAutoSubmit:true},   // 吴昊 - 40分（超时自动提交）
      {id:1004,examId:1,userId:9,score:80,correctCount:4,totalQuestions:5,usedSeconds:420,submittedAt:'2024-11-20T09:14:00.000Z',isAutoSubmit:false},  // 郑雅 - 80分
      // 四川纤检所检验员
      {id:1005,examId:1,userId:10,score:60,correctCount:3,totalQuestions:5,usedSeconds:550,submittedAt:'2024-11-20T09:20:00.000Z',isAutoSubmit:false}, // 黄磊 - 60分

      // ==================== 考核3（2024年Q3全国考核）- 已结束 ====================
      // 浙江纤检所检验员
      {id:1006,examId:3,userId:5,score:100,correctCount:5,totalQuestions:5,usedSeconds:360,submittedAt:'2024-09-15T09:12:00.000Z',isAutoSubmit:false}, // 赵丽 - 100分（满分）
      {id:1007,examId:3,userId:6,score:80,correctCount:4,totalQuestions:5,usedSeconds:450,submittedAt:'2024-09-15T09:14:00.000Z',isAutoSubmit:false},  // 孙强 - 80分
      // 江苏纤检所检验员
      {id:1008,examId:3,userId:8,score:60,correctCount:3,totalQuestions:5,usedSeconds:500,submittedAt:'2024-09-15T09:16:00.000Z',isAutoSubmit:false},  // 吴昊 - 60分
      {id:1009,examId:3,userId:9,score:80,correctCount:4,totalQuestions:5,usedSeconds:480,submittedAt:'2024-09-15T09:18:00.000Z',isAutoSubmit:false},  // 郑雅 - 80分
      // 四川纤检所检验员
      {id:1010,examId:3,userId:10,score:100,correctCount:5,totalQuestions:5,usedSeconds:390,submittedAt:'2024-09-15T09:10:00.000Z',isAutoSubmit:false},// 黄磊 - 100分（满分）

      // ==================== 考核4（江苏10月内部考核）- 已结束 ====================
      {id:1011,examId:4,userId:8,score:67,correctCount:2,totalQuestions:3,usedSeconds:300,submittedAt:'2024-10-10T14:08:00.000Z',isAutoSubmit:false},  // 吴昊 - 67分
      {id:1012,examId:4,userId:9,score:100,correctCount:3,totalQuestions:3,usedSeconds:250,submittedAt:'2024-10-10T14:06:00.000Z',isAutoSubmit:false}, // 郑雅 - 100分（满分）

      // ==================== 考核7（浙江Q3业务考核）- 已结束 ====================
      {id:1013,examId:7,userId:5,score:67,correctCount:2,totalQuestions:3,usedSeconds:280,submittedAt:'2024-09-20T09:10:00.000Z',isAutoSubmit:false},  // 赵丽 - 67分
      {id:1014,examId:7,userId:6,score:100,correctCount:3,totalQuestions:3,usedSeconds:240,submittedAt:'2024-09-20T09:08:00.000Z',isAutoSubmit:false}   // 孙强 - 100分（满分）
    ];
    // 按提交时间倒序排列
    return records.sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
  }catch{return[]}
}
function saveExamRecord(r){const recs=getExamRecords();recs.push(r);localStorage.setItem('examRecords',JSON.stringify(recs))}
function getExamAnswers(){
  try{
    const stored=JSON.parse(localStorage.getItem('examAnswers')||'[]');
    if(stored.length>0) return stored;
    // 返回示例数据 - 详细答题记录
    return [
      // ==================== 考核1（Q4全国考核）====================
      // 赵丽(1001) - 80分：答对4题，第4题等级判断错误
      {recordId:1001,questionId:1,sampleId:'ZJ-SCJ-2-001',correctType:1,correctGrade:2,answeredType:1,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1001,questionId:2,sampleId:'JS-HBJ-5-001',correctType:2,correctGrade:5,answeredType:2,answeredGrade:5,isCorrect:true,scoreEarned:20},
      {recordId:1001,questionId:3,sampleId:'SC-TCYJ-4-001',correctType:3,correctGrade:4,answeredType:3,answeredGrade:4,isCorrect:true,scoreEarned:20},
      {recordId:1001,questionId:4,sampleId:'ZJ-PBYJ-3-001',correctType:4,correctGrade:3,answeredType:4,answeredGrade:4,isCorrect:false,scoreEarned:0},
      {recordId:1001,questionId:5,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:20},

      // 孙强(1002) - 60分：答对3题，第2题类型错误，第4题等级错误
      {recordId:1002,questionId:1,sampleId:'ZJ-SCJ-2-001',correctType:1,correctGrade:2,answeredType:1,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1002,questionId:2,sampleId:'JS-HBJ-5-001',correctType:2,correctGrade:5,answeredType:3,answeredGrade:5,isCorrect:false,scoreEarned:0},
      {recordId:1002,questionId:3,sampleId:'SC-TCYJ-4-001',correctType:3,correctGrade:4,answeredType:3,answeredGrade:4,isCorrect:true,scoreEarned:20},
      {recordId:1002,questionId:4,sampleId:'ZJ-PBYJ-3-001',correctType:4,correctGrade:3,answeredType:4,answeredGrade:2,isCorrect:false,scoreEarned:0},
      {recordId:1002,questionId:5,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:20},

      // 吴昊(1003) - 40分：超时自动提交，2题未答
      {recordId:1003,questionId:1,sampleId:'ZJ-SCJ-2-001',correctType:1,correctGrade:2,answeredType:1,answeredGrade:3,isCorrect:false,scoreEarned:0},
      {recordId:1003,questionId:2,sampleId:'JS-HBJ-5-001',correctType:2,correctGrade:5,answeredType:2,answeredGrade:5,isCorrect:true,scoreEarned:20},
      {recordId:1003,questionId:3,sampleId:'SC-TCYJ-4-001',correctType:3,correctGrade:4,answeredType:null,answeredGrade:null,isCorrect:false,scoreEarned:0},
      {recordId:1003,questionId:4,sampleId:'ZJ-PBYJ-3-001',correctType:4,correctGrade:3,answeredType:null,answeredGrade:null,isCorrect:false,scoreEarned:0},
      {recordId:1003,questionId:5,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:20},

      // 郑雅(1004) - 80分：答对4题，第3题等级错误
      {recordId:1004,questionId:1,sampleId:'ZJ-SCJ-2-001',correctType:1,correctGrade:2,answeredType:1,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1004,questionId:2,sampleId:'JS-HBJ-5-001',correctType:2,correctGrade:5,answeredType:2,answeredGrade:5,isCorrect:true,scoreEarned:20},
      {recordId:1004,questionId:3,sampleId:'SC-TCYJ-4-001',correctType:3,correctGrade:4,answeredType:3,answeredGrade:3,isCorrect:false,scoreEarned:0},
      {recordId:1004,questionId:4,sampleId:'ZJ-PBYJ-3-001',correctType:4,correctGrade:3,answeredType:4,answeredGrade:3,isCorrect:true,scoreEarned:20},
      {recordId:1004,questionId:5,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:20},

      // 黄磊(1005) - 60分：答对3题
      {recordId:1005,questionId:1,sampleId:'ZJ-SCJ-2-001',correctType:1,correctGrade:2,answeredType:1,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1005,questionId:2,sampleId:'JS-HBJ-5-001',correctType:2,correctGrade:5,answeredType:2,answeredGrade:4,isCorrect:false,scoreEarned:0},
      {recordId:1005,questionId:3,sampleId:'SC-TCYJ-4-001',correctType:3,correctGrade:4,answeredType:3,answeredGrade:4,isCorrect:true,scoreEarned:20},
      {recordId:1005,questionId:4,sampleId:'ZJ-PBYJ-3-001',correctType:4,correctGrade:3,answeredType:5,answeredGrade:3,isCorrect:false,scoreEarned:0},
      {recordId:1005,questionId:5,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:20},

      // ==================== 考核3（Q3全国考核）====================
      // 赵丽(1006) - 100分：全部正确
      {recordId:1006,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1006,questionId:2,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1006,questionId:3,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1006,questionId:4,sampleId:'SC-PBYJ-6-001',correctType:4,correctGrade:6,answeredType:4,answeredGrade:6,isCorrect:true,scoreEarned:20},
      {recordId:1006,questionId:5,sampleId:'SC-YTJ-3-001',correctType:5,correctGrade:3,answeredType:5,answeredGrade:3,isCorrect:true,scoreEarned:20},

      // 孙强(1007) - 80分
      {recordId:1007,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1007,questionId:2,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:2,isCorrect:false,scoreEarned:0},
      {recordId:1007,questionId:3,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1007,questionId:4,sampleId:'SC-PBYJ-6-001',correctType:4,correctGrade:6,answeredType:4,answeredGrade:6,isCorrect:true,scoreEarned:20},
      {recordId:1007,questionId:5,sampleId:'SC-YTJ-3-001',correctType:5,correctGrade:3,answeredType:5,answeredGrade:3,isCorrect:true,scoreEarned:20},

      // 吴昊(1008) - 60分
      {recordId:1008,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:2,isCorrect:false,scoreEarned:0},
      {recordId:1008,questionId:2,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1008,questionId:3,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1008,questionId:4,sampleId:'SC-PBYJ-6-001',correctType:4,correctGrade:6,answeredType:4,answeredGrade:5,isCorrect:false,scoreEarned:0},
      {recordId:1008,questionId:5,sampleId:'SC-YTJ-3-001',correctType:5,correctGrade:3,answeredType:5,answeredGrade:3,isCorrect:true,scoreEarned:20},

      // 郑雅(1009) - 80分
      {recordId:1009,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1009,questionId:2,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1009,questionId:3,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1009,questionId:4,sampleId:'SC-PBYJ-6-001',correctType:4,correctGrade:6,answeredType:4,answeredGrade:6,isCorrect:true,scoreEarned:20},
      {recordId:1009,questionId:5,sampleId:'SC-YTJ-3-001',correctType:5,correctGrade:3,answeredType:6,answeredGrade:3,isCorrect:false,scoreEarned:0},

      // 黄磊(1010) - 100分：全部正确
      {recordId:1010,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1010,questionId:2,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:20},
      {recordId:1010,questionId:3,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:20},
      {recordId:1010,questionId:4,sampleId:'SC-PBYJ-6-001',correctType:4,correctGrade:6,answeredType:4,answeredGrade:6,isCorrect:true,scoreEarned:20},
      {recordId:1010,questionId:5,sampleId:'SC-YTJ-3-001',correctType:5,correctGrade:3,answeredType:5,answeredGrade:3,isCorrect:true,scoreEarned:20},

      // ==================== 考核4（江苏10月内部考核）====================
      // 吴昊(1011) - 67分
      {recordId:1011,questionId:1,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:33},
      {recordId:1011,questionId:2,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:3,isCorrect:false,scoreEarned:0},
      {recordId:1011,questionId:3,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:34},

      // 郑雅(1012) - 100分
      {recordId:1012,questionId:1,sampleId:'JS-HBJ-1-001',correctType:2,correctGrade:1,answeredType:2,answeredGrade:1,isCorrect:true,scoreEarned:33},
      {recordId:1012,questionId:2,sampleId:'JS-TCYJ-2-001',correctType:3,correctGrade:2,answeredType:3,answeredGrade:2,isCorrect:true,scoreEarned:33},
      {recordId:1012,questionId:3,sampleId:'JS-YTJ-2-001',correctType:5,correctGrade:2,answeredType:5,answeredGrade:2,isCorrect:true,scoreEarned:34},

      // ==================== 考核7（浙江Q3业务考核）====================
      // 赵丽(1013) - 67分
      {recordId:1013,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:33},
      {recordId:1013,questionId:2,sampleId:'ZJ-HBJ-3-001',correctType:2,correctGrade:3,answeredType:2,answeredGrade:2,isCorrect:false,scoreEarned:0},
      {recordId:1013,questionId:3,sampleId:'ZJ-TCYJ-1-001',correctType:3,correctGrade:1,answeredType:3,answeredGrade:1,isCorrect:true,scoreEarned:34},

      // 孙强(1014) - 100分
      {recordId:1014,questionId:1,sampleId:'ZJ-SCJ-1-001',correctType:1,correctGrade:1,answeredType:1,answeredGrade:1,isCorrect:true,scoreEarned:33},
      {recordId:1014,questionId:2,sampleId:'ZJ-HBJ-3-001',correctType:2,correctGrade:3,answeredType:2,answeredGrade:3,isCorrect:true,scoreEarned:33},
      {recordId:1014,questionId:3,sampleId:'ZJ-TCYJ-1-001',correctType:3,correctGrade:1,answeredType:3,answeredGrade:1,isCorrect:true,scoreEarned:34}
    ];
  }catch{return[]}
}
function saveExamAnswers(a){const all=getExamAnswers();all.push(...a);localStorage.setItem('examAnswers',JSON.stringify(all))}

// ── 模拟练习记录 ──
function getPracticeSessions(){
  try{
    const stored=JSON.parse(localStorage.getItem('practiceSessions')||'[]');
    if(stored.length>0) return stored.sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
    // 示例练习记录
    return [
      {id:2001,userId:5,totalQuestions:10,timeLimitMinutes:15,score:80,correctCount:8,usedSeconds:720,submittedAt:'2024-11-22T14:30:00.000Z',isAutoSubmit:false},
      {id:2002,userId:8,totalQuestions:10,timeLimitMinutes:15,score:60,correctCount:6,usedSeconds:850,submittedAt:'2024-11-22T15:00:00.000Z',isAutoSubmit:false}
    ];
  }catch{return[]}
}
function savePracticeSession(r){
  const recs=getPracticeSessions();recs.push(r);
  localStorage.setItem('practiceSessions',JSON.stringify(recs))
}
function getPracticeSessionQuestions(sessionId){
  try{
    const stored=JSON.parse(localStorage.getItem('practiceQuestions_'+sessionId)||'[]');
    if(stored.length>0) return stored;
    return [];
  }catch{return[]}
}
function savePracticeSessionQuestions(sessionId,questions){
  localStorage.setItem('practiceQuestions_'+sessionId,JSON.stringify(questions))
}

// ============================================================
// 路由 / 导航
// ============================================================
/* ============================================================
   ROUTER
   ============================================================ */
// 保存页面滚动位置
const scrollPositions = {};

function navigate(page,params={}){
  // 保存当前页面的滚动位置（使用window滚动）
  if(state.currentPage){
    scrollPositions[state.currentPage] = window.scrollY || document.documentElement.scrollTop;
  }

  if(state.viewerAnimId){cancelAnimationFrame(state.viewerAnimId);state.viewerAnimId=null}
  if(state.defectViewer){state.defectViewer.dispose();state.defectViewer=null}
  if(state.examTimer){clearInterval(state.examTimer);state.examTimer=null}
  if(state.practiceTimer){clearInterval(state.practiceTimer);state.practiceTimer=null}
  state.currentPage=page;state.pageParams=params||{};
  render();

  // 恢复目标页面的滚动位置
  requestAnimationFrame(()=>{
    if(scrollPositions[page] !== undefined){
      window.scrollTo(0, scrollPositions[page]);
    } else {
      window.scrollTo(0, 0);
    }
  });
}

