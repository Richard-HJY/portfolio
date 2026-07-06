// ============================================================
// mock-api.js —— 演示版数据层(静态运行,无需后端)
// ============================================================
// 全局固定时间：所有"今天"判断统一基于此，不随系统时间变化
const DEMO_TODAY = new Date(2026, 5, 2, 9, 0, 0);

(function () {
  'use strict';
  const NOW = DEMO_TODAY;
  const pad = n => String(n).padStart(2, '0');
  function dayOffset(n) { const d = new Date(NOW); d.setDate(d.getDate() + n); return d; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ymdhm(d) { return ymd(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  const T = n => ymd(dayOffset(n));
  const TS = (n, h, m) => { const d = dayOffset(n); d.setHours(h, m, 0, 0); return ymdhm(d); };
  const AVATAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="20" fill="#6366f1"/><text x="60" y="72" text-anchor="middle" font-family="sans-serif" font-size="48" font-weight="bold" fill="white">Li</text></svg>');

  // ---- 简历 ----
  const _b = { name:'李明', gender:'男', birth:'1996-05-20', hometown:'江苏南京', residence:'北京', phone:'138****6688', email:'liming.pm@example.com', jobTarget:'高级产品经理', workYears:'5-10年', status:'在职-看机会', ethnicity:'汉族', politicalStatus:'中共党员', avatarBase64:AVATAR };
  const _rd = { basic:_b,
    education:[
      {id:'edu_1',school:'南京大学',major:'软件工程',eduType:'本科',degreeName:'工学学士',degree:'工学学士',startDate:'2014-09',endDate:'2018-06',gpa:'3.7/4.0',courses:'数据结构、算法设计、操作系统、计算机网络、软件工程、人机交互、数据库原理',experience:'学生会技术部部长,组织10场技术分享会;主导校园活动报名系统开发,服务2000+学生',hidden:false},
      {id:'edu_2',school:'南京大学',major:'工商管理(MBA)',eduType:'硕士研究生',degreeName:'管理学硕士',degree:'管理学硕士',startDate:'2018-09',endDate:'2021-06',gpa:'3.9/4.0',courses:'市场营销、战略管理、数据决策、消费者行为学',experience:'MBA案例大赛全国二等奖,主导商业计划书撰写',hidden:false}
    ],
    work:[
      {id:'work_1',company:'某某科技有限公司',position:'高级产品经理',startDate:'2021-04',endDate:'',intern:false,
        workContent:'负责公司核心SaaS产品的规划与迭代,覆盖需求分析、原型设计、开发推进及上线后数据跟踪。管理3人产品团队,协调设计、研发、运营多方资源。\n产品增长:主导A/B测试优化注册转化流程,将新用户次日留存率从22%提升至35%;通过简化核心操作路径,月活跃用户(MAU)增长40%。\n效率提升:重构后台订单管理系统,将运营人员单日处理订单效率提高60%,年节约人力成本约30万元。\n商业化:设计付费版本功能分层策略,上线半年内付费转化率提升8%,ARR(年度经常性收入)增加200万元。\n团队协作:建立需求优先级评估模型(RICE框架),减少无效需求30%,版本发布准时率提升至90%。',
        duties:'',achievements:'',hidden:false},
      {id:'work_2',company:'某某互动娱乐有限公司',position:'产品经理',startDate:'2018-07',endDate:'2021-02',intern:false,
        workContent:'负责社区类App的用户端产品设计,聚焦内容互动与社交功能,从0到1搭建了用户激励体系。\n用户增长:主导”每日话题”和”勋章系统”功能上线,用户日均使用时长从12分钟提升至22分钟,月发帖量增长150%。\n留存提升:通过push消息精细化运营和个性化推荐优化,将次月留存率从30%提升至45%。\n功能迭代:上线”私密圈子”功能,3个月内创建圈子数超5000个,带动日活跃用户(DAU)峰值突破50万。\n数据驱动:建立核心行为漏斗模型(点击-参与-分享),发现分享环节流失率过高,优化分享卡片设计后,分享率提升200%。',
        duties:'',achievements:'',hidden:false}
    ],
    project:[
      {id:'proj_1',name:'企业级数据分析平台',role:'产品负责人',startDate:'2023-02',endDate:'2023-12',
        description:'公司内部业务线增多,各团队数据分散在Excel和不同BI工具中,管理层难以快速获取全局视图。需搭建统一的数据分析中台。',
        responsibility:'调研销售、运营、财务等5个部门的核心指标需求,输出40页PRD,包含看板自定义、自动报表推送、权限分级等模块。设计数据可视化方案,与数据开发团队确定ETL逻辑,确保T+1数据更新。推动技术选型(采用ClickHouse+Superset),协调UI输出高保真原型,组织3轮可用性测试。上线后撰写操作手册并培训100+员工使用。',
        result:'管理决策周期缩短50%,问题定位时间从平均3天降到半天。用户覆盖率达80%,获得年度公司内部创新奖。替代原有第三方BI工具,年节省软件授权费15万元。',hidden:false},
      {id:'proj_2',name:'积分商城小程序',role:'产品经理',startDate:'2022-05',endDate:'2022-10',
        description:'为提高现有电商App用户的复购率和粘性,推出独立的小程序积分商城,用户可通过签到、消费、评论获取积分,兑换优惠券或实物商品。',
        responsibility:'完成竞品分析(对比拼多多、淘金币、肯德基),规划积分获取和消耗闭环,设计12种任务类型。输出原型和交互说明,包括签到日历、任务中心、商品兑换页、积分过期提醒。与技术团队制定MVP版本范围,砍掉非核心的积分转赠功能以确保2个月内上线。上线后通过埋点追踪,发现兑换率最高的商品为5元无门槛券,后续重点优化此类库存。',
        result:'上线3个月,小程序累计用户达15万,积分任务完成率平均每天65%。参与积分活动的用户月均订单数比普通用户高2.3倍,复购率提升28%。项目ROI(投入产出比)测算为1:4,获得公司季度创新奖提名。',hidden:false}
    ],
    other:[
      {id:'sk_1',type:'skill',title:'Axure',date:'',hidden:false},
      {id:'sk_2',type:'skill',title:'SQL',date:'',hidden:false},
      {id:'sk_3',type:'skill',title:'数据分析',date:'',hidden:false},
      {id:'sk_4',type:'skill',title:'Figma',date:'',hidden:false},
      {id:'sk_5',type:'skill',title:'Python',date:'',hidden:false},
      {id:'ct_1',type:'cert',title:'NPDP产品经理认证',date:'2022-11',hidden:false},
      {id:'ct_2',type:'cert',title:'英语CET-6',date:'2016-12',hidden:false}
    ]
  };
  const onlineResumes=[{id:'online_1',name:'产品经理·通用版',lastModified:T(-3),data:JSON.parse(JSON.stringify(_rd))}];
  const customResumes=[{id:'cust_1',name:'产品经理·大厂版',type:'custom',source:'源自在线简历',createdAt:T(-10),data:JSON.parse(JSON.stringify(_rd))}];

  // ---- 投递:每阶段1条日程(准备)+1条跟进(复盘) ----
  // 时间线逻辑: 投递→收到通知(简历初筛跟进)→准备(日程)→面试/笔试→复盘(跟进)→进入下一阶段
  const deliveries = [
    // ==== 字节跳动:当前二面,初筛→笔试→一面→二面 ====
    { id:'del_1', company:'字节跳动', jobTitle:'高级产品经理', postDate:T(-10), location:'北京·朝阳', channel:'BOSS直聘', stage:'二面', status:'进行中', expectedSalary:'35-50K', resumeName:'产品经理·大厂版', url:'https://jobs.bytedance.com', tags:['大厂','急聘'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-9),log:''},{from:'简历初筛',to:'笔试',time:T(-7),log:''},{from:'笔试',to:'一面',time:T(-5),log:''},{from:'一面',to:'二面',time:T(-3),log:''}],
      followups:[
        {time:TS(-9,10,0),text:'HR查看简历,约笔试',stage:'简历初筛'},
        {time:TS(-5,18,0),text:'笔试完成,数据分析题发挥正常,产品设计题用AARRR框架拆解了增长策略',stage:'笔试'},
        {time:TS(-3,18,0),text:'一面完成,面试官是产品总监。聊了推荐系统项目和数据驱动决策能力,反馈不错,约二面',stage:'一面'},
        {time:TS(-1,10,0),text:'二面约在明天下午3点,面试官是部门VP',stage:'二面'},
      ], lastFollowupDate:T(-1),
    },
    // ==== 腾讯:当前一面,初筛→笔试→一面 ====
    { id:'del_2', company:'腾讯', jobTitle:'产品经理(社交)', postDate:T(-6), location:'深圳·南山', channel:'官网投递', stage:'一面', status:'进行中', expectedSalary:'30-45K', resumeName:'产品经理·大厂版', url:'', tags:['大厂'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-5),log:''},{from:'简历初筛',to:'笔试',time:T(-4),log:''},{from:'笔试',to:'一面',time:T(-2),log:''}],
      followups:[
        {time:TS(-5,10,0),text:'简历已查看,进入筛选流程',stage:'简历初筛'},
        {time:TS(-2,18,0),text:'笔试完成,社交场景题和数据分析题都答得不错',stage:'笔试'},
        {time:TS(0,16,0),text:'HR电话约明天一面,视频面试30分钟',stage:'一面'},
      ], lastFollowupDate:T(0),
    },
    // ==== 美团:当前笔试,初筛→笔试 ====
    { id:'del_3', company:'美团', jobTitle:'数据产品经理', postDate:T(-4), location:'北京·望京', channel:'猎聘', stage:'笔试', status:'进行中', expectedSalary:'28-40K', resumeName:'产品经理·通用版', url:'', tags:['数据方向'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-3),log:''},{from:'简历初筛',to:'笔试',time:T(-1),log:''}],
      followups:[
        {time:TS(-3,10,0),text:'简历已送达,进入评估',stage:'简历初筛'},
        {time:TS(-1,11,0),text:'收到笔试通知,明天上午10点开始,限时2小时',stage:'笔试'},
      ], lastFollowupDate:T(-1),
    },
    // PLACEHOLDER_MORE
    // ==== 滴滴:当前Offer,初筛→笔试→一面→二面→三面→Offer ====
    { id:'del_4', company:'滴滴', jobTitle:'出行产品经理', postDate:T(-18), location:'北京·海淀', channel:'BOSS直聘', stage:'offer', status:'已Offer', expectedSalary:'30-42K', resumeName:'产品经理·大厂版', url:'', tags:['Offer'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-17),log:''},{from:'简历初筛',to:'笔试',time:T(-15),log:''},{from:'笔试',to:'一面',time:T(-13),log:''},{from:'一面',to:'二面',time:T(-10),log:''},{from:'二面',to:'三面',time:T(-7),log:''},{from:'三面',to:'offer',time:T(-3),log:''}],
      followups:[
        {time:TS(-17,10,0),text:'简历通过初筛,约笔试',stage:'简历初筛'},
        {time:TS(-13,18,0),text:'笔试完成,数据分析和产品设计题都答得不错',stage:'笔试'},
        {time:TS(-8,18,0),text:'一面完成,面试官是产品VP。聊了出行产品理解和数据分析能力,约二面',stage:'一面'},
        {time:TS(-4,18,0),text:'二面完成,聊了竞品分析和增长策略,约三面(HR面)',stage:'二面'},
        {time:TS(-1,11,0),text:'三面完成,HR谈了薪资结构和福利',stage:'三面'},
        {time:TS(0,14,0),text:'收到口头Offer,32K×15,等正式offer letter',stage:'offer'},
      ], lastFollowupDate:T(0),
    },
    // ==== 网易:当前三面,初筛→笔试→一面→二面→三面 ====
    { id:'del_5', company:'网易', jobTitle:'游戏数值策划', postDate:T(-8), location:'杭州·滨江', channel:'猎聘', stage:'三面', status:'进行中', expectedSalary:'30-40K', resumeName:'产品经理·通用版', url:'', tags:['游戏'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-7),log:''},{from:'简历初筛',to:'笔试',time:T(-5),log:''},{from:'笔试',to:'一面',time:T(-4),log:''},{from:'一面',to:'二面',time:T(-2),log:''},{from:'二面',to:'三面',time:T(0),log:''}],
      followups:[
        {time:TS(-7,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-4,18,0),text:'笔试完成,数值平衡题和游戏经济系统分析题都答得不错',stage:'笔试'},
        {time:TS(-2,18,0),text:'一面完成,面试官是数值策划组长。聊了游戏经历和数值设计思路,约二面',stage:'一面'},
        {time:TS(0,18,0),text:'二面完成,部门主管认可产品思维。约三面(总监面),明天下午7点线下',stage:'二面'},
      ], lastFollowupDate:T(0),
    },
    // ==== 京东:当前二面,初筛→笔试→一面→二面 ====
    { id:'del_6', company:'京东', jobTitle:'供应链产品', postDate:T(-7), location:'北京·亦庄', channel:'官网投递', stage:'二面', status:'进行中', expectedSalary:'30-44K', resumeName:'产品经理·通用版', url:'', tags:[],
      history:[{from:'简历投递',to:'简历初筛',time:T(-6),log:''},{from:'简历初筛',to:'笔试',time:T(-4),log:''},{from:'笔试',to:'一面',time:T(-3),log:''},{from:'一面',to:'二面',time:T(-1),log:''}],
      followups:[
        {time:TS(-6,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-3,18,0),text:'笔试完成,供应链场景分析和数据看板设计题答得不错',stage:'笔试'},
        {time:TS(-1,18,0),text:'一面完成,面试官对数据看板项目很感兴趣。HR约二面',stage:'一面'},
      ], lastFollowupDate:T(-1),
    },
    // ==== 快手:当前一面,初筛→笔试→一面 ====
    { id:'del_7', company:'快手', jobTitle:'电商产品经理', postDate:T(-9), location:'北京·朝阳', channel:'猎聘', stage:'一面', status:'进行中', expectedSalary:'28-40K', resumeName:'产品经理·通用版', url:'', tags:['电商'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-8),log:''},{from:'简历初筛',to:'笔试',time:T(-6),log:''},{from:'笔试',to:'一面',time:T(-4),log:''}],
      followups:[
        {time:TS(-8,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-4,18,0),text:'笔试完成,电商交易链路和直播电商分析题答得不错',stage:'笔试'},
        {time:TS(-2,10,0),text:'约一面,后天下午2点,面试官是电商产品负责人',stage:'一面'},
      ], lastFollowupDate:T(-2),
    },
    // PLACEHOLDER_MORE2
    // ==== 小红书:当前简历初筛 ====
    { id:'del_8', company:'小红书', jobTitle:'用户增长产品', postDate:T(-3), location:'上海·徐汇', channel:'BOSS直聘', stage:'简历初筛', status:'进行中', expectedSalary:'30-42K', resumeName:'产品经理·大厂版', url:'', tags:['增长'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-3),log:''}],
      followups:[{time:TS(-3,20,0),text:'BOSS直聘投递,等待筛选',stage:'简历初筛'}],
      lastFollowupDate:T(-3),
    },
    // ==== B站:当前简历初筛 ====
    { id:'del_9', company:'B站', jobTitle:'内容生态产品', postDate:T(-11), location:'上海·杨浦', channel:'内推', stage:'简历初筛', status:'进行中', expectedSalary:'28-38K', resumeName:'产品经理·通用版', url:'', tags:['内推','内容'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-10),log:''}],
      followups:[{time:TS(-10,15,0),text:'朋友内推,简历已提交,等通知',stage:'简历初筛'}],
      lastFollowupDate:T(-10),
    },
    // ==== 阿里巴巴:当前简历初筛 ====
    { id:'del_10', company:'阿里巴巴', jobTitle:'商家产品经理', postDate:T(-20), location:'杭州·余杭', channel:'官网投递', stage:'简历初筛', status:'进行中', expectedSalary:'32-46K', resumeName:'产品经理·大厂版', url:'', tags:['大厂'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-19),log:''}],
      followups:[{time:TS(-19,9,30),text:'官网投递,等待筛选',stage:'简历初筛'}],
      lastFollowupDate:T(-19),
    },
    // ==== SHEIN:当前简历初筛 ====
    { id:'del_11', company:'SHEIN', jobTitle:'跨境电商产品', postDate:T(-6), location:'广州·番禺', channel:'BOSS直聘', stage:'简历初筛', status:'进行中', expectedSalary:'28-40K', resumeName:'产品经理·通用版', url:'', tags:['跨境'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-5),log:''}],
      followups:[{time:TS(-5,21,0),text:'BOSS直聘投递,等待筛选',stage:'简历初筛'}],
      lastFollowupDate:T(-5),
    },
    // ==== 拼多多:已拒绝,初筛→笔试→一面→已拒绝 ====
    { id:'del_12', company:'拼多多', jobTitle:'营销产品经理', postDate:T(-15), location:'上海·长宁', channel:'BOSS直聘', stage:'已拒绝', status:'已拒绝', expectedSalary:'30-42K', resumeName:'产品经理·通用版', url:'', tags:[],
      history:[{from:'简历投递',to:'简历初筛',time:T(-14),log:''},{from:'简历初筛',to:'笔试',time:T(-12),log:''},{from:'笔试',to:'一面',time:T(-10),log:''},{from:'一面',to:'已拒绝',time:T(-8),log:''}],
      followups:[
        {time:TS(-14,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-10,18,0),text:'笔试完成,营销策划和增长策略题答得不错',stage:'笔试'},
        {time:TS(-8,16,0),text:'一面完成,面试官反馈经验方向不完全匹配',stage:'一面'},
      ], lastFollowupDate:T(-8),
    },
    // ==== 蔚来:已淘汰,初筛→已淘汰 ====
    { id:'del_13', company:'蔚来', jobTitle:'车联交互产品', postDate:T(-12), location:'上海·嘉定', channel:'猎聘', stage:'已淘汰', status:'已淘汰', expectedSalary:'28-38K', resumeName:'产品经理·通用版', url:'', tags:['新能源'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-11),log:''},{from:'简历初筛',to:'已淘汰',time:T(-9),log:''}],
      followups:[
        {time:TS(-11,10,0),text:'简历已送达,等待筛选',stage:'简历初筛'},
        {time:TS(-9,9,0),text:'简历筛选未通过,岗位要求有汽车行业经验',stage:'已淘汰'},
      ], lastFollowupDate:T(-9),
    },
    // ==== 理想汽车:当前笔试,初筛→笔试 ====
    { id:'del_14', company:'理想汽车', jobTitle:'智能座舱产品', postDate:T(-5), location:'北京·顺义', channel:'内推', stage:'笔试', status:'进行中', expectedSalary:'30-42K', resumeName:'产品经理·通用版', url:'', tags:['内推','新能源'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-4),log:''},{from:'简历初筛',to:'笔试',time:T(-2),log:''}],
      followups:[
        {time:TS(-4,15,0),text:'朋友内推,简历直达用人部门',stage:'简历初筛'},
        {time:TS(-2,13,0),text:'收到笔试通知,3天内完成',stage:'笔试'},
      ], lastFollowupDate:T(-2),
    },
    // ==== 小红书:已接受,初筛→笔试→一面→二面→offer→已接受 ====
    { id:'del_15', company:'小红书', jobTitle:'用户增长产品', postDate:T(-14), location:'上海·徐汇', channel:'BOSS直聘', stage:'已接受', status:'已接受', expectedSalary:'30-42K', resumeName:'产品经理·大厂版', url:'', tags:['已入职','增长'],
      history:[{from:'简历投递',to:'简历初筛',time:T(-13),log:''},{from:'简历初筛',to:'笔试',time:T(-11),log:''},{from:'笔试',to:'一面',time:T(-9),log:''},{from:'一面',to:'二面',time:T(-7),log:''},{from:'二面',to:'offer',time:T(-4),log:''},{from:'offer',to:'已接受',time:T(-2),log:''}],
      followups:[
        {time:TS(-13,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-9,18,0),text:'笔试完成,增长策略分析题答得不错',stage:'笔试'},
        {time:TS(-7,18,0),text:'一面完成,面试官是增长负责人。聊了AARRR模型和增长实验设计,反馈不错',stage:'一面'},
        {time:TS(-4,18,0),text:'二面完成,聊了用户分群和push策略。HR约offer沟通',stage:'二面'},
        {time:TS(-2,14,0),text:'收到正式Offer,30K×14,签字费1万',stage:'offer'},
        {time:TS(0,10,0),text:'接受Offer,下周一入职',stage:'已接受'},
      ], lastFollowupDate:T(0),
    },
    // ==== 美团:已拒绝(收到offer后拒了),初筛→笔试→一面→二面→offer→已拒绝 ====
    { id:'del_16', company:'美团', jobTitle:'数据产品经理', postDate:T(-16), location:'北京·望京', channel:'猎聘', stage:'已拒绝', status:'已拒绝', expectedSalary:'28-40K', resumeName:'产品经理·通用版', url:'', tags:[],
      history:[{from:'简历投递',to:'简历初筛',time:T(-15),log:''},{from:'简历初筛',to:'笔试',time:T(-13),log:''},{from:'笔试',to:'一面',time:T(-11),log:''},{from:'一面',to:'二面',time:T(-9),log:''},{from:'二面',to:'offer',time:T(-6),log:''},{from:'offer',to:'已拒绝',time:T(-4),log:''}],
      followups:[
        {time:TS(-15,10,0),text:'简历通过,约笔试',stage:'简历初筛'},
        {time:TS(-11,18,0),text:'笔试完成,数据分析和产品设计题都答得不错',stage:'笔试'},
        {time:TS(-9,18,0),text:'一面完成,面试官是数据产品负责人。聊了数据看板和埋点方案',stage:'一面'},
        {time:TS(-6,18,0),text:'二面完成,HR约offer沟通',stage:'二面'},
        {time:TS(-4,14,0),text:'收到正式Offer,28K×14,综合考虑后决定拒绝',stage:'offer'},
      ], lastFollowupDate:T(-4),
    },
  ];

  // ---- 日程事件:每阶段1条准备日程 ----
  function evDate(n) { return dayOffset(n).toISOString(); }
  const calendarEvents = [
    // del_1 字节跳动
    {id:'e1',title:'字节跳动·笔试',type:'笔试',date:evDate(-6),startTime:'20:00',endTime:'21:00',deliveryId:'del_1',company:'字节跳动',job:'高级产品经理',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习AARRR/RFM模型,刷2-3道SQL题,准备产品设计框架',completed:true,cancelled:false},
    {id:'e2',title:'字节跳动·一面',type:'一面',date:evDate(-4),startTime:'20:00',endTime:'21:00',deliveryId:'del_1',company:'字节跳动',job:'高级产品经理',stageAtCreation:'一面',isOffline:false,location:'https://meeting.feishu.cn/s/abc',reminder:30,notes:'准备推荐系统项目复盘,梳理数据指标体系。面试官是产品总监',completed:true,cancelled:false},
    {id:'e3',title:'字节跳动·二面',type:'二面',date:evDate(0),startTime:'20:00',endTime:'21:00',deliveryId:'del_1',company:'字节跳动',job:'高级产品经理',stageAtCreation:'二面',isOffline:false,location:'https://meeting.feishu.cn/s/b2m',reminder:30,notes:'准备增长策略案例和用户分层方法论。面试官是部门VP',completed:false,cancelled:false},
    // del_2 腾讯
    {id:'e4',title:'腾讯·笔试',type:'笔试',date:evDate(-3),startTime:'20:00',endTime:'21:00',deliveryId:'del_2',company:'腾讯',job:'产品经理(社交)',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习社交产品方法论,准备微信/抖音竞品分析框架',completed:true,cancelled:false},
    {id:'e5',title:'腾讯·一面',type:'一面',date:evDate(1),startTime:'14:00',endTime:'15:00',deliveryId:'del_2',company:'腾讯',job:'产品经理(社交)',stageAtCreation:'一面',isOffline:false,location:'https://meeting.tencent.com/dm/xxx',reminder:30,notes:'准备社交产品方法论,梳理微信/抖音竞品分析',completed:false,cancelled:false},
    // del_3 美团
    {id:'e6',title:'美团·笔试',type:'笔试',date:evDate(3),startTime:'10:00',endTime:'11:30',deliveryId:'del_3',company:'美团',job:'数据产品经理',stageAtCreation:'笔试',isOffline:false,location:'https://exam.meituan.com/p/xyz',reminder:60,notes:'数据分析+产品sense题,限时2小时',completed:false,cancelled:false},
    // del_4 滴滴
    {id:'e7',title:'滴滴·笔试',type:'笔试',date:evDate(-14),startTime:'20:00',endTime:'21:00',deliveryId:'del_4',company:'滴滴',job:'出行产品经理',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习出行产品竞品分析,准备数据分析框架',completed:true,cancelled:false},
    {id:'e8',title:'滴滴·一面',type:'一面',date:evDate(-12),startTime:'20:00',endTime:'21:00',deliveryId:'del_4',company:'滴滴',job:'出行产品经理',stageAtCreation:'一面',isOffline:false,location:'https://meeting.didi.com/xxx',reminder:30,notes:'准备出行产品理解,梳理数据分析能力案例',completed:true,cancelled:false},
    {id:'e9',title:'滴滴·二面',type:'二面',date:evDate(-9),startTime:'20:00',endTime:'21:00',deliveryId:'del_4',company:'滴滴',job:'出行产品经理',stageAtCreation:'二面',isOffline:false,location:'https://meeting.didi.com/yyy',reminder:30,notes:'准备竞品分析和增长策略案例',completed:true,cancelled:false},
    {id:'e10',title:'滴滴·三面',type:'三面',date:evDate(-6),startTime:'20:00',endTime:'21:00',deliveryId:'del_4',company:'滴滴',job:'出行产品经理',stageAtCreation:'三面',isOffline:false,location:'https://meeting.didi.com/zzz',reminder:30,notes:'准备HR面,梳理薪资谈判策略',completed:true,cancelled:false},
    {id:'e11',title:'滴滴·Offer沟通',type:'Offer',date:evDate(10),startTime:'11:00',endTime:'11:30',deliveryId:'del_4',company:'滴滴',job:'出行产品经理',stageAtCreation:'offer',isOffline:false,location:'https://meeting.didi.com/offer',reminder:15,notes:'确认薪资结构(32K×15)+签字费+股票,沟通入职时间',completed:false,cancelled:false},
    // del_5 网易
    {id:'e12',title:'网易·笔试',type:'笔试',date:evDate(-5),startTime:'20:00',endTime:'21:00',deliveryId:'del_5',company:'网易',job:'游戏数值策划',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习游戏数值设计方法论,准备经济系统案例',completed:true,cancelled:false},
    {id:'e13',title:'网易·一面',type:'一面',date:evDate(-3),startTime:'20:00',endTime:'21:00',deliveryId:'del_5',company:'网易',job:'游戏数值策划',stageAtCreation:'一面',isOffline:false,location:'https://meeting.netease.com/xxx',reminder:30,notes:'准备游戏经历和数值设计思路案例',completed:true,cancelled:false},
    {id:'e14',title:'网易·二面',type:'二面',date:evDate(-1),startTime:'20:00',endTime:'21:00',deliveryId:'del_5',company:'网易',job:'游戏数值策划',stageAtCreation:'二面',isOffline:false,location:'https://meeting.netease.com/yyy',reminder:30,notes:'准备产品思维框架,梳理游戏行业趋势',completed:true,cancelled:false},
    {id:'e15',title:'网易·三面',type:'三面',date:evDate(2),startTime:'17:00',endTime:'18:00',deliveryId:'del_5',company:'网易',job:'游戏数值策划',stageAtCreation:'三面',isOffline:true,location:'杭州市滨江区网易大厦B座12F',reminder:60,notes:'准备数值模型设计思路,CEO面准备3个反问问题',completed:false,cancelled:false},
    // del_6 京东
    {id:'e16',title:'京东·笔试',type:'笔试',date:evDate(-4),startTime:'20:00',endTime:'21:00',deliveryId:'del_6',company:'京东',job:'供应链产品',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习供应链产品方法论,准备物流竞品分析',completed:true,cancelled:false},
    {id:'e17',title:'京东·一面',type:'一面',date:evDate(-2),startTime:'20:00',endTime:'21:00',deliveryId:'del_6',company:'京东',job:'供应链产品',stageAtCreation:'一面',isOffline:false,location:'https://meeting.jd.com/xxx',reminder:30,notes:'准备供应链产品案例,梳理数据看板项目细节',completed:true,cancelled:false},
    {id:'e18',title:'京东·二面',type:'二面',date:evDate(6),startTime:'13:00',endTime:'14:00',deliveryId:'del_6',company:'京东',job:'供应链产品',stageAtCreation:'二面',isOffline:false,location:'https://meeting.jd.com/room/888',reminder:30,notes:'准备供应链深度案例,梳理京东物流竞品分析',completed:false,cancelled:false},
    // del_7 快手
    {id:'e19',title:'快手·笔试',type:'笔试',date:evDate(-5),startTime:'20:00',endTime:'21:00',deliveryId:'del_7',company:'快手',job:'电商产品经理',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习电商交易链路,准备直播电商竞品分析',completed:true,cancelled:false},
    {id:'e20',title:'快手·一面',type:'一面',date:evDate(4),startTime:'13:00',endTime:'14:00',deliveryId:'del_7',company:'快手',job:'电商产品经理',stageAtCreation:'一面',isOffline:false,location:'https://meeting.kuaishou.com/xxx',reminder:30,notes:'准备电商交易链路案例,梳理直播电商竞品分析',completed:false,cancelled:false},
    // del_12 拼多多
    {id:'e21',title:'拼多多·笔试',type:'笔试',date:evDate(-11),startTime:'20:00',endTime:'21:00',deliveryId:'del_12',company:'拼多多',job:'营销产品经理',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习营销场景分析,准备增长策略框架',completed:true,cancelled:false},
    {id:'e22',title:'拼多多·一面',type:'一面',date:evDate(-9),startTime:'20:00',endTime:'21:00',deliveryId:'del_12',company:'拼多多',job:'营销产品经理',stageAtCreation:'一面',isOffline:false,location:'https://meeting.pinduoduo.com/xxx',reminder:30,notes:'准备营销场景案例,梳理用户增长经验',completed:true,cancelled:false},
    // del_14 理想汽车
    {id:'e23',title:'理想汽车·笔试',type:'笔试',date:evDate(5),startTime:'20:00',endTime:'21:00',deliveryId:'del_14',company:'理想汽车',job:'智能座舱产品',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'准备智能座舱场景设计,梳理蔚来/小鹏座舱竞品分析',completed:false,cancelled:false},
    // del_15 小红书:已接受
    {id:'e24',title:'小红书·笔试',type:'笔试',date:evDate(-11),startTime:'20:00',endTime:'21:00',deliveryId:'del_15',company:'小红书',job:'用户增长产品',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习增长模型(AARRR/北极星指标),准备数据分析框架',completed:true,cancelled:false},
    {id:'e25',title:'小红书·一面',type:'一面',date:evDate(-8),startTime:'20:00',endTime:'21:00',deliveryId:'del_15',company:'小红书',job:'用户增长产品',stageAtCreation:'一面',isOffline:false,location:'https://meeting.xiaohongshu.com/xxx',reminder:30,notes:'准备AARRR模型案例和增长实验设计',completed:true,cancelled:false},
    {id:'e26',title:'小红书·二面',type:'二面',date:evDate(-6),startTime:'20:00',endTime:'21:00',deliveryId:'del_15',company:'小红书',job:'用户增长产品',stageAtCreation:'二面',isOffline:false,location:'https://meeting.xiaohongshu.com/yyy',reminder:30,notes:'准备用户分群和push策略案例',completed:true,cancelled:false},
    {id:'e27',title:'小红书·Offer沟通',type:'Offer',date:evDate(-3),startTime:'10:00',endTime:'10:30',deliveryId:'del_15',company:'小红书',job:'用户增长产品',stageAtCreation:'offer',isOffline:false,location:'https://meeting.xiaohongshu.com/offer',reminder:15,notes:'确认薪资结构(30K×14)+签字费+入职时间',completed:true,cancelled:false},
    // del_16 美团:已拒绝
    {id:'e28',title:'美团·笔试',type:'笔试',date:evDate(-13),startTime:'20:00',endTime:'21:00',deliveryId:'del_16',company:'美团',job:'数据产品经理',stageAtCreation:'笔试',isOffline:false,location:'',reminder:60,notes:'复习数据分析方法论,准备产品设计框架',completed:true,cancelled:false},
    {id:'e29',title:'美团·一面',type:'一面',date:evDate(-11),startTime:'20:00',endTime:'21:00',deliveryId:'del_16',company:'美团',job:'数据产品经理',stageAtCreation:'一面',isOffline:false,location:'https://meeting.meituan.com/xxx',reminder:30,notes:'准备数据看板和埋点方案案例',completed:true,cancelled:false},
    {id:'e30',title:'美团·二面',type:'二面',date:evDate(-8),startTime:'20:00',endTime:'21:00',deliveryId:'del_16',company:'美团',job:'数据产品经理',stageAtCreation:'二面',isOffline:false,location:'https://meeting.meituan.com/yyy',reminder:30,notes:'准备数据产品方法论和商业化案例',completed:true,cancelled:false},
    {id:'e31',title:'美团·Offer沟通',type:'Offer',date:evDate(-5),startTime:'14:00',endTime:'14:30',deliveryId:'del_16',company:'美团',job:'数据产品经理',stageAtCreation:'offer',isOffline:false,location:'https://meeting.meituan.com/offer',reminder:15,notes:'确认薪资结构(28K×14)+签字费,综合考虑后拒绝',completed:true,cancelled:false},
  ];

  // PLACEHOLDER_AI
  const aiConfig = { baseUrl:'https://api.deepseek.com/v1', model:'deepseek-chat', hasKey:true };
  function mockAiComplete(reqBody) {
    let blocks = [];
    try { const c = reqBody.messages[1].content; blocks = c.split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch(e) {}
    console.log('[mock-ai] blocks:', blocks.length, blocks.map(b=>b.id+'_'+b.field));
    const AIMAP = {
      'work_1_workContent': {
        optimized: '负责核心SaaS产品的全生命周期管理,涵盖用户调研、需求优先级排序、版本迭代及商业化策略制定。带领3人产品团队,协同设计、研发、运营完成月度版本交付。\n设计注册流程A/B实验(简化手机号验证+社交授权登录),新用户次日留存率从22%提升至35%,MAU连续三季度增长40%。\n重构订单管理后台,引入批量操作与自动化对账功能,运营单人日处理订单量提升60%,年节省人力成本约30万元。\n制定免费/付费版本功能切分策略(高级报表+API调用),上线半年内付费转化率提高8%,ARR增加200万元。\n推行RICE(覆盖面、影响力、信心、工作量)需求评估模型,减少低优先级需求30%,版本延期率从25%降至10%。',
        changes: [
          {original_fragment:'负责公司核心SaaS产品的规划与迭代,覆盖需求分析、原型设计、开发推进及上线后数据跟踪。管理3人产品团队,协调设计、研发、运营多方资源。',optimized_fragment:'负责核心SaaS产品的全生命周期管理,涵盖用户调研、需求优先级排序、版本迭代及商业化策略制定。带领3人产品团队,协同设计、研发、运营完成月度版本交付。',reason:'换强动词+补充全生命周期'},
          {original_fragment:'产品增长:主导A/B测试优化注册转化流程,将新用户次日留存率从22%提升至35%;通过简化核心操作路径,月活跃用户(MAU)增长40%。',optimized_fragment:'设计注册流程A/B实验(简化手机号验证+社交授权登录),新用户次日留存率从22%提升至35%,MAU连续三季度增长40%。',reason:'补充A/B实验具体方案'},
          {original_fragment:'效率提升:重构后台订单管理系统,将运营人员单日处理订单效率提高60%,年节约人力成本约30万元。',optimized_fragment:'重构订单管理后台,引入批量操作与自动化对账功能,运营单人日处理订单量提升60%,年节省人力成本约30万元。',reason:'补充自动化对账细节'},
          {original_fragment:'商业化:设计付费版本功能分层策略,上线半年内付费转化率提升8%,ARR(年度经常性收入)增加200万元。',optimized_fragment:'制定免费/付费版本功能切分策略(高级报表+API调用),上线半年内付费转化率提高8%,ARR增加200万元。',reason:'补充具体功能切分内容'},
          {original_fragment:'团队协作:建立需求优先级评估模型(RICE框架),减少无效需求30%,版本发布准时率提升至90%。',optimized_fragment:'推行RICE(覆盖面、影响力、信心、工作量)需求评估模型,减少低优先级需求30%,版本延期率从25%降至10%。',reason:'补充RICE中文释义+反向指标'},
        ]
      },
      'work_2_workContent': {
        optimized: '负责社区类App的用户端功能设计,聚焦内容互动与社交关系链搭建,从0到1设计用户成长体系及推送策略。\n主导"每日话题"和"等级勋章"功能,用户日均使用时长从12分钟升至22分钟,月发帖量增长150%。\n基于用户分群的push策略(沉默用户发福利+活跃用户推挑战),次月留存率由30%提升至45%。\n上线"私密兴趣圈子",支持群聊+动态,3个月内自发创建5000+圈子,DAU峰值突破50万。\n建立"点击-参与-分享"漏斗模型,发现分享环节流失率高达70%,优化分享卡片设计后分享率提升200%。',
        changes: [
          {original_fragment:'负责社区类App的用户端产品设计,聚焦内容互动与社交功能,从0到1搭建了用户激励体系。',optimized_fragment:'负责社区类App的用户端功能设计,聚焦内容互动与社交关系链搭建,从0到1设计用户成长体系及推送策略。',reason:'换强动词+补充推送策略'},
          {original_fragment:'用户增长:主导"每日话题"和"勋章系统"功能上线,用户日均使用时长从12分钟提升至22分钟,月发帖量增长150%。',optimized_fragment:'主导"每日话题"和"等级勋章"功能,用户日均使用时长从12分钟升至22分钟,月发帖量增长150%。',reason:'精简+改名等级勋章'},
          {original_fragment:'留存提升:通过push消息精细化运营和个性化推荐优化,将次月留存率从30%提升至45%。',optimized_fragment:'基于用户分群的push策略(沉默用户发福利+活跃用户推挑战),次月留存率由30%提升至45%。',reason:'补充分群策略细节'},
          {original_fragment:'功能迭代:上线"私密圈子"功能,3个月内创建圈子数超5000个,带动日活跃用户(DAU)峰值突破50万。',optimized_fragment:'上线"私密兴趣圈子",支持群聊+动态,3个月内自发创建5000+圈子,DAU峰值突破50万。',reason:'补充群聊+动态功能'},
          {original_fragment:'数据驱动:建立核心行为漏斗模型(点击-参与-分享),发现分享环节流失率过高,优化分享卡片设计后,分享率提升200%。',optimized_fragment:'建立"点击-参与-分享"漏斗模型,发现分享环节流失率高达70%,优化分享卡片设计后分享率提升200%。',reason:'补充具体流失率数据'},
        ]
      },
      'proj_1_description': {
        optimized: '公司5条业务线数据分散于Excel及不同BI工具,管理层周报需3天手工汇总。亟需统一数据中台,实现全局监控与自助分析。',
        changes: [{original_fragment:'公司内部业务线增多,各团队数据分散在Excel和不同BI工具中,管理层难以快速获取全局视图。需搭建统一的数据分析中台。',optimized_fragment:'公司5条业务线数据分散于Excel及不同BI工具,管理层周报需3天手工汇总。亟需统一数据中台,实现全局监控与自助分析。',reason:'补充具体业务线数量+痛点量化'}]
      },
      'proj_1_responsibility': {
        optimized: '访谈销售、运营、财务等5部门10位核心用户,输出40页PRD(含自定义看板、自动邮件报表、行级权限)。\n设计指标口径文档,与数据团队确认ETL逻辑(ODS→DWD→ADS),保障T+1数据更新及历史回溯。\n推动技术选型(ClickHouse + Superset),组织3轮可用性测试,优化筛选器交互和图表加载速度。\n上线后撰写图文+视频操作手册,组织4场培训,覆盖100+员工。',
        changes: [
          {original_fragment:'调研销售、运营、财务等5个部门的核心指标需求,输出40页PRD,包含看板自定义、自动报表推送、权限分级等模块。',optimized_fragment:'访谈销售、运营、财务等5部门10位核心用户,输出40页PRD(含自定义看板、自动邮件报表、行级权限)。',reason:'补充访谈人数+具体模块名'},
          {original_fragment:'设计数据可视化方案,与数据开发团队确定ETL逻辑,确保T+1数据更新。',optimized_fragment:'设计指标口径文档,与数据团队确认ETL逻辑(ODS→DWD→ADS),保障T+1数据更新及历史回溯。',reason:'补充ETL分层+历史回溯'},
          {original_fragment:'推动技术选型(采用ClickHouse + Superset),协调UI输出高保真原型,组织3轮可用性测试。',optimized_fragment:'推动技术选型(ClickHouse + Superset),组织3轮可用性测试,优化筛选器交互和图表加载速度。',reason:'补充优化细节'},
          {original_fragment:'上线后撰写操作手册并培训100+员工使用。',optimized_fragment:'上线后撰写图文+视频操作手册,组织4场培训,覆盖100+员工。',reason:'补充手册形式+培训场次'},
        ]
      },
      'proj_1_result': {
        optimized: '管理层获取核心指标时间从平均3天缩短至半天,决策周期缩短50%。\n月活跃用户达80人(覆盖率80%),获评公司年度内部创新奖。\n停用原有第三方BI工具,年节省软件授权费15万元。',
        changes: [
          {original_fragment:'管理决策周期缩短50%,问题定位时间从平均3天降到半天。',optimized_fragment:'管理层获取核心指标时间从平均3天缩短至半天,决策周期缩短50%。',reason:'换表述+补充指标获取'},
          {original_fragment:'用户覆盖率达80%,获得年度公司内部创新奖。',optimized_fragment:'月活跃用户达80人(覆盖率80%),获评公司年度内部创新奖。',reason:'补充月活人数+获评'},
          {original_fragment:'替代原有第三方BI工具,年节省软件授权费15万元。',optimized_fragment:'停用原有第三方BI工具,年节省软件授权费15万元。',reason:'换强动词停用'},
        ]
      },
      'proj_2_description': {
        optimized: '主站App复购率偏低,计划通过独立小程序搭建积分激励体系,用户通过签到、消费、评论获取积分,兑换优惠券或实物商品,提升LTV。',
        changes: [{original_fragment:'为提高现有电商App用户的复购率和粘性,计划推出独立的小程序积分商城,用户可通过签到、消费、评论获取积分,兑换优惠券或实物商品。',optimized_fragment:'主站App复购率偏低,计划通过独立小程序搭建积分激励体系,用户通过签到、消费、评论获取积分,兑换优惠券或实物商品,提升LTV。',reason:'换表述+补充LTV目标'}]
      },
      'proj_2_responsibility': {
        optimized: '竞品分析(拼多多、淘金币、肯德基),规划积分获取与消耗闭环,设计12种任务及防刷规则。\n输出高保真原型,包含签到日历、任务中心、商品兑换、过期提醒功能。\n与研发沟通砍掉非核心的"积分转赠"功能,确保MVP 2个月上线。\n上线后埋点监测,发现5元无门槛券兑换占比65%,后续优先补充低价高需券种。',
        changes: [
          {original_fragment:'完成竞品分析(对比拼多多、淘金币、肯德基),规划积分获取和消耗闭环,设计12种任务类型。',optimized_fragment:'竞品分析(拼多多、淘金币、肯德基),规划积分获取与消耗闭环,设计12种任务及防刷规则。',reason:'补充防刷规则+精简'},
          {original_fragment:'输出原型和交互说明,包括签到日历、任务中心、商品兑换页、积分过期提醒。',optimized_fragment:'输出高保真原型,包含签到日历、任务中心、商品兑换、过期提醒功能。',reason:'改高保真+精简'},
          {original_fragment:'与技术团队制定MVP版本范围,砍掉非核心的积分转赠功能以确保2个月内上线。',optimized_fragment:'与研发沟通砍掉非核心的"积分转赠"功能,确保MVP 2个月上线。',reason:'精简表述'},
          {original_fragment:'上线后通过埋点追踪,发现兑换率最高的商品为5元无门槛券,后续重点优化此类库存。',optimized_fragment:'上线后埋点监测,发现5元无门槛券兑换占比65%,后续优先补充低价高需券种。',reason:'补充占比数据+换策略'},
        ]
      },
      'proj_2_result': {
        optimized: '上线3个月累计用户15万,任务完成率平均65%(高于行业均值50%)。\n参与积分活动的用户月均订单数比普通用户高2.3倍,复购率提升28%。\n项目ROI测算为1:4(投入成本10万,带动额外GMV约40万),获公司季度创新奖提名。',
        changes: [
          {original_fragment:'上线3个月,小程序累计用户达15万,积分任务完成率平均每天65%。',optimized_fragment:'上线3个月累计用户15万,任务完成率平均65%(高于行业均值50%)。',reason:'补充行业对标'},
          {original_fragment:'项目ROI(投入产出比)测算为1:4,获得公司季度创新奖提名。',optimized_fragment:'项目ROI测算为1:4(投入成本10万,带动额外GMV约40万),获公司季度创新奖提名。',reason:'补充ROI具体计算'},
        ]
      },
    };
    const results = blocks.map(b => {
      const key = b.id;
      const m = AIMAP[key];
      if (m) {
        console.log('[mock-ai] matched:', key, 'changes:', m.changes.length);
        return { id:b.id, field:b.field, optimized:m.optimized, changes:m.changes };
      }
      console.log('[mock-ai] no match:', key);
      return { id:b.id, field:b.field, optimized:b.original||'', changes:[] };
    });
    return {ok:true,content:JSON.stringify({results})};
  }
  function handleApi(u, opts) {
    let body = {}; if(opts.body){try{body=JSON.parse(opts.body);}catch(e){}}
    if(u.indexOf('/api/load')!==-1) return jsonResp({deliveries,calendarEvents,onlineResumes,customResumes});
    if(u.indexOf('/api/save')!==-1) return jsonResp({ok:true});
    if(u.indexOf('/api/ai/config')!==-1){const m=(opts.method||'GET').toUpperCase();if(m==='DELETE'){aiConfig.baseUrl='';aiConfig.model='';aiConfig.hasKey=false;return jsonResp({ok:true});}if(m==='POST'){if(body.baseUrl!==undefined)aiConfig.baseUrl=body.baseUrl;if(body.model!==undefined)aiConfig.model=body.model;if(body.apiKey)aiConfig.hasKey=true;return jsonResp({ok:true});}return jsonResp(aiConfig);}
    if(u.indexOf('/api/ai/test')!==-1) return jsonResp({ok:true,provider:'OpenAI兼容',reply:'(演示模式)连接正常'});
    if(u.indexOf('/api/ai/complete')!==-1) return jsonResp(mockAiComplete(body));
    return jsonResp({ok:true});
  }
  const _fetch = window.fetch ? window.fetch.bind(window) : null;
  function jsonResp(obj){return Promise.resolve(new Response(JSON.stringify(obj),{status:200,headers:{'Content-Type':'application/json'}}));}
  window.fetch = function(url,opts){const u=typeof url==='string'?url:(url&&url.url)||'';if(u.indexOf('/api/')===-1)return _fetch?_fetch(url,opts):jsonResp({});console.log('[mock]',u);return handleApi(u,opts||{});};
})();