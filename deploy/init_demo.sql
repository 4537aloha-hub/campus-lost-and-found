-- 演示数据初始化（幂等：可重复执行）
-- 账户均为虚构演示账号；清理脚本见 clean_demo.sql

INSERT INTO users (student_id, username, password, role, status)
SELECT 'demo_admin', '演示管理员', '$2b$10$L.cvxB5PYI.wYgs9EPiiPuXTphylVHTaXGJaBk6tRwi34QIa2ACA2', 'admin', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE student_id='demo_admin');
INSERT INTO users (student_id, username, password, role, status)
SELECT 'demo_user', '李小华', '$2b$10$ILbQUBlVtiB.47MmROTPJee/atOlWfw5HAnCKx9R/UcE718dzb8Ji', 'student', 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE student_id='demo_user');

INSERT INTO banners (title, image_url, sort, status) SELECT * FROM (SELECT '校园失物招领平台' AS t, 'https://lnf-api.naruseshiroha.top/uploads/banners/demo_banner_1.png' u, 1 s, 1 st) v WHERE NOT EXISTS (SELECT 1 FROM banners WHERE title=v.t);
INSERT INTO banners (title, image_url, sort, status) SELECT '失物请到这里登记','https://lnf-api.naruseshiroha.top/uploads/banners/demo_banner_2.png',2,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM banners WHERE title='失物请到这里登记');
INSERT INTO banners (title, image_url, sort, status) SELECT '拾金不昧 校园更美','https://lnf-api.naruseshiroha.top/uploads/banners/demo_banner_3.png',3,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM banners WHERE title='拾金不昧 校园更美');

INSERT INTO announcements (title, content, status, is_top, priority) SELECT '平台使用说明','发布失物/招领信息后需经管理员审核通过方可在首页展示。聊天功能需双方在站内发起会话。',1,1,3 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='平台使用说明');
INSERT INTO announcements (title, content, status, is_top, priority) SELECT '期末自习室物品提醒','期末季自习室人流增多，请保管好随身电脑、耳机等贵重物品，离开时请检查座位。',1,0,2 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='期末自习室物品提醒');
INSERT INTO announcements (title, content, status, is_top, priority) SELECT '招领认领流程','认领物品请通过站内聊天与发布者联系，约定时间地点当面核对后由发布者确认认领。',1,0,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='招领认领流程');
INSERT INTO announcements (title, content, status, is_top, priority) SELECT '【活动】失物招领宣传周','本周在第一食堂门口设宣传摊位，欢迎大家了解平台使用方法。',1,0,2 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='【活动】失物招领宣传周');
INSERT INTO announcements (title, content, status, is_top, priority) SELECT '【活动】拾金不昧之星评选','每月评选拾金不昧之星，欢迎大家踊跃登记招领信息。',1,0,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='【活动】拾金不昧之星评选');
INSERT INTO announcements (title, content, status, is_top, priority) SELECT '【活动】开学季失物集中认领','开学两周内在体育馆集中认领假期拾获物品，请携带学生证。',1,0,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE title='【活动】开学季失物集中认领');

-- 失物 10 条（已审核）
INSERT INTO items (user_id, title, description, picture, category_id, sub_category_id, location, contact, type, status, audit_status)
SELECT u.id, v.column_0, v.column_1, v.column_2, c.id, s.id, v.column_5, '站内聊天联系', 'lost', 'unclaimed', 1
FROM users u
JOIN (VALUES
  ROW('丢失：黑色保温水杯','在三教201自习室丢失黑色保温杯，杯身有星星贴纸','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_1.png','生活用品','水杯','第三教学楼'),
  ROW('丢失：蓝白折叠雨伞','图书馆西门雨伞架上的蓝白折叠伞不见了','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_2.png','生活用品','雨伞','图书馆'),
  ROW('丢失：校园卡','一食堂到教学楼路上可能掉了校园卡','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_3.png','证件卡类','校园卡','第一食堂附近'),
  ROW('丢失：黑色短款钱包','操场看台丢失黑色钱包，卡已挂失','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_4.png','箱包钱包','钱包','操场'),
  ROW('丢失：高等数学教材','丢失高数上册教材，书角有蓝色标记','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_5.png','学习用品','书籍','第二教学楼'),
  ROW('丢失：白色无线耳机','丢失白色无线耳机充电盒','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_6.png','电子产品','耳机','体育馆'),
  ROW('丢失：钥匙串','丢失银色钥匙串，挂有狮子玩偶','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_7.png','生活用品','钥匙','宿舍区篮球场'),
  ROW('丢失：灰色双肩书包','丢失灰色书包，内有笔记本和文具','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_8.png','箱包钱包','书包','第三食堂'),
  ROW('丢失：红框眼镜','丢失红框近视眼镜，装在黑色眼镜盒里','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_9.png','衣物配饰','眼镜','实验楼'),
  ROW('丢失：充电宝','丢失黑色充电宝，表面有划痕','https://lnf-api.naruseshiroha.top/uploads/items/demo_lost_10.png','电子产品','充电器','校车停靠点')
) v
JOIN categories c ON c.name = v.column_3
JOIN sub_categories s ON s.name = v.column_4 AND s.category_id = c.id
WHERE u.student_id = 'demo_user'
  AND NOT EXISTS (SELECT 1 FROM items i WHERE i.title = v.column_0);

-- 招领 10 条（已审核）
INSERT INTO items (user_id, title, description, picture, category_id, sub_category_id, location, contact, type, status, audit_status)
SELECT u.id, v.column_0, v.column_1, v.column_2, c.id, s.id, v.column_5, '站内聊天联系', 'found', 'unclaimed', 1
FROM users u
JOIN (VALUES
  ROW('拾获：黑色保温水杯','在第三教学楼201教室拾获黑色水杯，请描述特征认领','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_1.png','生活用品','水杯','第三教学楼'),
  ROW('拾获：绿色长柄雨伞','图书馆门口拾获绿色长柄伞一把','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_2.png','生活用品','雨伞','图书馆'),
  ROW('拾获：学生证','拾获学生证一张，请通过聊天联系核对','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_3.png','证件卡类','校园卡','第一食堂'),
  ROW('拾获：棕色手提包','操场东侧拾获棕色手提包一个','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_4.png','箱包钱包','手提包','操场'),
  ROW('拾获：笔记本电脑','自习室拾获笔记本电脑一台，认领需描述外观','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_5.png','电子产品','平板','第二教学楼'),
  ROW('拾获：白色耳机','体育馆更衣室拾获白色无线耳机','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_6.png','电子产品','耳机','体育馆'),
  ROW('拾获：黑色笔记本','拾获黑色硬皮笔记本，内页有手写笔记','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_7.png','学习用品','笔记本','实验楼'),
  ROW('拾获：米色围巾','校车停靠点拾获米色围巾一条','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_8.png','衣物配饰','衣服','校车停靠点'),
  ROW('拾获：白色帆布包','三食堂门口拾获白色帆布包','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_9.png','箱包钱包','书包','第三食堂'),
  ROW('拾获：粉色水壶','宿舍区篮球场拾获粉色水壶','https://lnf-api.naruseshiroha.top/uploads/items/demo_found_10.png','生活用品','水杯','宿舍区')
) v
JOIN categories c ON c.name = v.column_3
JOIN sub_categories s ON s.name = v.column_4 AND s.category_id = c.id
WHERE u.student_id = 'demo_user'
  AND NOT EXISTS (SELECT 1 FROM items i WHERE i.title = v.column_0);
