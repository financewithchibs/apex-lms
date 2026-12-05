-- AQM s.10 / Appendix A: evidence per dimension and matters not yet verified.
alter table public.lesson_reviews
  add column evidence jsonb not null default '{}'::jsonb check (jsonb_typeof(evidence) = 'object'),
  add column unverified_matters text not null default '';

-- Rejection conditions are the nine AQM s.4.3 codes.
alter table public.lesson_reviews
  add constraint lesson_reviews_rejection_codes check (
    rejection_conditions <@ array['technical_inaccuracy', 'incorrect_treatment', 'standards_misinterpretation',
      'syllabus_omission', 'fabricated_reference', 'outdated_requirement', 'narration_slide_contradiction',
      'copyright', 'fake_past_question']::text[]
  );
