-- 校园失物招领系统 基础分类初始化（幂等：可重复执行，不产生重复数据）
-- 适配实际表结构：categories(id,name,sort) / sub_categories(id,name,category_id)
-- 不新增任何字段；执行: mysql campus_lost_and_found < init_categories.sql

-- 一级分类
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '电子产品', 1) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '电子产品');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '证件卡类', 2) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '证件卡类');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '学习用品', 3) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '学习用品');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '生活用品', 4) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '生活用品');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '衣物配饰', 5) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '衣物配饰');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '箱包钱包', 6) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '箱包钱包');
INSERT INTO categories (name, sort)
SELECT * FROM (SELECT '其他物品', 7) AS v
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = '其他物品');

-- 二级分类（通过父分类名关联，幂等）
INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '手机' name UNION SELECT '耳机' UNION SELECT '平板' UNION SELECT '充电器') s
JOIN categories c ON c.name = '电子产品'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);

INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '校园卡' name UNION SELECT '身份证' UNION SELECT '银行卡') s
JOIN categories c ON c.name = '证件卡类'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);

INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '书籍' name UNION SELECT '笔记本' UNION SELECT '文具') s
JOIN categories c ON c.name = '学习用品'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);

INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '水杯' name UNION SELECT '雨伞' UNION SELECT '钥匙') s
JOIN categories c ON c.name = '生活用品'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);

INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '衣服' name UNION SELECT '帽子' UNION SELECT '眼镜') s
JOIN categories c ON c.name = '衣物配饰'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);

INSERT INTO sub_categories (name, category_id)
SELECT s.name, c.id FROM (SELECT '书包' name UNION SELECT '钱包' UNION SELECT '手提包') s
JOIN categories c ON c.name = '箱包钱包'
WHERE NOT EXISTS (SELECT 1 FROM sub_categories sc WHERE sc.name = s.name AND sc.category_id = c.id);
