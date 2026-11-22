BEGIN;

-- Use the same lock as dashboard model activation and training.
SELECT pg_advisory_xact_lock(938526001);
SELECT pg_advisory_xact_lock(938526002);

-- Register the bundled artifact using its original metrics from waf_db2.dump.
INSERT INTO training_modelversion
    (version, accuracy, percision, recall, model_path, is_active, trained_at)
SELECT 4, 0.7315014720314034, 0.8100774998962942, 0.7315014720314034,
       'models/model_v4_waf.json.gz', false, DATE '2026-08-11'
WHERE NOT EXISTS (SELECT 1 FROM training_modelversion WHERE version = 4);

WITH target AS (
    SELECT id FROM training_modelversion WHERE version = 4 ORDER BY id DESC LIMIT 1
)
UPDATE training_modelversion AS m
SET is_active = (m.id = target.id)
FROM target
WHERE m.is_active OR m.id = target.id;

SELECT version, is_active
FROM training_modelversion
WHERE is_active;

COMMIT;
