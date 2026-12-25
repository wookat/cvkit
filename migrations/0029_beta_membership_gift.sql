-- 0029: 公测阶段免费赠送 Pro / Max 体验会员支持（与 Z Account 权益平滑叠加，取最高等级）
ALTER TABLE user_state ADD COLUMN beta_gift_tier TEXT DEFAULT NULL;
ALTER TABLE user_state ADD COLUMN beta_gift_expires_at INTEGER DEFAULT NULL;
