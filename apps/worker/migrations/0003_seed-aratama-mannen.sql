-- Migration number: 0003 	 2026-04-05T04:58:33.117Z
-- 新玉地区・万年地区 シードデータ

-- 新玉地区
INSERT INTO regions (id, name, calendar_url) VALUES
  ('odawara-aratama', '小田原市 新玉地区', 'https://www.city.odawara.kanagawa.jp/field/envi/refuse/gomi_c/p41007.html');

INSERT INTO garbage_types (id, region_id, name, color) VALUES
  ('aratama-moserugomi',   'odawara-aratama', '燃せるごみ',             '#FF6B35'),
  ('aratama-kami-nuno',    'odawara-aratama', '紙・布類',               '#4ECDC4'),
  ('aratama-petbottle',    'odawara-aratama', 'ペットボトル',           '#45B7D1'),
  ('aratama-tray-plastic', 'odawara-aratama', 'トレー・プラスチック容器', '#96CEB4'),
  ('aratama-kan',          'odawara-aratama', 'かん類',                 '#FFEAA7'),
  ('aratama-bin',          'odawara-aratama', 'びん類',                 '#DDA0DD'),
  ('aratama-mosenai',      'odawara-aratama', '燃せないごみ',           '#95A5A6'),
  ('aratama-tokushu',      'odawara-aratama', '特殊ごみ',              '#E74C3C');

-- 万年地区
INSERT INTO regions (id, name, calendar_url) VALUES
  ('odawara-mannen', '小田原市 万年地区', 'https://www.city.odawara.kanagawa.jp/field/envi/refuse/gomi_c/p41007.html');

INSERT INTO garbage_types (id, region_id, name, color) VALUES
  ('mannen-moserugomi',   'odawara-mannen', '燃せるごみ',             '#FF6B35'),
  ('mannen-kami-nuno',    'odawara-mannen', '紙・布類',               '#4ECDC4'),
  ('mannen-petbottle',    'odawara-mannen', 'ペットボトル',           '#45B7D1'),
  ('mannen-tray-plastic', 'odawara-mannen', 'トレー・プラスチック容器', '#96CEB4'),
  ('mannen-kan',          'odawara-mannen', 'かん類',                 '#FFEAA7'),
  ('mannen-bin',          'odawara-mannen', 'びん類',                 '#DDA0DD'),
  ('mannen-mosenai',      'odawara-mannen', '燃せないごみ',           '#95A5A6'),
  ('mannen-tokushu',      'odawara-mannen', '特殊ごみ',              '#E74C3C');
