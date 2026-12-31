// The same atlas slots serve different purposes for each costume.
function pixelPartInfo(variant,key) {
  if (!pixelPartInfo.tables) {
    const classic=new Map(), silver=new Map(), manato=new Map(), billy=new Map();
    const add=(table,group,names)=>{
      for(const [id,name] of Object.entries(names)) table.set(id,{name,group});
    };
    add(classic,'头部',{
      front:'正面',angle:'左下',threeRight:'右下',profile:'左右侧面',back:'斜后方',north:'背面',
      locks:'发束',tail:'长发尾',tailShort:'短发尾',tailMove:'跑动发尾',hairSide:'侧发',hairFar:'远侧发丝',
      tailE:'侧面发尾',swingTail:'扬起发尾',holdTail:'垂落发尾',turnLock:'转身发束',turnTail:'转身发尾'
    });
    add(classic,'身体',{
      bodyF:'正面上衣',bodyA:'斜前上衣',shoulderSE:'右下站姿上衣',bodyE:'侧面站姿上衣',bodyW:'侧面动作上衣',
      bodyB:'斜后上衣',bodyN:'背面上衣',nape:'后领',reachBack:'后伸上身',lowChest:'俯身上衣',
      follow:'跟进上身',twist:'转体上衣'
    });
    add(classic,'手臂',{
      runArm:'摆臂',lowArm:'垂臂',leftArm:'左臂',elbow:'手肘',sleeve:'衣袖',fist:'拳头',grip:'握拳',
      armE:'侧面持剑手',lowHand:'低位持剑手',runGrip:'跑动握柄',upper:'上臂',lower:'前臂',
      upperSide:'侧面上臂',lowerSide:'侧面前臂',knuckle:'近侧握拳',knuckleFar:'远侧握拳',
      sleeveEnd:'上臂衣袖',cuff:'前臂袖口',brace:'支撑手臂',turnElbow:'转身手肘',turnHand:'转身握柄',
      raisedSleeve:'抬臂袖口',frontGrip:'近侧握柄',rearGrip:'远侧握柄',easyUpper:'放松上臂',
      easyFore:'放松前臂',openHand:'松开的手'
    });
    add(classic,'下装',{
      legsF:'正面双腿',legsW:'左侧双腿',legsE:'右侧双腿',legsB:'斜后双腿',legsN:'背面双腿',
      stepA:'迈步',stepB:'换步',stride:'大跨步',load:'蓄力站姿',chop:'劈砍站姿',squat:'蹲姿',
      waitBack:'背面待机',lowerBack:'背面下蹲',lowStep:'低位迈步',lowBoot:'低位落脚',
      trouser:'裤腿',boot:'靴筒',shoe:'鞋面',skirtToe:'鞋尖',skirtHeel:'鞋跟',skirtFoot:'正背面鞋',skirtLift:'抬脚',
      skirtSide:'侧面裙摆',skirtQuarter:'斜前裙摆',skirtFront:'正面裙摆',skirtAway:'斜后裙摆',skirtNorth:'背面裙摆',
      skirtGather:'收步裙摆',skirtPass:'换步裙摆',skirtDrive:'蹬地裙摆',skirtReach:'跨步裙摆',
      skirtFold:'收拢裙摆',skirtNear:'近侧裙摆',skirtFar:'远侧裙摆',skirtWake:'后扬裙摆',skirtReturn:'回落裙摆',
      skirtToward:'迎面跑裙摆',skirtBehind:'背向跑裙摆',skirtFan:'展开裙摆',skirtPress:'下压裙摆',
      skirtGround:'贴地裙摆',skirtSweep:'回旋裙摆',skirtFall:'腾空裙摆'
    });
    add(classic,'武器',{
      blade:'直剑',swordEnd:'直剑端视',swordBack:'直剑后摆',swordArc:'直剑转刃',swordCross:'直剑斜举',
      swordSet:'直剑收势',sabre:'弯刀',sabreFront:'正面弯刀',sabreSide:'侧面弯刀',sabreE:'弯刀平持',
      high:'高举弯刀',sabreEnd:'弯刀端视',longHaft:'双手刀柄',edgeOn:'弯刀侧刃',
      steelTwin:'双匕刀身',dirk:'匕首',knife:'斜持匕首',knife2:'短握匕首',twin:'反握匕首',
      dirkOut:'外展匕首',dirkDown:'下垂匕首',dirkLow:'低持匕首',dirkFar:'远侧匕首',
      dirkUp:'上挑匕首',dirkRear:'后伸匕首'
    });

    // Anby's scabbard and pack reuse the long-hair slots. Her stockings
    // are built up one row at a time from the original skirt slots.
    add(silver,'头部',{tailShort:'短发梢',locks:'后发束',hairSide:'侧发梢'});
    add(silver,'身体',{nape:'立领'});
    add(silver,'配饰',{tailMove:'背包'});
    add(silver,'武器',{tail:'腰间剑鞘',holdTail:'收剑时的剑柄',turnTail:'剑鞘扣',blade:'单手剑'});
    add(silver,'下装',{
      legsF:'斜前运动鞋',stepB:'正面运动鞋',legsE:'侧面运动鞋',legsB:'斜后运动鞋',
      legsN:'背面运动鞋',legsW:'远侧运动鞋',stepA:'抬脚运动鞋',
      skirtNear:'近侧大腿',skirtFar:'远侧大腿',skirtToward:'近侧袜口',skirtBehind:'远侧袜口',
      skirtReach:'近侧丝袜',skirtFold:'远侧丝袜',skirtWake:'近侧脚踝',skirtReturn:'远侧脚踝'
    });

    add(manato,'头部',{
      front:'正面',angle:'左下',threeRight:'右下',profile:'正左',profileRight:'正右',
      backLeft:'左上',back:'右上',north:'背面'
    });
    add(manato,'身体',{chest:'正面外套',oblique:'斜前外套',side:'侧面外套',turn:'斜后外套',rear:'背面外套',coat:'披风'});
    add(manato,'手臂',{
      deltoid:'右臂肩章',plate:'左臂肩甲',wrap:'左臂绑带',sleeve:'右臂衣袖',glove:'手套',grip:'握剑手'
    });
    add(manato,'下装',{
      pants:'侧面裤腰',pantsCenter:'正背面裤腰',thigh:'大腿裤管',shin:'小腿裤管',
      sneaker:'运动鞋',shoe:'侧面鞋',heel:'后跟',
      bootSide:'侧面鞋身',bootSideIn:'侧转前鞋身',bootIn:'斜前鞋身',bootToeIn:'前转侧鞋尖',
      bootFront:'正面鞋尖',bootHeelOut:'后转侧鞋跟',bootOut:'斜后鞋身',bootSideOut:'侧转后鞋身',bootBack:'背面鞋跟',
      bootLand:'侧面 · 后跟落地',bootRoll:'侧面 · 提踵',bootPush:'侧面 · 蹬地',
      bootLift:'侧面 · 离地',bootFold:'侧面 · 收脚'
    });
    add(manato,'武器',{sabre:'大剑',guard:'护手',edgeOn:'大剑侧刃',haft:'剑柄',cord:'剑穗'});
    add(manato,'配饰',{brush:'尾巴侧面',brushEnd:'尾巴末端'});
    add(billy,'头部',{front:'正面',three:'斜前方',side:'侧面',turn:'斜后方',back:'背面'});
    add(billy,'身体',{chest:'正面夹克',oblique:'斜前夹克',profile:'侧面夹克',rear3:'斜后夹克',rear:'背面夹克',flap:'衣摆'});
    add(billy,'配饰',{wrap:'红围巾 · 围领',scarf:'红围巾 · 飘带'});
    add(billy,'手臂',{shoulder:'肩头',sleeve:'袖管',glove:'护腕',grip:'手套'});
    add(billy,'下装',{belt:'正面腰带',strap:'背面腰带',shin:'小腿',boot:'正面短靴',shoe:'侧面短靴',heel:'背面短靴',leg:'裤腿'});
    add(billy,'武器',{gun:'手枪 · 双手共用'});
    pixelPartInfo.tables={classic,silver,manato,billy};
  }
  const {classic,silver,manato,billy}=pixelPartInfo.tables;
  const part=variant==='billy' ? billy.get(key.replace(/^b_/,''))
    : variant==='manato' ? manato.get(key.replace(/^m_/,''))
    : (variant==='silver' && silver.get(key)) || classic.get(key);
  return part ? {...part} : {name:key,group:'配饰'};
}
