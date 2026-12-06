-- 演示数据清理脚本（幂等，可重复执行）：仅删除带 demo 标记的数据
DELETE FROM chat_messages WHERE session_id IN (SELECT id FROM chat_sessions WHERE user1_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user')) OR user2_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user')));
DELETE FROM chat_sessions WHERE user1_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user')) OR user2_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user'));
DELETE FROM item_images WHERE item_id IN (SELECT id FROM items WHERE user_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user')));
DELETE FROM claims WHERE applicant_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user')) OR receiver_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user'));
DELETE FROM activities WHERE user_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user'));
DELETE FROM items WHERE user_id IN (SELECT id FROM users WHERE student_id IN ('demo_admin','demo_user'));
DELETE FROM banners WHERE title IN ('校园失物招领平台','失物请到这里登记','拾金不昧 校园更美');
DELETE FROM announcements WHERE title LIKE '【活动】%' OR title IN ('平台使用说明','期末自习室物品提醒','招领认领流程');
DELETE FROM email_codes WHERE email LIKE 'demo%@example.com';
DELETE FROM users WHERE student_id IN ('demo_admin','demo_user');
