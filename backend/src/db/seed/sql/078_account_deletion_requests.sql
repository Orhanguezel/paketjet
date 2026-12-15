-- Hesap silme talepleri (magaza uyumu: uygulama ici + web uzerinden baslatilabilir).
-- Talep -> admin incelemesi -> anonimlestirme. Odeme/satin alma/sozlesme kayitlari yasal saklama
-- geregi SILINMEZ; anonimlestirilmis kullanici kimligine bagli kalir. Additive, tekrar calistirilabilir.
CREATE TABLE IF NOT EXISTS account_deletion_requests (
  id                 CHAR(36)      NOT NULL,
  user_id            CHAR(36)      NOT NULL,
  status             ENUM('pending','cancelled','rejected','completed') NOT NULL DEFAULT 'pending',
  source             VARCHAR(16)   NOT NULL DEFAULT 'web',
  reason             VARCHAR(500)  DEFAULT NULL,
  requested_at       DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  due_at             DATETIME(3)   NOT NULL,
  cancelled_at       DATETIME(3)   DEFAULT NULL,
  reviewed_by        CHAR(36)      DEFAULT NULL,
  reviewed_at        DATETIME(3)   DEFAULT NULL,
  review_note        VARCHAR(500)  DEFAULT NULL,
  completed_at       DATETIME(3)   DEFAULT NULL,
  retention_summary  JSON          DEFAULT NULL,
  -- Kullanici basina tek acik talep: yalniz 'pending' satirda dolu olur, UNIQUE NULL'lari saymaz.
  -- (MySQL, uretilmis kolonun kaynagina ON UPDATE CASCADE FK izin vermez; kullanici id degismez.)
  pending_user_id    CHAR(36) AS (IF(status = 'pending', user_id, NULL)) STORED,
  created_at         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_account_deletion_pending_user (pending_user_id),
  KEY idx_account_deletion_user (user_id),
  KEY idx_account_deletion_status_due (status, due_at),
  CONSTRAINT fk_account_deletion_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
