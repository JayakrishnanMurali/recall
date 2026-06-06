-- Calibration capture (PRD §07 — metacognition). Before the external judge
-- rules, the candidate predicts whether their answer clears the bar. Comparing
-- the prediction to the verdict surfaces OVERCONFIDENCE — the blind spot that
-- sinks solo prep ("I thought I was ready"). Interview failure is usually a
-- calibration failure, so we make it measurable.
alter table approaches
  add column if not exists predicted_sound boolean;   -- did they expect "sound"?

alter table attempts
  add column if not exists predicted_pass boolean;     -- did they expect hire+?
