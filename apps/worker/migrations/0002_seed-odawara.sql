-- Migration number: 0002 	 2026-03-30T09:15:57.221Z
-- 小田原市 シードデータ

-- 小田原市の地区を登録（まず豊川地区から）
INSERT INTO regions (id, name, calendar_url) VALUES
  ('odawara-toyokawa', '小田原市 豊川地区', 'https://www.city.odawara.kanagawa.jp/field/envi/refuse/gomi_c/p41007.html');

-- ごみ種類マスタ（小田原市共通）
INSERT INTO garbage_types (id, region_id, name, color) VALUES
  ('odawara-moserugomi',   'odawara-toyokawa', '燃せるごみ',             '#FF6B35'),
  ('odawara-kami-nuno',    'odawara-toyokawa', '紙・布類',               '#4ECDC4'),
  ('odawara-petbottle',    'odawara-toyokawa', 'ペットボトル',           '#45B7D1'),
  ('odawara-tray-plastic', 'odawara-toyokawa', 'トレー・プラスチック容器', '#96CEB4'),
  ('odawara-kan',          'odawara-toyokawa', 'かん類',                 '#FFEAA7'),
  ('odawara-bin',          'odawara-toyokawa', 'びん類',                 '#DDA0DD'),
  ('odawara-mosenai',      'odawara-toyokawa', '燃せないごみ',           '#95A5A6'),
  ('odawara-tokushu',      'odawara-toyokawa', '特殊ごみ',              '#E74C3C');
