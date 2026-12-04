/* sscc — MCCC 설정 편집 + 게임 설정(Options.ini 모드 켜기)
   - Mods 안의 mc_settings.cfg(JSON)를 읽어 설정마다 칸을 자동으로 만듦(설정이 늘어도 따라감)
   - 이름·설명은 MCL 표(한국어). 표에 없는 설정은 원래 이름 그대로
   - 저장: 원본은 처음 한 번 sscc_원본/에 보관, 게임을 끈 상태에서
   index.html의 S·$·E·say·dirAt·needWrite·ODIR·renderSide 등을 씀 */
(function(G){
/* ---------- 코드 고르기 칸 ---------- */
const AG=[['B','신생아'],['I','영아'],['TD','유아'],['C','어린이'],['T','청소년'],['YA','청년'],['A','성인'],['E','노년']];
const GD=[['M','남자'],['F','여자']];
const DY=[['SU','일'],['MO','월'],['TU','화'],['WE','수'],['TH','목'],['FR','금'],['SA','토']];
const AUD=[['0','안 보기'],['N','NPC'],['P','플레이한 가구'],['R','친척'],['AF','친구'],['AR','연인'],['AL','모두']];
const OUT=[['E','일상복'],['F','정장'],['P','파티복'],['AT','운동복'],['SL','잠옷'],['SW','수영복']];
const MENU=[['A','항상 보임'],['ASH','Shift 누를 때만'],['N','안 보임']];
const OCC=[['','상관없음'],['HL','노숙 가구만'],['PH','집 있는 가구 먼저'],['HO','집 있는 가구만']];
const m=o=>({m:1,o}),s=o=>({m:0,o});
/* 오컬트 아기 확률 칸 순서(값 -1 = 해당 없음) */
const OCP=['외계인','혼혈 외계인','뱀파이어','인어','마법사','늑대인간','요정'];
const OCT={A:'외계인',FR:'요정',MM:'인어',V:'뱀파이어',WT:'마법사',WW:'늑대인간'};
const STG={Baby:'신생아',Infant:'영아',Toddler:'유아',Child:'어린이',Teen:'청소년',YoungAdult:'청년',Adult:'성인',Elder:'노년'};
const STGO=['Baby','Infant','Toddler','Child','Teen','YoungAdult','Adult','Elder'];

/* ---------- 묶음 ---------- */
const GROUPS=[
 ['age','수명·노화',k=>/^AgeSpan|^AgeStop|^Use_Random_Aging$|^Sims_Are_Immortal$|^Occult_OccultType/.test(k)],
 ['preg','임신·입양',k=>/^Pregnancy_|^Adopt_|^Show_(Birth|Pregnancy|PetPregnancy|NSAdoption|NSPregnancy|NSPetAdoption)/.test(k)],
 ['woohoo','우후·연애',k=>/^Woohoo_/.test(k)],
 ['marr','결혼',k=>/^Marriage_|^Show_Marriage/.test(k)],
 ['rel','관계·동거·이별',k=>/^Relationship_|^Decay_Ratio_(Friendship|Romantic)$|^(Friendship|Romance)_Difficulty|^Show_RelChange|^RelationshipCullingType$/.test(k)],
 ['pop','인구·이사·동네',k=>/^Population_|^Allow_NS_Deaths$|^Neighborhood_|^Show_(Moving|NSPopulation|NSDeath|NSCareer|HouseEmpty|Death|PetDeath)|^Maximum_Household_Size$|^Sim_Death_Only_On_Lot$/.test(k)],
 ['occ','초자연(오컬트)',k=>/^Occult_/.test(k)],
 ['look','외모·CAS',k=>/^Appearance_|^CAS_|^Full_Edit_CAS$/.test(k)],
 ['dress','옷·메이크업 (Dresser)',k=>/^Dresser_/.test(k)],
 ['tuner','자율 행동·게임 조정 (Tuner)',k=>/^Tuner_|^MotiveDecay_|^Put_Away_Books_Fix$|^Teleport_|^Game_Time_Speed$|^Allow_Teen_Parenting$/.test(k)],
 ['clean','정리 (Cleaner)',k=>/^Cleaner_/.test(k)],
 ['club','클럽',k=>/^Club_|^Show_ClubMonitor/.test(k)],
 ['career','직업·스킬·난이도',k=>/^Career_|^Skill_|_Difficulty_Adjustment$|^Decay_Ratio_(Fame|Prestige)$/.test(k)],
 ['money','돈 (청구서·양육비·상속)',k=>/^Bill_|^Pay_|^Inherit_/.test(k)],
 ['save','자동 저장',k=>/^Autosave_|^Show_Autosave/.test(k)],
 ['cheat','치트·건축',k=>/^BB_|^Testing_|^Debug_/.test(k)],
 ['ui','알림·메뉴·기록',k=>/^Show_|^Silence_|^Logging_|^Bypass_Sim_Menus$|^Maximum_Rename_Length$|^Headline_|^Hover_|^Pause_on_Zone$/.test(k)],
 ['etc','기타',k=>true]];
/* 화면에 안 보이는 내부용 값(잘못 바꾸면 MCCC가 꼬일 수 있음) */
const HIDE=k=>/^Menu_Order$|^DP_|^Appearance_(A|E|T|YA)[FM]_Template$|^Cleaner_ItemCleaner$|^Autosave_CurrentSaveNumber$/.test(k);

/* ---------- 이름·설명 [이름, 설명, 고르기] ---------- */
const L={
/* 수명 */
AgeSpanShort:['사람 수명 — 짧게','게임 수명이 「짧게」일 때 연령대별 날수. 0 = 게임 기본값.'],
AgeSpanNormal:['사람 수명 — 보통','게임 수명이 「보통」일 때 연령대별 날수. 0 = 게임 기본값.'],
AgeSpanLong:['사람 수명 — 길게','게임 수명이 「길게」일 때 연령대별 날수. 0 = 게임 기본값.'],
AgeSpanCatShort:['고양이 수명 — 짧게'],AgeSpanCatNormal:['고양이 수명 — 보통'],AgeSpanCatLong:['고양이 수명 — 길게'],
AgeSpanDogShort:['개 수명 — 짧게'],AgeSpanDogNormal:['개 수명 — 보통'],AgeSpanDogLong:['개 수명 — 길게'],
AgeSpanHorseShort:['말 수명 — 짧게'],AgeSpanHorseNormal:['말 수명 — 보통'],AgeSpanHorseLong:['말 수명 — 길게'],
AgeStopHuman:['이 연령에서 노화 멈춤','고른 연령이 되면 사람 심이 더 이상 자동으로 나이 들지 않아요. 비우면 정상 노화.',s(AG)],
Use_Random_Aging:['무작위 노화','켜면 새 연령대마다 EA가 날수를 조금씩 무작위로 더하거나 빼요(그래서 NPC가 정한 날보다 일찍·늦게 자람). 끄면 정한 날수 그대로.'],
Sims_Are_Immortal:['심이 죽지 않음','켜면 어떤 이유로도 심이 죽지 않아요.'],
Occult_OccultTypeAgeMultiplier:['초자연 종족 수명 배율(%)','종족마다 연령대별 수명을 % 로 늘리거나 줄여요. 100 = 그대로, 200 = 두 배. 다섯 칸은 어린이·청소년·청년·성인·노년 순서로 보여요(MCCC 메뉴 순서 기준, 추정).'],
Occult_OccultTypeMaximumAge:['초자연 종족 노화 멈춤 연령','이 연령이 되면 그 종족은 더 늙지 않아요. 0 = 정상 노화. (기본: 뱀파이어는 청년에서 멈춤)'],
/* 임신·입양 */
Pregnancy_AgePercentage:['무작위 임신 확률(연령별 %)','NPC가 하루 검사 때 임신할 확률. 네 칸은 연령대별 값이에요(순서는 MCCC 메뉴 기준). 0 = 안 함.'],
Pregnancy_AdoptionAges:['입양 아이 연령','같은 성별 커플 등이 입양할 때 고를 수 있는 아이 연령.',m(AG)],
Pregnancy_AdoptionPercentMale:['입양 아이 남자 확률(%)'],
Pregnancy_AgeUpDaysLimit:['노화 직전 임신 막기(일)','허용 연령의 끝까지 이 날수 이하로 남으면 무작위 임신을 안 해요. 0 = 안 막음.'],
Pregnancy_AgeWhenPregnant:['임신 중에도 나이 듦','켜면 임신한 동안에도 현재 연령대 안에서 나이가 들어요.'],
Pregnancy_AllowAffairsPercent:['외도 임신 확률(%)','결혼한 심이 배우자가 아닌 상대와 무작위 임신할 확률.'],
Pregnancy_AllowHomeless:['노숙 가구도 임신 대상','노숙(집 없는) 심도 무작위 임신 대상이 돼요.'],
Pregnancy_AllowMalePregnancy:['남자 임신','허용 / 안 함 / 같은 성별 커플만 중 하나. N = 안 함. 다른 값은 약자가 확실하지 않아서 MCCC 메뉴에서 고르는 걸 권해요.'],
Pregnancy_AutoMarryPercent:['임신하면 결혼 확률(%)','무작위 임신이 생기면 두 심이 결혼해서 같이 살 확률.'],
Pregnancy_BabyMotiveDecay:['신생아 욕구 감소 속도(%)','100 = 보통, 낮을수록 덜 보채고 높을수록 더 보채요.'],
Pregnancy_BypassActiveRomanticInterest:['플레이 심의 연인 제외','지금 플레이하는 심과 진지하게 사귀는 심은 다른 심과 무작위 임신하지 않아요.'],
Pregnancy_BypassBusinessOwnerMoveouts:['사업주 이사 제외','임신 때문에 사업주가 이사 나가지 않아요.'],
Pregnancy_BypassDorms:['기숙사 제외','대학 기숙사 심은 무작위 임신 대상에서 빠져요.'],
Pregnancy_BypassPlayedHouseholds:['플레이한 가구 제외','켜면 한 번이라도 플레이한 가구는 무작위 임신에서 빠져요. 끄면 지금 플레이 중인 가구만 빠져요.'],
Pregnancy_BypassRenters:['세입자 제외','세입자 심은 무작위 임신 대상·상대에서 빠져요.'],
Pregnancy_BypassRobots:['로봇 제외','로봇(서보 등)은 임신 대상·상대에서 빠져요.'],
Pregnancy_CatAgePercentage:['고양이 무작위 임신(%)','두 칸 = 성인·노년.'],
Pregnancy_DogAgePercentage:['개 무작위 임신(%)','두 칸 = 성인·노년.'],
Pregnancy_HorseAgePercentage:['말 무작위 임신(%)','두 칸 = 성인·노년.'],
Pregnancy_DaysToRun:['임신 검사 요일','무작위 임신 검사를 할 요일. 비우면 MCCC 기본.',m(DY)],
Pregnancy_Duration:['임신 기간(일)','임신해서 출산까지 걸리는 날수(1~120).'],
Pregnancy_EnforceFamily:['가족끼리 임신 막기','친척 사이에는 임신하지 않게 해요.'],
Pregnancy_FlagGenderPreferencePercent:['임신 성별 선호 고정 확률(%)','심마다 같은/다른 성별 상대만 고르도록 영구 표시할 확률.'],
Pregnancy_IdenticalOffspringChance:['일란성 쌍둥이 확률(%)','같은 성별 다둥이가 똑같이 생길 확률.'],
Pregnancy_InsiminateGenders:['임신시키는 쪽 성별','같은 성별 임신을 고르지 않았을 때 상대(아빠 쪽) 성별.',m(GD)],
Pregnancy_LimitNS:['동네 이야기 임신도 MCCC 규칙 따르기','EA 「동네 이야기」로 생기는 임신도 MCCC 임신 설정으로 제한해요.'],
Pregnancy_MaxHouseholdChildren:['가구당 최대 아이 수','한 가구에서 평생 낳을 수 있는 아이 수(1~50).'],
Pregnancy_MaxOffspring:['한 번에 최대 아기 수','한 번 출산에 나올 수 있는 최대 아기 수(최대 6).'],
Pregnancy_NSAdoptChildLimit:['동네 이야기 입양 제한(아이)','-1 = 제한 없음, 0 = 입양 안 함, 숫자 = 가구 아이가 이보다 많으면 입양 안 함.'],
Pregnancy_NSAdoptPetLimit:['동네 이야기 입양 제한(반려동물)','-1 = 제한 없음, 0 = 입양 안 함, 숫자 = 반려동물이 이보다 많으면 입양 안 함.'],
Pregnancy_NameInactiveAdoption:['입양 아이 이름 짓기 창','어느 가구의 입양 때 이름 짓기 창을 띄울지. A = 지금 플레이 가구만.'],
Pregnancy_NameInactiveOffspring:['아기 이름 짓기 창','어느 가구의 출산 때 이름 짓기 창을 띄울지. A = 지금 플레이 가구만.'],
Pregnancy_OccupancyType:['임신 상대의 집 조건','',s(OCC)],
Pregnancy_OffspringGenderPercents:['아기 성별 확률(%)','F = 여자, M = 남자. 합이 100이어야 해요.'],
Pregnancy_OffspringTraitsMax:['물려받는 특성 최대 개수','아기가 부모에게서 물려받는 특성 수(1~20).'],
Pregnancy_OffspringTraitsType:['특성 물려받기 방식','안 함 / 최대 개수만큼 / 무작위 개수 중 하나. N = 안 함. 다른 값은 MCCC 메뉴에서 고르는 걸 권해요.'],
Pregnancy_OnlyNSPregnancy:['동네 이야기 임신만','MCCC 무작위 임신은 끄고 EA 「동네 이야기」로만 임신해요.'],
Pregnancy_OppositeSexAdoptionPercent:['이성 커플 입양 확률(%)','이성 커플의 임신이 입양으로 바뀔 확률.'],
Pregnancy_PauseOnPlayableLabor:['플레이 가구 진통 때 알림','다른 플레이 가구 심이 진통을 시작하면 그 가구로 갈지 물어봐요.'],
Pregnancy_PauseSimsPregnancy:['임신 진행 멈춤','고른 그룹의 임신 진행을 멈춰요.',m([['A','지금 플레이 심'],['P','플레이한 가구'],['N','NPC']])],
Pregnancy_PercentWeights:['다둥이 확률표','「한 번에 최대 아기 수」가 N일 때 1명·2명·…이 나올 확률(%). 줄마다 합이 100이어야 해요.'],
Pregnancy_PetAgeToRun:['반려동물 임신 연령','',m([['A','성인'],['E','노년']])],
Pregnancy_PetAllowHomeless:['노숙 반려동물도 임신','떠돌이가 아닌, 집 없는 가구의 반려동물도 대상이 돼요.'],
Pregnancy_PetMaxHouseholdChildren:['반려동물 평생 최대 새끼 수','반려동물 한 마리가 평생 낳는 새끼 수(1~50).'],
Pregnancy_PetMaxOffspring:['반려동물 한 번에 최대 새끼 수','최대 6.'],
Pregnancy_PetPartnerAge:['반려동물 짝 연령','',m([['A','성인'],['E','노년']])],
Pregnancy_RandomMoodDuration:['임신 무작위 기분 시간','무작위 기분이 얼마나 자주·오래 가는지(심 시간).'],
Pregnancy_RelationshipOnly:['관계 있는 상대만 임신','제한 없음 / 결혼한 사이 / 연인 사이 / 우후한 사이 중 하나. N = 제한 없음. 다른 값은 MCCC 메뉴에서 고르는 걸 권해요.'],
Pregnancy_RequireCASPregnancy:['CAS 임신 설정 따르기','CAS의 「임신시킬 수 있음/임신할 수 있음」 설정을 지켜요.'],
Pregnancy_SameOccultOnly:['같은 초자연 종족끼리만','임신 상대를 같은 종족으로 제한해요.'],
Pregnancy_SameSexAdoptionPercent:['동성 커플 입양 확률(%)','100 = 항상 입양.'],
Pregnancy_SameSexPercentage:['동성 임신 허용 확률(%)','조건이 맞을 때 동성 짝을 허용할 확률.'],
Pregnancy_SeedSimAges:['임신 상대(아빠 쪽) 연령','',m(AG.slice(4))],
Pregnancy_SyncChildSurname:['아이 성 맞추기','입양·결혼 뒤 아이 성을 부모와 맞춰요.'],
Pregnancy_TargetSimAges:['임신할 수 있는 연령','',m(AG.slice(4))],
Pregnancy_UseAttractionValues:['끌림 높은 상대 먼저','끌림 수치가 높은 상대부터 찾고, 없으면 무작위.'],
Pregnancy_UseFrameForGender:['체형을 성별로 보기','CAS 체형(남성/여성형)을 성별로 봐요.'],
Pregnancy_UseGenderPreference:['성별 선호 확인','무작위 임신 전에 상대의 성별 선호를 확인해요.'],
Pregnancy_UseRandomMoods:['임신 중 무작위 기분','임신한 심이 때때로 무작위 기분 효과를 받아요.'],
Pregnancy_UseSameAgeGroup:['같은 연령대끼리만','무작위 임신 짝이 같은 연령대여야 해요.'],
Pregnancy_UseTraitsForPregnancy:['특성으로 확률 조정','「아이 싫어함」은 낮추고 「가정적」은 높이는 식으로 특성이 확률에 영향을 줘요.'],
Adopt_Neglected_Child:['방치된 아이는 다른 가구가 입양','사회복지사 대신 다른 가구가 데려가요.'],
Adopt_No_Caregiver:['보호자 없는 아이 입양','가구의 어른이 모두 죽으면 아이를 입양 보낼 수 있어요.'],
Show_BirthNotificationType:['출생 알림','',m(AUD)],Show_BirthNotificationDetails:['출생 알림에 아기 이름','숫자만이 아니라 이름까지 보여요.'],
Show_PregnancyNotificationType:['임신 알림','',m(AUD)],Show_PetPregnancyNotificationType:['반려동물 임신 알림','',m(AUD)],
Show_PregnancyAffairNotificationType:['외도 임신 알림','',m(AUD)],
Show_NSAdoptionType:['동네 이야기 입양 알림','',m(AUD)],Show_NSPregnancyType:['동네 이야기 임신 알림','',m(AUD)],Show_NSPetAdoption:['동네 이야기 반려동물 입양 알림'],
/* 우후 */
Woohoo_AllowFamily:['가족끼리 연애','친척 사이 연애 행동을 허용해요.'],
Woohoo_AllowGhostTFB:['유령 아기 갖기 시도','유령도 아기 갖기 시도를 하거나 받을 수 있어요.'],
Woohoo_AllowTFB:['아기 갖기 시도 허용','끄면 위험한 우후로만 임신해요.'],
Woohoo_AllowTeens:['청소년 연애 허용','어른과 청소년 사이 연애(아기 갖기 시도 포함)를 허용해요. 신중히.'],
Woohoo_AutonomousMinRestTime:['자율 우후 간격(시간)','자율 우후를 다시 하기까지 최소 시간(0~24).'],
Woohoo_AutonomousTryForBaby:['자율 아기 갖기 시도'],Woohoo_AutonomousWoohoo:['자율 우후','심이 스스로 우후를 시작할 수 있어요.'],
Woohoo_BedSharing:['아무나 같은 침대에서 자기'],
Woohoo_BirthControlAllMoods:['피임은 아무 기분에서나','「설렘」 기분이 아니어도 피임 행동이 보여요.'],
Woohoo_BirthControlDuration:['피임 효과 시간(시간)','1~24.'],
Woohoo_DisableJealousy:['질투 끄기','연애 행동을 봐도 다른 심이 질투하지 않아요.'],
Woohoo_ElderTryForBaby:['노년 아기 갖기 시도'],
Woohoo_ExtremeWoohoo:['자율 우후 훨씬 자주','자율 우후가 켜져 있어야 해요.'],
Woohoo_FriendlierWoohooPartner:['조금 친해도 우후 가능','친밀도가 낮아도 청할 수 있고 거절이 줄어요.'],
Woohoo_NudeInHotSprings:['온천 우후 때 알몸'],Woohoo_NudeInHotTub:['온수 욕조 우후 때 알몸'],Woohoo_NudeInSauna:['사우나 우후 때 알몸'],Woohoo_NudeInShower:['샤워 우후 때 알몸'],
Woohoo_NudeSpa:['스파(마사지·머드) 때 알몸'],Woohoo_NudeWoohoo:['침대 우후 때 알몸'],Woohoo_NudeWorkout:['운동 기구 쓸 때 알몸'],Woohoo_NudeYoga:['요가 때 알몸'],
Woohoo_NudeWoohooGender:['알몸이 되는 성별','비우면 아무도.',m(GD)],
Woohoo_NudityAges:['알몸 허용 연령','',m(AG.slice(4))],
Woohoo_OppositeSexPregnantSim:['이성 커플에서 임신하는 쪽','F = 여자, M = 남자, T = 받는 쪽, I = 건 쪽 (쉼표로 여럿).',m([['F','여자'],['M','남자'],['T','받는 쪽'],['I','건 쪽']])],
Woohoo_SameSexPregnantSim:['동성 커플에서 임신하는 쪽','',m([['T','받는 쪽'],['I','건 쪽']])],
Woohoo_RemainNude:['우후 뒤 알몸 유지','잠옷으로 갈아입지 않아요.'],
Woohoo_RiskyWoohooPercents:['위험한 우후 임신 확률(연령별 %)','보통 우후로 임신할 확률. 네 칸은 연령대별(MCCC 메뉴 순서).'],
Woohoo_SameSexTryForBaby:['동성 아기 갖기 시도'],
Woohoo_SleepyWoohoo:['우후 뒤 손님이 자고 감','밤 10시~새벽 4시 침대 우후 뒤 방문한 심이 자요.'],
Woohoo_TryForBabyPercent:['아기 갖기 시도 성공 확률(%)'],
Woohoo_UseBirthControl:['피임 행동 보이기'],Woohoo_UseFertileInRisky:['위험한 우후에 「다산」 반영'],
Woohoo_UsePrivacy:['우후 때 다른 심 내보내기'],Woohoo_UseWoohooSkill:['우후 스킬 쓰기','MC Woohoo의 선택 스킬을 켜요.'],
/* 결혼 */
Marriage_AgePercentage:['무작위 결혼 확률(연령별 %)','네 칸은 연령대별(MCCC 메뉴 순서). 0 = 안 함.'],
Marriage_AllowHomeless:['노숙 가구도 결혼 대상'],
Marriage_BypassActiveRomanticInterest:['플레이 심의 연인 제외','지금 플레이하는 심과 진지하게 사귀는 심은 다른 심과 결혼하지 않아요.'],
Marriage_BypassDorms:['기숙사 제외'],Marriage_BypassPlayedHouseholds:['플레이한 가구 제외','끄면 지금 플레이 중인 가구만 빠져요.'],
Marriage_BypassRenters:['세입자 제외'],Marriage_BypassRobots:['로봇 제외'],
Marriage_ConflictTraitsList:['함께 못 사는 특성 짝','이 특성 짝끼리는 무작위 결혼을 안 해요. (MCCC 메뉴에서 정하는 걸 권해요)'],
Marriage_RequiredTraitsList:['꼭 필요한 특성 짝','한쪽이 이 특성이면 상대도 짝 특성이 있어야 해요. (MCCC 메뉴에서 정하는 걸 권해요)'],
Marriage_DaysToRun:['결혼 검사 요일','',m(DY)],
Marriage_FlagGenderPreferencePercent:['결혼 성별 선호 고정 확률(%)'],
Marriage_ManualRenameSpouses:['결혼 때 성 고르기 창','어느 결혼에서 성을 직접 고르는 창을 띄울지. A = 지금 플레이 가구만.'],
Marriage_MoveFamilies:['아이도 같이 이사','결혼해서 이사하는 심의 아이가 함께 가요.'],
Marriage_OccupancyType:['결혼 상대의 집 조건','',s(OCC)],
Marriage_RemoveServiceRoleLimit:['서비스 NPC와 결혼 허용','EA의 서비스 역할 심 결혼 제한을 없애요.'],
Marriage_RenameOppositeSex:['이성 결혼 때 성','',s([['N','안 바꿈'],['M','남자 성으로'],['F','여자 성으로'],['R','무작위'],['RN','무작위(안 바꿈 포함)']])],
Marriage_RenameSameGender:['동성 결혼 때 성 바꾸기'],
Marriage_RequireCASPregnancy:['임신 가능한 짝만 결혼','한쪽은 임신시킬 수 있고 한쪽은 임신할 수 있어야 해요(CAS 설정 기준).'],
Marriage_SameNeighborhood:['같은 동네끼리만','결혼 상대가 같은 동네여야 하는지. N = 상관없음.'],
Marriage_SameOccultOnly:['같은 초자연 종족끼리만'],Marriage_SameSexPercentage:['동성 결혼 허용 확률(%)'],
Marriage_SpouseGenders:['배우자 성별','',m(GD)],Marriage_SpouseSimAges:['배우자 연령','',m(AG.slice(4))],Marriage_TargetSimAges:['결혼할 수 있는 연령','',m(AG.slice(4))],
Marriage_UseAttractionValues:['끌림 높은 상대 먼저'],Marriage_UseFrameForGender:['체형을 성별로 보기'],Marriage_UseGenderPreference:['성별 선호 확인'],
Marriage_UseSameAgeGroup:['같은 연령대끼리만'],Marriage_UseTraitsForMarriage:['특성으로 확률 조정','「외톨이」·「구속 싫어함」은 확률을 낮춰요.'],
Show_MarriageNotificationType:['결혼 알림','',m(AUD)],
/* 관계 */
Relationship_BreakupMarriagePercent:['부부 이별 확률(%)','관계가 나빠진 부부가 헤어질 확률. 0 = 안 함.'],
Relationship_BreakupMoveoutOffspring:['이별 때 아이도 같이 이사(%)'],
Relationship_BreakupMoveoutSim:['이별 때 누가 나가나','0 = 아무도 안 나감, 그 밖은 MCCC 메뉴의 선택지 번호.'],
Relationship_BreakupPercent:['커플 이별 확률(%)','0 = 안 함.'],
Relationship_BypassAncestral:['조상 가구는 이별·동거로 안 떠남'],Relationship_BypassPlayedHouseholds:['플레이한 가구 제외'],
Relationship_MoveinAges:['동거 가능 연령','',m(AG.slice(5))],Relationship_MoveinHomeless:['노숙 가구로도 동거'],
Relationship_MoveinPercent:['연인 동거 확률(%)','0 = 안 함.'],Relationship_MoveinRomanceAmt:['동거에 필요한 로맨스 수치','기본 50(연인 단계).'],
Decay_Ratio_Friendship:['우정 감소 속도(%)','0 = 줄지 않음, 100 = 보통, 클수록 빨리 줄어요.'],
Decay_Ratio_Romantic:['로맨스 감소 속도(%)','0 = 줄지 않음, 100 = 보통.'],
Friendship_Difficulty_Adjustment:['우정 쌓기 속도','-50(느리게) ~ 10(빠르게), 0 = 보통.'],Romance_Difficulty_Adjustment:['로맨스 쌓기 속도','-50 ~ 10, 0 = 보통.'],
Show_RelChangeNotificationType:['관계 변화 알림','',m(AUD)],
RelationshipCullingType:['관계 정리 방식','',s([['E','EA 기본'],['D','끄기'],['C','MC Cleaner']])],
/* 인구 */
Population_AllowHomelessMoveIn:['노숙 가구가 빈집에 입주','침대가 있는 빈집에 들어와 살아요.'],
Population_AllowNoClowns:['광대 지나가기 끄기'],
Population_BarNights:['바 테마의 밤 초대','초대를 받을 바 이벤트(약자). 지우면 그 밤은 초대 안 옴.'],
Population_ButlerAges:['집사 연령','',m(AG.slice(4))],
Population_BypassAncestralMoveouts:['조상 가구는 이사 안 함','혼자 사는 심·노인을 조상 가구에서 내보내지 않아요.'],
Population_BypassBusinessOwnerMoveouts:['사업주 이사 제외'],
Population_BypassCulling:['심 정리(컬링) 끄기','EA가 오래 안 쓴 심을 지우는 걸 막아요. 게임을 다시 켜야 적용.'],
Population_BypassPlayedHouseholds:['플레이한 가구 제외','이사·양로원 대상에서 빼요.'],
Population_DisableImmortalSims:['특별 NPC도 늙고 죽게','고른 특별 심(약자: CL·JH·GTW·SV·SN 등)이 나이 들고 죽어요. 비우면 EA 기본.'],
Population_EnforceVampireHomes:['뱀파이어는 뱀파이어 소굴에만 입주'],
Population_HomelessApartmentPercent:['노숙 가구 아파트 입주 확률(%)'],
Population_ImportBypassAppearance:['라이브러리 심 외모 고정'],
Population_ImportSimNameChoice:['라이브러리 심 이름이 겹칠 때','MCCC 메뉴의 선택지 약자.'],
Population_LimitNS:['동네 이야기 이사 제한','동네 이야기의 노숙 입주·조상 가구 분가를 막아요.'],
Population_MatchCasToFrame:['체형에 맞춰 CAS 설정','옷·임신·화장실 설정을 체형에 자동으로 맞춰요.'],
Population_MaxSimsInZone:['한 부지 최대 심 수','5~200. 높이면 무거워져요.'],
Population_MaximumHomeless:['최대 노숙 가구 수','-1 = 제한 없음.'],
Population_MaximumHouseholdPets:['입주 가구 최대 반려동물','-1 = 제한 없음.'],
Population_MoveOutEldersType:['노인 양로원 보내기','모두 / 안 함 / 조상 가구 빼고 중 하나. 비우면 MCCC 기본. 값은 MCCC 메뉴에서 고르는 걸 권해요.'],
Population_MoveOutSingleSim:['혼자 사는 심 이사'],Population_MoveOutSingleSimHome:['혼자 사는 심 이사 방식'],
Population_MoveTeenDependent:['청소년은 부모 따라 이사','청소년 혼자 이사하지 않아요.'],
Population_MovingBypassDorms:['기숙사 심은 이사 제외'],
Population_NumAdjustLot:['심 수를 늘릴 부지 종류','최대 심 수까지 늘려도 되는 부지 종류(약자: GYM 체육관, LIB 도서관, BAR 바, PAR 공원, RES 식당 등).'],
Population_OpenHouses:['비워 둘 빈집 수','높으면 노숙 가구가 입주를 못 해요.'],
Population_PercentAdult:['새 노숙 심: 성인 확률(%)'],Population_PercentElder:['새 노숙 심: 노년 확률(%)'],Population_PercentMale:['새 노숙 심: 남자 확률(%)'],
Population_PercentBaby:['새 노숙 아이: 신생아 확률(%)'],Population_PercentInfant:['새 노숙 아이: 영아 확률(%)'],Population_PercentToddler:['새 노숙 아이: 유아 확률(%)'],Population_PercentChild:['새 노숙 아이: 어린이 확률(%)'],
Population_PercentFemaleFrame:['남자에게 여성 체형 확률(%)'],Population_PercentMaleFrame:['여자에게 남성 체형 확률(%)'],
Population_RandomChallengeLotType:['무작위 부지 도전 적용 부지','A = 지금 플레이 부지만 (그 밖에 주거 부지·모든 부지 선택지가 있어요).'],
Population_RandomChallengeMaxNum:['무작위 부지 도전 개수','0보다 크면 기능이 켜져요.'],
Population_RandomChallengeMaxTime:['부지 도전 바뀌는 간격','1~100.'],
Population_RandomChallengeTimeUnits:['부지 도전 간격 단위','SD = 심 날 (심 시간 단위도 있어요).'],
Population_RandomLimitHouseholdType:['가져올 라이브러리 가구 종류','A = 저장된 모든 가구.'],
Population_RandomUseTrayGenderSet:['가져온 심의 성별 설정 유지'],Population_RandomUseTrayOutfits:['가져온 심의 옷도 가져오기'],
Population_RandomUseTraySimPercent:['라이브러리 심으로 대체 확률(%)','새로 생기는 마을 심을 내 라이브러리(트레이) 심으로 바꿀 확률. 100 = 라이브러리 심만.'],
Population_RandomizeVisitingSims:['방문 심 순서 섞기'],
Population_ReaperStopStalking:['저승사자 배회 끄기','죽음이 있을 때만 나타나요.'],
Population_RunDresser:['새 마을 심에 Dresser 정리 실행'],
Population_UseTagsOnImportSims:['라이브러리 가구 태그로 거르기','가구 설명의 태그로 가져올지 정해요.'],
Allow_NS_Deaths:['동네 이야기 무작위 죽음','끄면 동네 이야기로 인한 무작위 죽음이 없어요.'],
Neighborhood_Action_Plan_Bypass:['투표에서 뺄 동네 정책'],
Maximum_Household_Size:['최대 가구 인원','기본 8, 최대 104. 8 넘는 가구를 CAS로 열면 위험해요.'],
Sim_Death_Only_On_Lot:['저승사자는 지금 부지에서만'],
Show_MovingNotificationType:['이사 알림','',m(AUD)],Show_NSPopulationType:['동네 이야기 이사 알림','',m(AUD)],Show_NSDeathType:['동네 이야기 죽음 알림','',m(AUD)],
Show_NSCareerType:['동네 이야기 직업 알림','',m(AUD)],Show_HouseEmptyNotification:['빈집 알림'],
Show_DeathNotificationType:['죽음 알림','',m(AUD)],Show_PetDeathNotificationType:['반려동물 죽음 알림','',m(AUD)],
/* 오컬트 */
Occult_AbductionAges:['외계인 납치 연령','',m(AG.slice(4))],Occult_AbductionAllowNPC:['길거리 NPC도 납치'],
Occult_AbductionDuration:['납치 가능 시간(시간)','시작 시각부터 몇 시간 동안 납치가 일어날 수 있는지.'],
Occult_AbductionPregnancyAges:['납치 임신 연령','',m(AG.slice(4))],Occult_AbductionPregnancyGenders:['납치 임신 성별','',m(GD)],
Occult_AbductionStartHour:['납치 시작 시각(0~23시)'],
Occult_AgePercentage:['납치 임신 확률(연령별 %)'],
Occult_AlienFrequency:['외계인 납치 빈도','',s([['0','없음'],['N','보통'],['H','자주'],['A','거의 항상']])],
Occult_AlienPollinatorGenders:['외계인 수분자 성별','',m(GD)],
Occult_ForceAlienDisguiseType:['외계인 변장','비우면 EA 기본.'],Occult_ForceDarkform:['뱀파이어는 어둠 형태로 시작'],
Occult_ForceMermaidForm:['인어는 인어 모습으로 시작'],Occult_HideFairyWings:['요정 날개 숨기고 등장'],
Occult_IgnoreCasOnAbduction:['납치 임신은 CAS 설정 무시'],
Occult_MaximumAliens:['최대 외계인 수','-1 = 제한 없음.'],Occult_MaximumFairies:['최대 요정 수','-1 = 제한 없음.'],Occult_MaximumMermaids:['최대 인어 수','-1 = 제한 없음.'],
Occult_MaximumSpellcasters:['최대 마법사 수','-1 = 제한 없음.'],Occult_MaximumVampires:['최대 뱀파이어 수','-1 = 제한 없음.'],Occult_MaximumWerewolves:['최대 늑대인간 수','-1 = 제한 없음.'],
Occult_RiskyVampNeedCreation:['뱀파이어 만들기 능력 있을 때만'],Occult_RiskyVampNotification:['뱀파이어가 생기면 알림'],
Occult_RiskyVampPercentages:['흡혈로 뱀파이어가 될 확률(%)','네 칸 = 흡혈 방식 네 가지.'],
Occult_TimeBetweenAbductions:['납치 사이 최소 시간(시간)'],
Occult_UseCustomPregnancy:['초자연 아기 확률 직접 정하기','켜야 아래 「아기 확률」 설정들이 적용돼요.'],
Occult_VampireExpAdjustment:['뱀파이어 성장 속도','-10(느리게) ~ 10(빠르게).'],Occult_VampireSkillOnAgeUp:['NPC 뱀파이어 나이 들 때 레벨 업'],
/* 외모 */
Appearance_AgeupChangeWalkstyle:['나이 들 때 기본 걸음걸이 적용'],Appearance_ApplyTemplate:['체형 범위 적용 시점','',s([['','직접'],['A','나이 들 때'],['Z','부지에 들어올 때']])],
Appearance_FemaleFitLimits:['여자 근육 범위','-100(마름) ~ 100(근육).'],Appearance_FemaleLeanLimits:['여자 살집 범위','-100(앙상) ~ 100(통통).'],
Appearance_MaleFitLimits:['남자 근육 범위'],Appearance_MaleLeanLimits:['남자 살집 범위'],
Appearance_MonitorPhysique:['체형 범위 지키기','청소년·어른의 근육·살집을 위 범위 안으로 맞춰요.'],
Appearance_ParentAppearanceVariance:['부모 닮음 오차(±%)'],Appearance_UseParentAppearance:['청소년이 부모 체형 닮기'],
Appearance_UseParentFacialDetails:['부모 얼굴 피부 디테일 물려받기'],Appearance_UseParentSkinTones:['부모 피부색 하나 그대로','섞지 않고 부모 중 한 명의 커스텀 피부색을 써요.'],
CAS_AutoCelebrityWalkstyle:['유명인 걸음걸이 자동','명성 4단계가 되면 유명인 걸음걸이로.'],CAS_BypassBlueBabies:['파란 아기 막기','아기 피부가 파랑·초록·보라가 되지 않게 해요.'],
CAS_Trait_Blacklist:['무작위로 안 줄 특성','무작위·나이 들 때 붙지 않게 할 특성 목록.'],CAS_Pet_Trait_Blacklist:['무작위로 안 줄 반려동물 특성'],
Full_Edit_CAS:['CAS 전체 편집 모드','CAS 수정을 열 때 cas.fulleditmode를 켜요.'],
/* Dresser */
Dresser_ChangeOutfitAfterCareerF:['여자 퇴근 뒤 갈아입을 옷','비우면 작업복 그대로.'],Dresser_ChangeOutfitAfterCareerM:['남자 퇴근 뒤 갈아입을 옷','비우면 작업복 그대로.'],
Dresser_CleanBathingOutfit:['목욕 옷 자동 정리','열 때 기본 몸 부위로 되돌려요.'],Dresser_CopyPasteFacepaint:['메이크업 복사 때 페이스페인트도'],
Dresser_CustomItemsOnly:['CC 아이템만 대상','정리할 때 CC만 봐요(느려짐).'],
Dresser_FacialHairAges:['수염이 생길 수 있는 연령','',m(AG.slice(4))],Dresser_FacialHairPercent:['나이 들 때 수염 생길 확률(연령별 %)'],
Dresser_IncludeDarkFormMakeup:['어둠 형태에도 메이크업 규칙'],Dresser_IncludeDarkFormOutfits:['어둠 형태 옷도 정리'],
Dresser_MakeupAges:['메이크업 허용 연령','고르지 않은 연령은 메이크업이 지워져요.',m(AG.slice(4))],
Dresser_MakeupGenders:['메이크업 허용 성별','',m(GD)],Dresser_MakeupIncludesFacePaint:['메이크업 지우기에 페이스페인트 포함'],
Dresser_MakeupOutfits:['메이크업 규칙 적용 옷','',m(OUT)],Dresser_MaximumMultipleOutfits:['옷 종류별 최대 벌 수'],
Dresser_MultipleOutfitAges:['여러 벌 받을 연령','',m(AG.slice(3))],Dresser_MultipleOutfitGenders:['여러 벌 받을 성별','',m(GD)],
Dresser_OnlyUseSavedOutfits:['저장된 옷만 쓰기'],Dresser_PercentMultipleOutfits:['새 심이 여러 벌 받을 확률(%)'],
Dresser_PercentUseCustomSkinTone:['새 NPC 커스텀 피부색 확률(%)'],Dresser_ReplaceSituationOutfits:['상황 옷 바꾸기','이상한 상황 옷(파티 등)을 다른 옷으로 바꿔요.'],
Dresser_RunMakeupCheck:['메이크업 정기 검사','0·2·4일에 메이크업 규칙대로 더하고 지워요.'],Dresser_RunOnAgeUp:['나이 들 때 Dresser 정리할 연령','',m(AG.slice(4))],
Dresser_SituationUseStandardOutfits:['상황에서 저장된 옷 입기','무작위 옷 대신 심의 원래 옷.'],
/* Tuner */
Tuner_AllowMonsterUnderBed:['침대 밑 괴물','끄면 괴물과 유아 악몽이 없어요.'],Tuner_AllowMoodDeath:['감정으로 죽음','끄면 극단적인 감정으로 죽지 않아요.'],
Tuner_AllowMultipleBFFs:['단짝 여러 명'],Tuner_AllowTeenAskMoveIn:['청소년 동거 제안'],
Tuner_ArchiveInteractions:['끝난 자율 행동 기록'],Tuner_MaximumArchive:['자율 행동 기록 최대 수'],
Tuner_AutoClean:['자율 청소'],Tuner_AutoFlirty:['자율 추파','끄면 스스로 하는 추파·로맨스 행동이 없어요.'],Tuner_AutoGarden:['자율 정원 가꾸기'],
Tuner_AutoMarriage:['자율 결혼'],Tuner_AutoMean:['자율 못된 행동'],Tuner_AutoMischief:['자율 장난'],Tuner_AutoProposal:['자율 청혼·데이트 신청'],Tuner_AutoRepair:['자율 수리'],
Tuner_Child_Baby_Care:['어린이가 아기 돌보기'],Tuner_Child_Pay_Bills:['어린이가 청구서 내기'],
Tuner_DisableWitnessDeath:['죽음 구경 끄기','근처 심이 죽음을 보러 몰려오지 않아요.'],
Tuner_FriendlyAskSingle:['「애인 있어?」를 친근한 대화로'],Tuner_FriendlyStayNight:['「자고 가」를 친근한 대화로'],
Tuner_InstantUpgrade:['업그레이드 즉시','부품 없이 바로 업그레이드돼요.'],Tuner_KissesAlwaysAvailable:['키스 항상 가능','기분·대기시간 상관없이.'],
Tuner_StopRandomFlirting:['무작위 추파 막기','「자율 추파」보다 우선해요.'],
MotiveDecay_Sims:['심 욕구 감소 속도(%)','100 = 보통, 0 = 줄지 않음.'],MotiveDecay_Vampires:['뱀파이어 욕구 감소 속도(%)'],
MotiveDecay_Cats:['고양이 욕구 감소 속도(%)'],MotiveDecay_Dogs:['개 욕구 감소 속도(%)'],MotiveDecay_Horses:['말 욕구 감소 속도(%)'],
Put_Away_Books_Fix:['숙제 다 하면 인벤토리로'],Teleport_Sims_Overlap:['순간이동한 심을 겹쳐 놓기'],
Game_Time_Speed:['게임 시간 속도','심 시간과 실제 시간 비율. 클수록 하루가 길어져요. MCCC도 바꾸지 말라고 권해요.'],
Allow_Teen_Parenting:['청소년도 육아 스킬'],
/* Cleaner */
Cleaner_BypassFamilyGhosts:['가족 유령은 정리 안 함'],Cleaner_CleanCulled:['지워진·유령 심 매주 정리','0일 자정에.'],
Cleaner_CleanPetRelationships:['반려동물 관계 정리 기준','MCCC 메뉴 약자(Z·C·A·F).'],Cleaner_CleanRelationships:['관계 정리 대상','두 값: 어느 심 / 어느 관계 단계(MCCC 메뉴 약자).'],
Cleaner_CleanupMultiRelations:['가족 사이 배우자 관계 정리','가계도가 꼬이는 걸 막아요.'],Cleaner_DetailLogging:['자세한 정리 기록'],
Cleaner_LeaveRelationshipCount:['남길 관계 수','관계가 이 수가 되면 정리를 멈춰요.'],
Cleaner_MatchGlasses:['안경을 모든 옷에','목욕·잠옷·수영복 빼고.'],Cleaner_MatchMedicalDevices:['의료 기기를 모든 옷에'],
Cleaner_SyncHouseholdNames:['가구 이름을 성에 맞추기'],Cleaner_SyncMarriedNames:['부부 성 맞추기'],
/* 클럽 */
Club_BypassPlayedHouseholds:['클럽 채우기에서 플레이한 가구 제외'],Club_ClubMemberCount:['클럽 최대 인원','최대 50(일부는 클럽 특전 필요).'],
Club_MaximumClubCount:['한 심이 들 수 있는 클럽 수'],Club_MonitorMembers:['빈 클럽 자리 자동 채우기'],Club_OpenMemberSlots:['비워 둘 클럽 자리','0~7.'],
Show_ClubMonitorNotifications:['클럽 가입 알림'],
/* 직업·스킬 */
Career_ChildrenQuitSchool:['어린이 학교 그만두기 명령'],Career_TeensQuitSchool:['청소년 학교 그만두기 명령'],
Career_Decay_Ratio_SecretSociety:['비밀 결사 진행도 감소(%)'],Career_Difficulty_Adjustment:['직업 진행 속도','-50(느리게) ~ 10(빠르게).'],
Career_FillCareerInactiveOnly:['직업 배정에서 플레이한 가구 제외'],Career_Homework_Speed:['학교 숙제 속도','-3 ~ 50.'],
Career_LimitNS:['동네 이야기 직업 변화 제한'],Career_University_Difficulty_Adjustment:['대학 진행 속도','-50 ~ 10.'],Career_University_Homework_Speed:['대학 과제 속도','-3 ~ 50.'],
Skill_Cheats_Bypass:['스킬 치트에서 뺄 스킬'],Skill_Difficulty_Adjustment:['스킬 오르는 속도','-50(느리게) ~ 10(빠르게).'],
Skill_Difficulty_Blacklist:['속도 조정에서 뺄 스킬'],Skill_Difficulty_Whitelist:['속도 조정할 스킬만'],Skill_Freeze_List:['안 오르게 멈출 스킬'],
Fame_Difficulty_Adjustment:['명성 오르는 속도','-50 ~ 10.'],LifeSkill_Difficulty_Adjustment:['성품 가치관 속도','-50 ~ 10.'],
Prestige_Difficulty_Adjustment:['가문 명성 오르는 속도','-50 ~ 10.'],
Decay_Ratio_Fame:['명성 감소 속도(%)','100 = 보통, 0 = 안 줄어듦.'],Decay_Ratio_Prestige:['가문 명성 감소 속도(%)','0 ~ 500.'],
/* 돈 */
Bill_AutoPay:['청구서 자동 납부'],Bill_Amount_Percent:['집 청구서 조정(%)','0 = 그대로, 음수면 줄고 양수면 늘어요.'],Bill_AmountPercentApartment:['아파트 청구서 조정(%)'],
Pay_Child_Support_Percent:['양육비 비율(%)','아이 한 명당, 재산 기준(1~1000).'],
Pay_Child_Support_Type:['양육비 내는 경우','',s([['N','안 냄'],['A','모두'],['M','결혼했던 부모'],['U','결혼 안 한 부모']])],
Inherit_Sim_Type:['상속하는 심','죽을 때 재산을 배우자·자녀에게 남길 심 종류(MCCC 메뉴 약자, 0 = 안 함).'],Inherit_Spouse_First:['배우자가 먼저 상속'],
/* 자동 저장 */
Autosave_Enabled:['자동 저장 켜기'],Autosave_IntervalAmount:['저장 간격','아래 단위로 몇 번마다(최대 24).'],
Autosave_IntervalType:['저장 간격 단위','RH = 실제 시간(기본). 심 시간·심 날·알람 전도 있는데 약자는 MCCC 메뉴에서 고르는 걸 권해요.'],
Autosave_MaxSaveNumber:['돌려 쓸 저장 칸 수','최대 10.'],Autosave_Name:['자동 저장 이름','뒤에 번호가 붙어요.'],
Autosave_HexSlotNumber:['시작 저장 슬롯 번호(16진수)'],Autosave_ShowConfirmation:['저장 전에 물어보기'],Show_AutosaveNotifications:['자동 저장 알림'],
/* 치트 */
BB_Debug_Objects_Enabled:['bb.showhiddenobjects 항상 켜기','디버그 물건 보이기.'],BB_Free_Build_Enabled:['무료 건축(freebuild) 항상'],
BB_Ignore_Unlocks_Enabled:['잠금 물건 항상 보이기'],BB_Move_Objects_Enabled:['moveobjects 항상 켜기'],BB_Show_Live_Objects:['showliveeditobjects 항상'],
Testing_Cheats_Enabled:['testingcheats 항상 켜기'],Debug_Cheats_Enabled:['Shift 메뉴에 디버그 명령'],
/* 알림·메뉴 */
Headline_Effects_Enabled:['머리 위 효과','끄면 게임을 켤 때마다 플럼밥·말풍선·생각풍선 같은 머리 위 효과를 숨겨요.'],
Hover_Effects_Enabled:['마우스 올림 테두리','끄면 물건·심에 마우스를 올렸을 때 나오는 테두리를 숨겨요.'],
Show_Notifications:['MCCC 알림 전체','끄면 아래 알림 설정이 모두 꺼져요.'],
Show_AgeUpNotificationType:['나이 듦 알림','',m(AUD)],Show_NPCBirthdayNotifications:['NPC 생일 미리 알림'],
Show_VersionCheckNotification:['MCCC 새 버전 확인','N = 안 함 (게임 업데이트 때만·항상도 있어요).'],
Show_Sim_Menu_Type:['심 MCCC 메뉴','A = 항상, ASH = Shift 누를 때만, N = 안 보임. (S·SSH·R은 MCCC 메뉴의 다른 선택지)'],
Show_Cheats_Menu_Type:['우편함 치트 메뉴','',s(MENU)],Show_Computer_Menu_Type:['컴퓨터 MCCC 메뉴','안 보임이면 명령어(mc_settings)로만.',s(MENU)],
Show_Gnome_Menu_Type:['정원 요정 메뉴','항상 / Shift 누를 때만 / 안 보임. N = 안 보임.'],
Silence_Phone_Texts:['휴대폰 문자 조용히','',s([['A','모두'],['F','축제만'],['N','안 함']])],
Logging_Enabled:['로그 남기기','mc_cmd_center.log 파일에.'],Logging_Append:['로그 이어 쓰기','켤 때마다 새로 쓰지 않고 이어서.'],Logging_LessLENotes:['오류(LE) 알림 줄이기','부지마다 첫 번째만.'],
Bypass_Sim_Menus:['숨길 심 메뉴'],Maximum_Rename_Length:['이름 최대 글자 수','성·이름 각각.'],
Pause_on_Zone:['화면 이동 때 일시정지']};

/* ---------- 상태 ---------- */
const MC={a:'',cfg:null,orig:null,txt:'',path:null,mtime:0,ini:null,iniOrig:null,iniTxt:'',iniM:0,q:'',g:'',chg:false,err:'',busy:false,pet:false};
const J=v=>JSON.stringify(v);
const isNumObj=v=>v&&typeof v=='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x=='number');
async function findCfg(dir,pre,dep){for await(const[n,h]of dir.entries()){if(h.kind==='file'&&n.toLowerCase()==='mc_settings.cfg')return pre+n;}
  for await(const[n,h]of dir.entries()){if(h.kind==='directory'&&dep<6){const r=await findCfg(h,pre+n+'/',dep+1);if(r)return r}}return null}
async function fh(parts){const a=parts.split('/'),nm=a.pop();return (await dirAt(S.root,a,false)).getFileHandle(nm)}
/* 설정 파일 찾기: ① 이 PC에 기억한 파일 ② Mods 바로 안 ③ Mods 하위 폴더 — 못 찾으면 직접 고르기 */
let MCP=null;
function mcLoad(force){if(MCP)return MCP;if(!force&&(MC.cfg||MC.err))return Promise.resolve();
  MCP=(async()=>{MC.busy=true;MC.err='';MC.cfg=null;
  try{try{const f=await (await S.root.getFileHandle('Options.ini')).getFile();MC.iniTxt=await f.text();MC.iniM=f.lastModified;MC.ini=iniParse(MC.iniTxt);MC.iniOrig={...MC.ini}}catch(e){MC.ini=null}
    let h=null,where='';
    try{const k=await idb.get('mc:fh');if(k&&(await k.queryPermission({mode:'read'}))==='granted'){await k.getFile();h=k;where=k.name}}catch(e){}
    const mods=await S.root.getDirectoryHandle('Mods');
    if(!h){try{h=await mods.getFileHandle('mc_settings.cfg');where='Mods/mc_settings.cfg'}catch(e){}}
    if(!h){say('MCCC 설정 파일을 찾는 중…');const p=await findCfg(mods,'',0);if(p){h=await fh('Mods/'+p);where='Mods/'+p}}
    if(!h){MC.err='Mods 폴더에서 mc_settings.cfg를 못 찾았어요.';return}
    await readCfg(h,where)}
  catch(e){MC.err='설정 파일을 못 읽었어요 ('+(e.name||'')+': '+e.message+')'}
  finally{MC.busy=false;MCP=null;say('')}})();return MCP}
async function readCfg(h,where){const f=await h.getFile();const t=await f.text();let j;
  try{j=JSON.parse(t.replace(/^﻿/,''))}catch(e){throw new Error('파일 내용이 JSON이 아니에요 — '+e.message)}
  MC.h=h;MC.txt=t;MC.mtime=f.lastModified;MC.path=where;MC.cfg=j;MC.orig=JSON.parse(J(j))}
async function pickCfg(){if(!window.showOpenFilePicker)return alert('이 브라우저는 파일 고르기를 못 해요. PC 크롬·엣지에서 열어 주세요.');
  let h;try{let st;try{st=await S.root.getDirectoryHandle('Mods')}catch(e){}[h]=await showOpenFilePicker({startIn:st||'documents',types:[{description:'MCCC 설정',accept:{'application/json':['.cfg']}}],excludeAcceptAllOption:false})}catch(e){return}
  try{if((await h.requestPermission({mode:'readwrite'}))!=='granted')return alert('파일을 고칠 권한이 필요해요.');
    await readCfg(h,h.name+' (직접 고름)');MC.err='';try{await idb.set('mc:fh',h)}catch(e){}rerender()}catch(e){alert('읽지 못했어요: '+e.message)}}
function iniParse(t){const o={};t.split(/\r?\n/).forEach(l=>{const x=l.match(/^\s*([^=\[\s][^=]*?)\s*=\s*(.*?)\s*$/);if(x)o[x[1]]=x[2]});return o}
function iniWrite(t,o){const nl=t.includes('\r\n')?'\r\n':'\n';const done=new Set();
  let r=t.split(/\r?\n/).map(l=>{const x=l.match(/^(\s*)([^=\[\s][^=]*?)(\s*=\s*)(.*?)\s*$/);if(x&&x[2] in o){done.add(x[2]);return x[1]+x[2]+x[3]+o[x[2]]}return l}).join(nl);
  for(const k in o)if(!done.has(k))r=r.replace(/(\[options\][^\n]*\n)/i,`$1${k} = ${o[k]}${nl}${nl}`);return r}
const changed=()=>MC.cfg?Object.keys(MC.cfg).filter(k=>J(MC.cfg[k])!==J(MC.orig[k])):[];
const iniChanged=()=>MC.ini?['modsdisabled','scriptmodsenabled'].filter(k=>MC.ini[k]!==MC.iniOrig[k]):[];
const grpOf=k=>GROUPS.find(g=>g[2](k))[0];
/* ---------- 누구에게 영향? me 내 심 / npc NPC만 / all 모두 / game 게임 전체 / q 애매 ---------- */
const WHO={me:['내 심','플레이하는 심(가구)에만 영향'],npc:['NPC만','플레이하지 않는 심에게만 — 게임이 알아서 굴리는 이야기 진행'],all:['모두','내 심과 NPC 모두'],game:['게임 전체','심과 상관없는 게임·화면 설정'],q:['?','어느 쪽인지 확실하지 않음']};
const AUDX={npc:/^Pregnancy_((Cat|Dog|Horse)?AgePercentage|AllowAffairsPercent|AutoMarryPercent|AllowHomeless|Bypass\w+|DaysToRun|FlagGenderPreferencePercent|InsiminateGenders|LimitNS|NSAdopt\w+|OnlyNSPregnancy|(OppositeSex|SameSex)AdoptionPercent|SameSexPercentage|Pet(AgeToRun|AllowHomeless|PartnerAge|MaxHouseholdChildren)|MaxHouseholdChildren|RelationshipOnly|SameOccultOnly|SeedSimAges|TargetSimAges|Use(AttractionValues|FrameForGender|GenderPreference|SameAgeGroup|TraitsForPregnancy)|OccupancyType|AgeUpDaysLimit|EnforceFamily|Adoption(Ages|PercentMale)|RequireCASPregnancy)$|^Occult_(AbductionAllowNPC|Maximum\w+|VampireSkillOnAgeUp)$|^Dresser_(MultipleOutfit\w+|PercentMultipleOutfits|MaximumMultipleOutfits|PercentUseCustomSkinTone|SituationUseStandardOutfits|ReplaceSituationOutfits)$|^Career_(FillCareerInactiveOnly|LimitNS)$|^Club_(MonitorMembers|OpenMemberSlots|BypassPlayedHouseholds)$|^Cleaner_(CleanCulled|BypassFamilyGhosts)$|^Allow_NS_Deaths$|^Population_BypassCulling$/,
  me:/^Pregnancy_(PauseOnPlayableLabor|NameInactive\w+)$|^Bill_|^Population_BarNights$/,
  all:/^Decay_Ratio_|^(Friendship|Romance)_Difficulty|^Sim_Death_Only_On_Lot$|^Marriage_ManualRenameSpouses$|^Club_(MaximumClubCount|ClubMemberCount)$|^Occult_AgePercentage$/,
  game:/^Population_(MaxSimsInZone|NumAdjustLot|AllowNoClowns|ReaperStopStalking|RandomChallenge\w+)$|^Maximum_Household_Size$|^Dresser_(CustomItemsOnly|CopyPasteFacepaint)$|^Tuner_(ArchiveInteractions|MaximumArchive)$|^Cleaner_DetailLogging$|^Neighborhood_|^Teleport_|^Game_Time_Speed$|^Full_Edit_CAS$|^Skill_Cheats_Bypass$/,
  q:/^Cleaner_(CleanRelationships|CleanPetRelationships|LeaveRelationshipCount)$|^RelationshipCullingType$|^Adopt_/};
const AUDG={age:'all',preg:'all',woohoo:'all',marr:'npc',rel:'npc',pop:'npc',occ:'all',look:'all',dress:'all',tuner:'all',clean:'all',club:'npc',career:'all',money:'all',save:'game',cheat:'game',ui:'game',etc:'game'};
const AUDQ={Cleaner_CleanRelationships:'정리 대상을 고르는 값에 따라 내 심의 관계도 지워질 수 있어요.',Cleaner_CleanPetRelationships:'정리 대상을 고르는 값에 따라 달라요.',Cleaner_LeaveRelationshipCount:'관계 정리가 어느 심에게 적용되느냐에 따라 달라요.',RelationshipCullingType:'관계 정리는 주로 NPC 쪽이지만 내 심의 오래된 관계도 정리될 수 있어요.',Adopt_Neglected_Child:'방치된 아이가 내 가구 아이일 수도, NPC 가구 아이일 수도 있어요.',Adopt_No_Caregiver:'보호자가 모두 죽은 가구라면 내 가구에도 해당될 수 있어요.'};
const audOf=k=>{if(/^Show_|^Silence_|^Logging_/.test(k))return'game';for(const a of['q','npc','me','game','all'])if(AUDX[a].test(k))return a;return AUDG[grpOf(k)]||'q'};
const audB=k=>{const a=audOf(k);return`<span class="aud a-${a}" title="${E(WHO[a][1]+(AUDQ[k]?' — '+AUDQ[k]:''))}">${WHO[a][0]}</span>`};
const RACE={Alien:'외계인',Hybrid:'혼혈 외계인',Human:'사람',Vampire:'뱀파이어',Mermaid:'인어',Witch:'마법사',Werewolf:'늑대인간',Fairy:'요정'},WK={AF:'성인 여자',AM:'성인 남자',EF:'노년 여자',EM:'노년 남자',TF:'청소년 여자',TM:'청소년 남자',YAF:'청년 여자',YAM:'청년 남자'};
function auto(k){let x=k.match(/^Occult_CustomPregnancy([A-Z][a-z]+)([A-Z][a-z]+)$/);if(x)return[`아기 확률 — ${RACE[x[1]]||x[1]} + ${RACE[x[2]]||x[2]}`,'「초자연 아기 확률 직접 정하기」를 켜야 적용돼요.'];
  x=k.match(/^Appearance_DefaultWalkstyle_(\w+)$/);if(x)return[`기본 걸음걸이 — ${WK[x[1]]||x[1]}`,'비우면 심즈4 기본 걸음걸이. 이름은 MCCC 메뉴에서 고르는 걸 권해요.'];return null}
const lab=k=>(L[k]||auto(k)||[])[0]||k,dsc=k=>(L[k]||auto(k)||[])[1]||'',opt=k=>(L[k]||[])[2];

/* ---------- 칸 그리기 ---------- */
function inp(path,v){const p=E(path);
  if(typeof v=='boolean')return`<label class=mcsw><input type=checkbox data-mp="${p}" ${v?'checked':''}><span>${v?'켬':'끔'}</span></label>`;
  if(typeof v=='number')return`<input type=number class=mcn data-mp="${p}" value="${v}" step=any>`;
  return`<input class=mct data-mp="${p}" value="${E(v)}">`}
function codes(k,v){const o=opt(k);if(!o||typeof v!='string')return'';const cur=v.split(',').map(x=>x.trim()).filter(x=>x!=='');
  return`<span class=mcc>${o.o.map(([c,l])=>`<button class="${(o.m?cur.includes(c):v===c)?'on':''}" data-a=mcode data-k="${E(k)}" data-c="${E(c)}" data-m=${o.m}>${E(l)}<i>${E(c===''?'—':c)}</i></button>`).join('')}</span>`}
function field(k){const v=MC.cfg[k],ch=J(v)!==J(MC.orig[k]);let body;
  if(/^AgeSpan/.test(k)&&isNumObj(v)){const ks=STGO.filter(s=>s in v).concat(Object.keys(v).filter(s=>!STGO.includes(s)));
    body=`<div class=mcrow>${ks.map(s=>`<label class=mcl><span>${STG[s]||s}</span>${inp(k+'.'+s,v[s])}</label>`).join('')}</div>`}
  else if(k=='Occult_OccultTypeAgeMultiplier'){body=`<table class=mctb><tr><th></th>${['어린이','청소년','청년','성인','노년'].map(x=>`<th>${x}</th>`).join('')}</tr>${Object.keys(v).map(t=>`<tr><th>${OCT[t]||t}</th>${v[t].map((n,i)=>`<td>${inp(k+'.'+t+'.'+i,n)}</td>`).join('')}</tr>`).join('')}</table>`}
  else if(k=='Occult_OccultTypeMaximumAge'){body=`<div class=mcrow>${Object.keys(v).map(t=>`<label class=mcl><span>${OCT[t]||t}</span><select data-mp="${k}.${t}">${[['0','정상 노화'],...AG.slice(3)].map(([c,l])=>`<option value="${c}" ${v[t]==c?'selected':''}>${l}</option>`).join('')}</select></label>`).join('')}</div>`}
  else if(/^Occult_CustomPregnancy/.test(k)&&typeof v=='string'){const a=v.split(',');body=`<div class=mcrow>${a.map((n,i)=>`<label class=mcl><span>${OCP[i]||i+1}</span><input type=number class=mcn data-mpc="${k}" data-i=${i} value="${n.trim()}"></label>`).join('')}</div><div class=mut style="font-size:11px">-1 = 해당 없음, 나머지는 그 종족 아기가 나올 확률(%). 남는 확률은 사람 아기.</div>`}
  else if(k=='Pregnancy_PercentWeights'){body=`<table class=mctb><tr><th>최대</th>${[1,2,3,4,5,6].map(n=>`<th>${n}명</th>`).join('')}</tr>${Object.keys(v).map(r=>`<tr><th>${r}명</th>${[0,1,2,3,4,5].map(i=>`<td>${i<v[r].length?inp(k+'.'+r+'.'+i,v[r][i]):''}</td>`).join('')}</tr>`).join('')}</table>`}
  else if(isNumObj(v)){body=`<div class=mcrow>${Object.keys(v).map(s=>`<label class=mcl><span>${({F:'여자',M:'남자'})[s]||STG[s]||s}</span>${inp(k+'.'+s,v[s])}</label>`).join('')}</div>`}
  else if(v&&typeof v=='object')body=`<textarea class=mcj data-mj="${E(k)}" rows=2>${E(JSON.stringify(v))}</textarea>`;
  else if(typeof v=='string'&&/^-?\d+(,-?\d+)+$/.test(v)&&!opt(k)){body=`<div class=mcrow>${v.split(',').map((n,i)=>`<input type=number class="mcn sm" data-mpc="${E(k)}" data-i=${i} value="${n}">`).join('')}</div>`}
  else body=(opt(k)&&typeof v=='string'?inp(k,v).replace('class=mct','class="mct sm"'):inp(k,v))+codes(k,v);
  return`<div class="mcf${ch?' chg':''}" data-k="${E(k)}"><div class=mch><b>${E(lab(k))}</b>${audB(k)}<code>${E(k)}</code>${ch?`<button class=lk data-a=mcundo data-k="${E(k)}">되돌리기</button>`:''}</div>${dsc(k)||AUDQ[k]?`<div class=mcd>${E(dsc(k))}${AUDQ[k]?`<span class=audq> ? ${E(AUDQ[k])}</span>`:''}</div>`:''}<div class=mcb>${body}</div></div>`}

/* ---------- 수명 한눈에 표 ---------- */
function ageTable(){const c=MC.cfg,cols=[['AgeSpanShort','짧게'],['AgeSpanNormal','보통'],['AgeSpanLong','길게']].filter(x=>c[x[0]]);if(!cols.length)return'';
  const cur={0:'짧게',1:'보통',2:'길게'}[MC.ini&&MC.ini.simssetagespeed];
  return`<div class=mcbox><div class=mcbh><b>사람 수명 (날)</b><span class=mut>빈칸·0 = 게임 기본값${cur?` · 게임 수명 설정은 지금 <b style="color:var(--ac)">${cur}</b>(Options.ini 기준)`:''}</span></div>
   <table class="mctb age"><tr><th></th>${cols.map(([k,l])=>`<th class="${l==cur?'cur':''}">${l}</th>`).join('')}</tr>
   ${STGO.map(s=>`<tr><th>${STG[s]}</th>${cols.map(([k,l])=>`<td class="${l==cur?'cur':''}${J(c[k][s])!==J(MC.orig[k][s])?' chg':''}">${s in c[k]?`<input type=number min=0 max=4000 class=mcn data-mp="${k}.${s}" value="${c[k][s]||''}" placeholder="기본">`:''}</td>`).join('')}</tr>`).join('')}</table>
   <div class=bar><span class=mut style="font-size:12px">한꺼번에:</span><button data-a=mcage data-k=n2all>보통 → 짧게·길게에 복사</button><button data-a=mcage data-k=x2>전부 ×2</button><button data-a=mcage data-k=h2>전부 ÷2</button><button data-a=mcage data-k=clr>전부 기본값으로</button></div>
   <div class=mut style="font-size:11.5px;margin-top:6px">· 「노년」은 노인으로 지내는 날수(죽을 때까지)예요. · MCCC는 게임 수명 설정(짧게·보통·길게)에 맞는 줄을 써요.</div></div>`}
function quick(){const c=MC.cfg,ini=MC.ini,on=ini&&ini.modsdisabled=='0'&&ini.scriptmodsenabled=='1';
  return`<div class=mcbox><div class=mcbh><b>게임 모드 허용 (Options.ini)</b>${ini?`<span class=st style="color:${on?'var(--ac)':'var(--bad)'}">${on?'켜져 있어요 ✓':'꺼져 있어요'}</span>`:'<span class=mut>Options.ini를 못 찾았어요</span>'}</div>
   ${ini?`<div class=lkrow><label><input type=checkbox data-ini=modsdisabled ${ini.modsdisabled=='0'?'checked':''}> 사용자 지정 콘텐츠·모드 허용</label><label><input type=checkbox data-ini=scriptmodsenabled ${ini.scriptmodsenabled=='1'?'checked':''}> 스크립트 모드 허용</label>${on?'':'<button class=pri data-a=mcmodson>둘 다 켜기</button>'}</div>
   <div class=mut style="font-size:11.5px;margin-top:6px">게임 업데이트 뒤 꺼지면 여기서 켜고 저장한 다음 게임을 켜세요. (업데이트 직후엔 망가진 모드가 있을 수 있으니 MCCC 등 스크립트 모드가 새 버전인지 확인하세요)</div>`:''}</div>
   <div class=mcbox><div class=mcbh><b>자주 쓰는 것</b></div>${['Headline_Effects_Enabled','Hover_Effects_Enabled','Use_Random_Aging','AgeStopHuman','Sims_Are_Immortal'].filter(k=>k in c).map(field).join('')}
   <div class=mut style="font-size:11.5px">· 플럼밥만 숨기는 건 Default.ini 자동 고침 파일이 계속 맡아요. 「머리 위 효과」를 끄면 말풍선까지 같이 숨겨져요.</div></div>${ageTable()}`}

/* ---------- 화면 ---------- */
function renderMCTool(){$('#tool').innerHTML=`<input type=search id=mcq placeholder="설정 찾기" title="한국어·영어 이름·설명에서 찾아요" value="${E(MC.q)}"><select id=mcg><option value="">모든 묶음</option>${GROUPS.map(([k,l])=>`<option value=${k} ${MC.g==k?'selected':''}>${l}</option>`).join('')}</select>
  <select id=mca title="누구에게 영향이 가는 설정인지"><option value="">영향: 모두 보기</option>${Object.keys(WHO).map(a=>`<option value=${a} ${MC.a==a?'selected':''}>${WHO[a][0]}${a=='npc'?' (이야기 진행)':''}</option>`).join('')}</select><label class=mcchk><input type=checkbox id=mcchg ${MC.chg?'checked':''}> 바꾼 것만</label><span class=mut id=cnt></span><span class=sp></span><button data-a=mcreload>파일 다시 읽기</button>`}
async function renderMC(){const g=$('#grid');g.classList.remove('swm');g.classList.add('mcm');const C=$('#cards');
  if(!MC.cfg&&!MC.err||MCP){C.innerHTML='<div class=empty>MCCC 설정 파일을 찾는 중…</div>';await mcLoad();if(S.view!='mccc')return;renderMCDet();renderSideN()}
  if(!MC.cfg){C.innerHTML=`<div class=eaempty><b>MCCC 설정</b><p>${E(MC.err||'설정 파일을 못 찾았어요.')}</p>
    <p class=mut>보통 <b>문서\\Electronic Arts\\The Sims 4\\Mods\\mc_settings.cfg</b>에 있어요. 아래 「파일 직접 고르기」로 그 파일을 한 번 골라 주면 이 PC에서 기억해요.</p>
    <div class=bar><button class=pri data-a=mcpick>파일 직접 고르기</button><button data-a=mcreload>다시 찾기</button></div></div>`;return}
  const q=MC.q.trim().toLowerCase(),chg=new Set(changed());
  const keys=Object.keys(MC.cfg).filter(k=>!HIDE(k)&&(!MC.g||grpOf(k)==MC.g)&&(!MC.chg||chg.has(k))&&(!MC.a||audOf(k)==MC.a)&&(!q||(k+' '+lab(k)+' '+dsc(k)).toLowerCase().includes(q)));
  const st=g.scrollTop;$('#cnt').textContent=keys.length+'개';
  const showQuick=!q&&!MC.g&&!MC.chg&&!MC.a;
  const by={};keys.forEach(k=>{const gr=grpOf(k);(by[gr]=by[gr]||[]).push(k)});
  C.innerHTML=`<div class=mcp>${showQuick?quick():''}${GROUPS.filter(([k])=>by[k]).map(([gk,gl])=>{
     let ks=by[gk];if(gk=='age'&&showQuick)ks=ks.filter(k=>!/^AgeSpan(Short|Normal|Long)$|^Use_Random_Aging$|^AgeStopHuman$|^Sims_Are_Immortal$/.test(k));
     if(!ks.length)return'';const pet=ks.filter(k=>/^AgeSpan(Cat|Dog|Horse)/.test(k)),rest=ks.filter(k=>!pet.includes(k));
     return`<div class=mcgh>${gl}<span class=mut>${by[gk].length}</span></div>${rest.map(field).join('')}${pet.length?`<details class=mcpet ${MC.pet||q?'open':''}><summary>반려동물 수명 (${pet.length})</summary>${pet.map(field).join('')}</details>`:''}`}).join('')||'<div class=empty>찾는 설정이 없어요</div>'}</div>`;
  g.scrollTop=S.top?0:st;S.top=0}
function renderMCDet(){const d=$('#det');if(S.view!='mccc')return;const ch=changed(),ic=iniChanged();
  d.innerHTML=`<div class=dt>MCCC · 게임 설정</div>
   <div class=kv><b>MCCC</b><span>${MC.path?`${E(MC.path)} <button class=lk data-a=mcpick>다른 파일</button><br><span class=mut style="font-size:11px">${new Date(MC.mtime).toLocaleString('ko-KR')} 파일</span>`:'<span class=mut>못 찾음</span>'}</span>
   <b>게임 설정</b><span>${MC.ini?'Options.ini':'<span class=mut>못 찾음</span>'}</span></div>
   <div class=dl>바꾼 것 ${ch.length+ic.length}개</div>
   <div class=lg2>${ic.map(k=>`<div><b>Options.ini</b><br>${k=='modsdisabled'?'모드 허용':'스크립트 모드 허용'}: ${(k=='modsdisabled'?MC.ini[k]=='0':MC.ini[k]=='1')?'끔 → 켬':'켬 → 끔'}</div>`).join('')}${ch.map(k=>`<div><b>${E(lab(k))}</b> <span class=mut style="font-size:10.5px">${E(k)}</span><br>${diffTxt(k)}</div>`).join('')||(ic.length?'':'<div class=mut>아직 없어요</div>')}</div>
   <div class=bar style="flex-direction:column;align-items:stretch;gap:6px;margin-top:12px"><button class=pri data-a=mcsave ${ch.length+ic.length?'':'disabled'}>저장</button><button data-a=mcrevert ${ch.length+ic.length?'':'disabled'}>바꾼 것 모두 취소</button></div>
   <p class=mut style="font-size:11.5px;line-height:1.6;margin-top:12px">· <b>게임을 끈 상태에서</b> 저장하세요. 게임이 켜져 있으면 MCCC가 끌 때 자기 설정으로 다시 덮어쓸 수 있어요.<br>
   · 처음 저장할 때 원래 파일을 <b>${ODIR}/mccc/</b>에 한 번 보관해요(mc_settings_원본.txt — 되돌릴 땐 이름을 mc_settings.cfg로 바꿔 Mods에 넣으면 돼요).<br>· 이름은 sscc가 한국어로 옮긴 것이라 바람별 님 한글화와 조금 다를 수 있어요. 원래 이름(영어)을 같이 적어 두었어요.<br>
   · 회색 글씨 약자(A·N·YA 등)는 MCCC 파일에 실제로 적히는 값이에요.</p>`}
const short=v=>{const s=typeof v=='object'?JSON.stringify(v):String(v);return s===''?'(비움)':v===true?'켬':v===false?'끔':s.length>60?s.slice(0,60)+'…':s};
function diffTxt(k){const a=MC.orig[k],b=MC.cfg[k];
  if(isNumObj(a)&&isNumObj(b))return Object.keys(b).filter(s=>a[s]!==b[s]).map(s=>`${STG[s]||({F:'여자',M:'남자'})[s]||s} ${/^AgeSpan/.test(k)&&!a[s]?'기본':a[s]} → ${/^AgeSpan/.test(k)&&!b[s]?'기본':b[s]}`).join(', ');
  return`<span class=mut>${E(short(a))}</span> → ${E(short(b))}`}
function renderSideN(){const n=document.querySelector('#side [data-a=view][data-k=mccc] .n');if(n)n.textContent=changed().length+iniChanged().length||''}

/* ---------- 값 바꾸기 ---------- */
function setPath(path,val){const a=path.split('.'),k=a.shift();if(!a.length){MC.cfg[k]=val;return k}let o=MC.cfg[k];while(a.length>1)o=o[a.shift()];const last=a[0];o[Array.isArray(o)?+last:last]=val;return k}
function getPath(path){const a=path.split('.');let o=MC.cfg;for(const p of a)o=o[Array.isArray(o)?+p:p];return o}
function touch(k){const f=document.querySelector(`.mcf[data-k="${CSS.escape(k)}"]`);const ch=J(MC.cfg[k])!==J(MC.orig[k]);
  if(f){f.classList.toggle('chg',ch);const h=f.querySelector('.mch');const u=h.querySelector('[data-a=mcundo]');if(ch&&!u)h.insertAdjacentHTML('beforeend',`<button class=lk data-a=mcundo data-k="${E(k)}">되돌리기</button>`);if(!ch&&u)u.remove()}
  renderMCDet();renderSideN()}
function onInput(e){const t=e.target;if(S.view!='mccc')return;
  if(t.dataset.mp){const old=getPath(t.dataset.mp);let v;
    if(t.type=='checkbox'){v=t.checked;const sp=t.nextElementSibling;if(sp)sp.textContent=v?'켬':'끔'}
    else if(t.type=='number'){if(t.value===''&&/^AgeSpan/.test(t.dataset.mp))v=0;else{v=parseFloat(t.value);if(isNaN(v))return}}
    else v=typeof old=='number'?parseFloat(t.value):t.value;
    const k=setPath(t.dataset.mp,v);if(t.closest('td'))t.closest('td').classList.toggle('chg',J(getPath(t.dataset.mp))!==J(pathOrig(t.dataset.mp)));
    if(t.classList.contains('mct')){const cc=t.parentElement.querySelector('.mcc');if(cc)cc.outerHTML=codes(k,MC.cfg[k])}
    return touch(k)}
  if(t.dataset.mpc){const k=t.dataset.mpc,a=String(MC.cfg[k]).split(',');a[+t.dataset.i]=t.value===''?'0':String(parseFloat(t.value));MC.cfg[k]=a.join(',');return touch(k)}
  if(t.dataset.mj){try{MC.cfg[t.dataset.mj]=JSON.parse(t.value);t.style.outlineColor='';touch(t.dataset.mj)}catch(x){t.style.outline='1px solid var(--bad)'}return}
  if(t.dataset.ini){MC.ini[t.dataset.ini]=t.dataset.ini=='modsdisabled'?(t.checked?'0':'1'):(t.checked?'1':'0');renderMCDet();renderSideN()}}
function pathOrig(path){const a=path.split('.');let o=MC.orig;for(const p of a)o=o==null?o:o[Array.isArray(o)?+p:p];return o}
document.addEventListener('input',onInput);document.addEventListener('change',e=>{if(e.target.tagName=='SELECT'&&e.target.dataset.mp)onInput(e);
  if(e.target.id=='mcg'){MC.g=e.target.value;S.top=1;renderMC()}if(e.target.id=='mca'){MC.a=e.target.value;S.top=1;renderMC()}if(e.target.id=='mcchg'){MC.chg=e.target.checked;S.top=1;renderMC()}});
let QT=null;document.addEventListener('input',e=>{if(e.target.id=='mcq'){MC.q=e.target.value;clearTimeout(QT);QT=setTimeout(()=>{S.top=1;renderMC()},180)}});
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('mcpet'))MC.pet=e.target.open},true);

async function onClick(a,b){const k=b.dataset.k;
  switch(a){
  case'mcode':{const o=opt(k),c=b.dataset.c;let v=MC.cfg[k];
    if(b.dataset.m=='1'){let cur=v.split(',').map(x=>x.trim()).filter(x=>x!=='');
      if(c=='0')cur=cur.includes('0')?[]:['0'];else{cur=cur.filter(x=>x!='0');cur=cur.includes(c)?cur.filter(x=>x!=c):[...cur,c]}
      cur=o.o.map(x=>x[0]).filter(x=>cur.includes(x)).concat(cur.filter(x=>!o.o.some(y=>y[0]==x)));v=cur.length?cur.join(','):(o.o.some(x=>x[0]=='0')?'0':'')}
    else v=c;MC.cfg[k]=v;const f=b.closest('.mcf');f.outerHTML=field(k);return touch(k)}
  case'mcundo':MC.cfg[k]=JSON.parse(J(MC.orig[k]));return rerender();
  case'mcage':{const c=MC.cfg,K=['AgeSpanShort','AgeSpanNormal','AgeSpanLong'].filter(x=>c[x]);
    if(k=='n2all'){for(const x of K)if(x!='AgeSpanNormal')for(const s in c[x])c[x][s]=c.AgeSpanNormal[s]}
    else if(k=='clr'){for(const x of K)for(const s in c[x])c[x][s]=0}
    else{const f=k=='x2'?2:.5,n=K.some(x=>Object.values(c[x]).some(v=>v>0));if(!n)return alert('먼저 날수를 넣어 주세요. (전부 기본값이면 배수를 곱할 수 없어요)');for(const x of K)for(const s in c[x])c[x][s]=Math.min(4000,Math.round(c[x][s]*f))}
    return rerender()}
  case'mcmodson':MC.ini.modsdisabled='0';MC.ini.scriptmodsenabled='1';return rerender();
  case'mcrevert':if(!confirm('바꾼 것을 모두 취소할까요?'))return;MC.cfg=JSON.parse(J(MC.orig));if(MC.ini)MC.ini={...MC.iniOrig};return rerender();
  case'mcreload':if((changed().length||iniChanged().length)&&!confirm('저장 안 한 변경이 사라져요. 다시 읽을까요?'))return;$('#cards').innerHTML='<div class=empty>MCCC 설정 파일을 찾는 중…</div>';await mcLoad(1);if(!MC.cfg)alert(MC.err||'못 찾았어요.');return rerender();
  case'mcpick':return pickCfg();
  case'mcsave':return mcSave()}}
function rerender(){renderMC();renderMCDet();renderSideN()}
async function backup(name,txt){const d=await dirAt(S.root,[ODIR,'mccc'],true);try{await d.getFileHandle(name);return}catch(e){}const w=await (await d.getFileHandle(name,{create:true})).createWritable();await w.write(txt);await w.close()}
async function mcSave(){const ch=changed(),ic=iniChanged();if(!ch.length&&!ic.length)return;if(!(await needWrite()))return;if(ch.length&&(await MC.h.queryPermission({mode:'readwrite'}))!=='granted'&&(await MC.h.requestPermission({mode:'readwrite'}))!=='granted')return alert('설정 파일을 고칠 권한이 필요해요.');
  try{if(ch.length){const h=MC.h,f=await h.getFile();
      if(f.lastModified!==MC.mtime&&!confirm('그사이 MCCC 설정 파일이 바뀌었어요(게임이 켜져 있었나요?).\n지금 내용으로 덮어쓸까요? 「취소」를 누르면 저장하지 않아요.'))return;
      await backup('mc_settings_원본.txt',MC.txt);let txt=JSON.stringify(MC.cfg,null,4);if(MC.txt.includes('\r\n'))txt=txt.replace(/\n/g,'\r\n');if(/\r?\n$/.test(MC.txt))txt+=MC.txt.includes('\r\n')?'\r\n':'\n';const w=await h.createWritable();await w.write(txt);await w.close();
      MC.txt=txt;MC.mtime=(await h.getFile()).lastModified;MC.orig=JSON.parse(txt)}
    if(ic.length){const h=await S.root.getFileHandle('Options.ini');await backup('Options_원본.txt',MC.iniTxt);const o={};ic.forEach(k=>o[k]=MC.ini[k]);
      const txt=iniWrite(MC.iniTxt,o);const w=await h.createWritable();await w.write(txt);await w.close();MC.iniTxt=txt;MC.iniOrig={...MC.ini}}
    say(`저장했어요 (MCCC ${ch.length}개${ic.length?' · 모드 허용':''})`);rerender()}
  catch(e){alert('저장하지 못했어요: '+e.message)}}
G.MCUI={renderMC,renderMCTool,renderMCDet,onClick,count:()=>MC.cfg?changed().length+iniChanged().length:0,_:MC,_L:L,_G:GROUPS,_iniWrite:iniWrite,_iniParse:iniParse};
})(window);
addEventListener('beforeunload',e=>{if(window.MCUI&&MCUI.count()){e.preventDefault();e.returnValue=''}});
