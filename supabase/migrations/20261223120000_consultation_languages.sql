-- Consultations are offered in English, Filipino and Urdu. Arabic and Persian stay valid for older records.
ALTER TABLE public.consultants DROP CONSTRAINT consultants_languages_check,
  ADD CONSTRAINT consultants_languages_check CHECK (languages <@ ARRAY['en','fil','ur','ar','fa']::text[] AND cardinality(languages) > 0);
ALTER TABLE public.leads DROP CONSTRAINT leads_preferred_language_check,
  ADD CONSTRAINT leads_preferred_language_check CHECK (preferred_language IS NULL OR preferred_language IN ('en','fil','ur','ar','fa'));
ALTER TABLE public.appointments DROP CONSTRAINT appointments_language_check,
  ADD CONSTRAINT appointments_language_check CHECK (language IN ('en','fil','ur','ar','fa'));
