-- ============================================
-- Licence Activation Date Update Script
-- Generated: 2026-07-17T13:24:48.656Z
-- Total updates: 41
-- ============================================

-- IMPORTANT: Review this script before execution!
-- Make a backup of licence15s table first:
-- CREATE TABLE licence15s_backup AS SELECT * FROM licence15s;

BEGIN;

-- Licence: 60792ff2-1e3b-4e19-8265-1c9ee1019451
-- HWID: A4A78919
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-06-10 (from CSV)
-- Current activation date: 2026-05-28
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/41283
UPDATE licence15s SET 
    activation_date = 1781049600,
    changed_at = 1784294688
WHERE uuid = '60792ff2-1e3b-4e19-8265-1c9ee1019451';

-- Licence: a4f22147-2c0e-4bfc-9f5a-2586e8cda9a5
-- HWID: D86EA592
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-06-11 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос временной лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/41471
UPDATE licence15s SET 
    activation_date = 1781136000,
    changed_at = 1784294688
WHERE uuid = 'a4f22147-2c0e-4bfc-9f5a-2586e8cda9a5';

-- Licence: f92342d6-ce7a-4c8f-a769-09dd29b2b4a6
-- HWID: 2518A40E
-- User: Travinskaya.AA
-- Organisation: ОАО "РЖД" ГВЦ
-- New activation date: 2026-06-15 (from CSV)
-- Current activation date: 2026-06-15
-- Comment: Запрос временной лицензии для тестирования сервера https://lk.pangeo-gorizont.ru/#ticket/zoom/41655
UPDATE licence15s SET 
    activation_date = 1781481600,
    changed_at = 1784294688
WHERE uuid = 'f92342d6-ce7a-4c8f-a769-09dd29b2b4a6';

-- Licence: 898a2c3a-925e-43cf-b0fe-99f39d5ed64c
-- HWID: 22A2665D
-- User: Travinskaya.AA
-- Organisation: ООО "ТРАНСНЕФТЬ-ДАЛЬНИЙ ВОСТОК"
-- New activation date: 2026-06-15 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Запрос временной лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/41587
UPDATE licence15s SET 
    activation_date = 1781481600,
    changed_at = 1784294688
WHERE uuid = '898a2c3a-925e-43cf-b0fe-99f39d5ed64c';

-- Licence: e4ba99fb-bb04-4241-906b-eaa6615d7be0
-- HWID: FAA6845F
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-УРАЛ"
-- New activation date: 2026-06-17 (from CSV)
-- Current activation date: 2026-06-17
-- Comment: Замена хоста https://lk.pangeo-gorizont.ru/#ticket/zoom/41814
UPDATE licence15s SET 
    activation_date = 1781654400,
    changed_at = 1784294688
WHERE uuid = 'e4ba99fb-bb04-4241-906b-eaa6615d7be0';

-- Licence: 82ff4f94-81af-4fb5-a3da-723cd844451e
-- HWID: 154D3B5E
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-УРАЛ"
-- New activation date: 2026-06-17 (from CSV)
-- Current activation date: 2026-06-17
-- Comment: Замена лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/41814
UPDATE licence15s SET 
    activation_date = 1781654400,
    changed_at = 1784294688
WHERE uuid = '82ff4f94-81af-4fb5-a3da-723cd844451e';

-- Licence: d64e3220-ca13-4936-ba4a-569a556ab130
-- HWID: D5E0C3D9
-- User: Travinskaya.AA
-- Organisation: ООО "ТРАНСНЕФТЬ-ТЕХНОЛОГИИ"
-- New activation date: 2026-06-17 (from CSV)
-- Current activation date: 2026-06-23
-- Comment: Запрос продления лицензий для тестирования в ЦОД https://lk.pangeo-gorizont.ru/#ticket/zoom/41786
UPDATE licence15s SET 
    activation_date = 1781654400,
    changed_at = 1784294688
WHERE uuid = 'd64e3220-ca13-4936-ba4a-569a556ab130';

-- Licence: 24e35647-602d-49df-812d-908905d9ae2f
-- HWID: D7578FE8
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-06-18 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Запрос временных лицензий https://lk.pangeo-gorizont.ru/#ticket/zoom/41879
UPDATE licence15s SET 
    activation_date = 1781740800,
    changed_at = 1784294688
WHERE uuid = '24e35647-602d-49df-812d-908905d9ae2f';

-- Licence: a7fb7ab1-174b-4af0-8a58-804d6d585832
-- HWID: 76EDFBD2
-- User: Travinskaya.AA
-- Organisation: АО "ТОМЗЭЛ"
-- New activation date: 2026-06-22 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Запрос для обновления на свидетеле https://lk.pangeo-gorizont.ru/#ticket/zoom/42204
UPDATE licence15s SET 
    activation_date = 1782086400,
    changed_at = 1784294688
WHERE uuid = 'a7fb7ab1-174b-4af0-8a58-804d6d585832';

-- Licence: 722da8fc-e294-43ed-9ca8-d1b4f21f5246
-- HWID: 8A9B64EC
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ДРУЖБА"
-- New activation date: 2026-06-22 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Запрос постоянной лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/42238
UPDATE licence15s SET 
    activation_date = 1782086400,
    changed_at = 1784294688
WHERE uuid = '722da8fc-e294-43ed-9ca8-d1b4f21f5246';

-- Licence: 117e1fc5-2945-4fd7-a8b0-4468f67e750f
-- HWID: 345B03E9
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СЕВЕР"
-- New activation date: 2026-06-22 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Запрос лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/42251
UPDATE licence15s SET 
    activation_date = 1782086400,
    changed_at = 1784294688
WHERE uuid = '117e1fc5-2945-4fd7-a8b0-4468f67e750f';

-- Licence: 968ec3df-0976-4b9f-8406-edb7f8b457e7
-- HWID: 8C2BD419
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ЗАПАДНАЯ СИБИРЬ"
-- New activation date: 2026-06-23 (from CSV)
-- Current activation date: 2025-07-09
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/42377
UPDATE licence15s SET 
    activation_date = 1782172800,
    changed_at = 1784294688
WHERE uuid = '968ec3df-0976-4b9f-8406-edb7f8b457e7';

-- Licence: a2fa91b0-6e06-4178-a2c6-509e60056bae
-- HWID: 5B88BBF6
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-УРАЛ"
-- New activation date: 2026-06-23 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Лицензия на СГУ https://lk.pangeo-gorizont.ru/#ticket/zoom/42362
UPDATE licence15s SET 
    activation_date = 1782172800,
    changed_at = 1784294688
WHERE uuid = 'a2fa91b0-6e06-4178-a2c6-509e60056bae';

-- Licence: d40582e2-1cab-4ec0-b5a0-8c2c1af58889
-- HWID: 87E7976E
-- User: Travinskaya.AA
-- Organisation: ООО "ИК "Хост"
-- New activation date: 2026-06-23 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос лицензии для тестирования https://lk.pangeo-gorizont.ru/#ticket/zoom/42388
UPDATE licence15s SET 
    activation_date = 1782172800,
    changed_at = 1784294688
WHERE uuid = 'd40582e2-1cab-4ec0-b5a0-8c2c1af58889';

-- Licence: b08d3658-55e8-4647-9ac1-2f33bb9ac464
-- HWID: 8F50AA31
-- User: Travinskaya.AA
-- Organisation: ООО "ТРАНСНЕФТЬЭЛЕКТРОСЕТЬСЕРВИС"
-- New activation date: 2026-06-23 (from CSV)
-- Current activation date: 2026-06-24
-- Comment: Временная лицензия для обновления https://lk.pangeo-gorizont.ru/#ticket/zoom/42355
UPDATE licence15s SET 
    activation_date = 1782172800,
    changed_at = 1784294688
WHERE uuid = 'b08d3658-55e8-4647-9ac1-2f33bb9ac464';

-- Licence: 6274f89d-aa6b-461e-bc0a-f092f82d2c98
-- HWID: CB8D9070
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СЕВЕР"
-- New activation date: 2026-06-24 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Замена F72550C4 на CB8D9070 https://lk.pangeo-gorizont.ru/#ticket/zoom/42473
UPDATE licence15s SET 
    activation_date = 1782259200,
    changed_at = 1784294688
WHERE uuid = '6274f89d-aa6b-461e-bc0a-f092f82d2c98';

-- Licence: 590b0a0b-798e-428b-890d-a319ed99371a
-- HWID: FCB77CC1
-- User: Travinskaya.AA
-- Organisation: ООО "ТРАНСНЕФТЬ-ТЕХНОЛОГИИ"
-- New activation date: 2026-06-24 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос временной лицензии для тестирования сервера https://lk.pangeo-gorizont.ru/#ticket/zoom/42446
UPDATE licence15s SET 
    activation_date = 1782259200,
    changed_at = 1784294688
WHERE uuid = '590b0a0b-798e-428b-890d-a319ed99371a';

-- Licence: a61da274-beab-4e8b-9253-bed54dcc82f3
-- HWID: 34CA8235
-- User: Travinskaya.AA
-- Organisation: АО "ГИПРОТРУБОПРОВОД"
-- New activation date: 2026-06-29 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/42891
UPDATE licence15s SET 
    activation_date = 1782691200,
    changed_at = 1784294688
WHERE uuid = 'a61da274-beab-4e8b-9253-bed54dcc82f3';

-- Licence: a45287a0-78dd-4f51-ae0f-204d2bef561a
-- HWID: 6538A8B2
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-06-29 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/42760
UPDATE licence15s SET 
    activation_date = 1782691200,
    changed_at = 1784294688
WHERE uuid = 'a45287a0-78dd-4f51-ae0f-204d2bef561a';

-- Licence: 540343d6-75f9-473b-9495-bc6ed96ed680
-- HWID: D1D69C74
-- User: Travinskaya.AA
-- Organisation: АО "ЧЕРНОМОРТРАНСНЕФТЬ"
-- New activation date: 2026-06-30 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/42936
UPDATE licence15s SET 
    activation_date = 1782777600,
    changed_at = 1784294688
WHERE uuid = '540343d6-75f9-473b-9495-bc6ed96ed680';

-- Licence: d6722f42-aa67-4743-be6e-a8d9a30dbf16
-- HWID: E0D18ED3
-- User: Travinskaya.AA
-- Organisation: АО "ГИПРОТРУБОПРОВОД"
-- New activation date: 2026-07-01 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос временной лицензии для СГУ https://lk.pangeo-gorizont.ru/#ticket/zoom/43190
UPDATE licence15s SET 
    activation_date = 1782864000,
    changed_at = 1784294688
WHERE uuid = 'd6722f42-aa67-4743-be6e-a8d9a30dbf16';

-- Licence: 1814df7d-cf18-4774-81ee-f3e726280cfb
-- HWID: F87C718A
-- User: Travinskaya.AA
-- Organisation: ООО "Пангео Горизонт"
-- New activation date: 2026-07-01 (from CSV)
-- Current activation date: 2025-05-19
-- Comment: тест
UPDATE licence15s SET 
    activation_date = 1782864000,
    changed_at = 1784294688
WHERE uuid = '1814df7d-cf18-4774-81ee-f3e726280cfb';

-- Licence: 088f5ccd-a14b-4b3a-9fa0-3df650f6ab7d
-- HWID: 40A47C16
-- User: Travinskaya.AA
-- Organisation: АО "ГИПРОТРУБОПРОВОД"
-- New activation date: 2026-07-03 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43474
UPDATE licence15s SET 
    activation_date = 1783036800,
    changed_at = 1784294688
WHERE uuid = '088f5ccd-a14b-4b3a-9fa0-3df650f6ab7d';

-- Licence: 4e780178-6907-4055-b6da-a3806c27c01f
-- HWID: 73D82200
-- User: dikov.pv
-- Organisation: АО "Интеграл-Аналитикс"
-- New activation date: 2026-07-03 (from CSV)
-- Current activation date: 2025-12-29
-- Comment: -
UPDATE licence15s SET 
    activation_date = 1783036800,
    changed_at = 1784294688
WHERE uuid = '4e780178-6907-4055-b6da-a3806c27c01f';

-- Licence: c938f851-86d1-4f27-ae16-ed64c680b3cd
-- HWID: EE17770C
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ДИАСКАН"
-- New activation date: 2026-07-03 (from CSV)
-- Current activation date: 2026-06-04
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43222
UPDATE licence15s SET 
    activation_date = 1783036800,
    changed_at = 1784294688
WHERE uuid = 'c938f851-86d1-4f27-ae16-ed64c680b3cd';

-- Licence: a184a0db-585e-4869-9c04-bc5f5537b6a0
-- HWID: 19F27065
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ДРУЖБА"
-- New activation date: 2026-07-03 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43473
UPDATE licence15s SET 
    activation_date = 1783036800,
    changed_at = 1784294688
WHERE uuid = 'a184a0db-585e-4869-9c04-bc5f5537b6a0';

-- Licence: 6f8c3714-0090-4103-afe8-751e06721d93
-- HWID: 331AC194
-- User: Travinskaya.AA
-- Organisation: ООО "ТРАНСНЕФТЬЭЛЕКТРОСЕТЬСЕРВИС"
-- New activation date: 2026-07-07 (from CSV)
-- Current activation date: 2023-03-27
-- Comment: Запрос на перевыдачу из-за обновления https://lk.pangeo-gorizont.ru/#ticket/zoom/43636
UPDATE licence15s SET 
    activation_date = 1783382400,
    changed_at = 1784294688
WHERE uuid = '6f8c3714-0090-4103-afe8-751e06721d93';

-- Licence: 5c4e47c4-644a-433d-a379-c75fdbd4ef08
-- HWID: 9C5C0D0E
-- User: Travinskaya.AA
-- Organisation: АО "ТОМЗЭЛ"
-- New activation date: 2026-07-08 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43649
UPDATE licence15s SET 
    activation_date = 1783468800,
    changed_at = 1784294688
WHERE uuid = '5c4e47c4-644a-433d-a379-c75fdbd4ef08';

-- Licence: c0756439-de73-46ff-9124-6923ac66f481
-- HWID: 49A233B5
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-07-08 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43741
UPDATE licence15s SET 
    activation_date = 1783468800,
    changed_at = 1784294688
WHERE uuid = 'c0756439-de73-46ff-9124-6923ac66f481';

-- Licence: 147fa71f-7183-4f9b-9b35-b60b289e7e6d
-- HWID: 1A007424
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ДРУЖБА"
-- New activation date: 2026-07-10 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/43875
UPDATE licence15s SET 
    activation_date = 1783641600,
    changed_at = 1784294688
WHERE uuid = '147fa71f-7183-4f9b-9b35-b60b289e7e6d';

-- Licence: b4f24003-9b20-4044-84f6-80225b79fc4c
-- HWID: D37C495A
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-СИБИРЬ"
-- New activation date: 2026-07-10 (from CSV)
-- Current activation date: 2026-05-18
-- Comment: Запрос на перевыдачу с временной на постоянную https://lk.pangeo-gorizont.ru/#ticket/zoom/38761
UPDATE licence15s SET 
    activation_date = 1783641600,
    changed_at = 1784294688
WHERE uuid = 'b4f24003-9b20-4044-84f6-80225b79fc4c';

-- Licence: 6edfb624-ece0-4516-9a01-222abd07e881
-- HWID: 7FB21171
-- User: Travinskaya.AA
-- Organisation: АО "ГИПРОТРУБОПРОВОД"
-- New activation date: 2026-07-14 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: Запрос https://lk.pangeo-gorizont.ru/#ticket/zoom/44094
UPDATE licence15s SET 
    activation_date = 1783987200,
    changed_at = 1784294688
WHERE uuid = '6edfb624-ece0-4516-9a01-222abd07e881';

-- Licence: 98db861b-3421-4bd1-b3ae-184be443a115
-- HWID: B30E21AF
-- User: Travinskaya.AA
-- Organisation: АО "ТРАНСНЕФТЬ-ВЕРХНЯЯ ВОЛГА"
-- New activation date: 2026-07-14 (from CSV)
-- Current activation date: 2026-07-17
-- Comment: выдача временной лицензии https://lk.pangeo-gorizont.ru/#ticket/zoom/43904
UPDATE licence15s SET 
    activation_date = 1783987200,
    changed_at = 1784294688
WHERE uuid = '98db861b-3421-4bd1-b3ae-184be443a115';

COMMIT;

-- Verification queries:
-- Check updated licences:
-- SELECT uuid, 
--        to_timestamp(activation_date) as activation_date,
--        to_timestamp(changed_at) as last_changed
-- FROM licence15s 
-- WHERE uuid IN ('60792ff2-1e3b-4e19-8265-1c9ee1019451', 'a4f22147-2c0e-4bfc-9f5a-2586e8cda9a5', 'f92342d6-ce7a-4c8f-a769-09dd29b2b4a6', '898a2c3a-925e-43cf-b0fe-99f39d5ed64c', 'e4ba99fb-bb04-4241-906b-eaa6615d7be0', '82ff4f94-81af-4fb5-a3da-723cd844451e', 'd64e3220-ca13-4936-ba4a-569a556ab130', '24e35647-602d-49df-812d-908905d9ae2f', 'a7fb7ab1-174b-4af0-8a58-804d6d585832', '722da8fc-e294-43ed-9ca8-d1b4f21f5246', '117e1fc5-2945-4fd7-a8b0-4468f67e750f', '968ec3df-0976-4b9f-8406-edb7f8b457e7', 'a2fa91b0-6e06-4178-a2c6-509e60056bae', 'd40582e2-1cab-4ec0-b5a0-8c2c1af58889', 'b08d3658-55e8-4647-9ac1-2f33bb9ac464', '6274f89d-aa6b-461e-bc0a-f092f82d2c98', '590b0a0b-798e-428b-890d-a319ed99371a', 'a61da274-beab-4e8b-9253-bed54dcc82f3', 'a45287a0-78dd-4f51-ae0f-204d2bef561a', '540343d6-75f9-473b-9495-bc6ed96ed680', 'd6722f42-aa67-4743-be6e-a8d9a30dbf16', '1814df7d-cf18-4774-81ee-f3e726280cfb', '088f5ccd-a14b-4b3a-9fa0-3df650f6ab7d', '4e780178-6907-4055-b6da-a3806c27c01f', 'c938f851-86d1-4f27-ae16-ed64c680b3cd', 'a184a0db-585e-4869-9c04-bc5f5537b6a0', '6f8c3714-0090-4103-afe8-751e06721d93', '5c4e47c4-644a-433d-a379-c75fdbd4ef08', 'c0756439-de73-46ff-9124-6923ac66f481', '147fa71f-7183-4f9b-9b35-b60b289e7e6d', 'b4f24003-9b20-4044-84f6-80225b79fc4c', '6edfb624-ece0-4516-9a01-222abd07e881', '98db861b-3421-4bd1-b3ae-184be443a115');
