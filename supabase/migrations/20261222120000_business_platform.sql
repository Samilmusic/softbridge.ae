-- =====================================================================
-- Soft Bridge business platform: consultation booking, CRM, pricing and
-- payment configuration, calculator submissions, revenue tracking, audit.
--
-- Additive only: no existing table, policy or row is changed or dropped.
-- All new tables are RLS-protected. The public website never reads or
-- writes them directly; it goes through server functions that use the
-- service role and validate input.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Helper: staff = admin or consultant
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('admin','consultant')
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

-- ---------------------------------------------------------------------
-- Consultants and availability
-- ---------------------------------------------------------------------
CREATE TABLE public.consultants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL CHECK (length(full_name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  title text,
  languages text[] NOT NULL DEFAULT ARRAY['en']::text[]
    CHECK (languages <@ ARRAY['en','ar','fa']::text[] AND cardinality(languages) > 0),
  modes text[] NOT NULL DEFAULT ARRAY['in_person','online']::text[]
    CHECK (modes <@ ARRAY['in_person','online']::text[] AND cardinality(modes) > 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Weekly working hours, expressed in Asia/Dubai local time. weekday: 0=Sunday … 6=Saturday.
-- Several rows per weekday are allowed, which is how break times are modelled.
CREATE TABLE public.consultant_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid NOT NULL REFERENCES public.consultants(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  CHECK (start_time < end_time)
);
CREATE INDEX idx_consultant_hours_c ON public.consultant_hours(consultant_id, weekday);

-- Blocked periods: holidays, leave, office closures. consultant_id NULL = whole office.
CREATE TABLE public.blocked_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultant_id uuid REFERENCES public.consultants(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_at < ends_at)
);
CREATE INDEX idx_blocked_periods_range ON public.blocked_periods(starts_at, ends_at);

-- Single-row booking configuration.
CREATE TABLE public.booking_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  slot_minutes integer NOT NULL DEFAULT 45 CHECK (slot_minutes BETWEEN 15 AND 180),
  buffer_minutes integer NOT NULL DEFAULT 15 CHECK (buffer_minutes BETWEEN 0 AND 120),
  min_notice_hours integer NOT NULL DEFAULT 12 CHECK (min_notice_hours BETWEEN 0 AND 336),
  max_days_ahead integer NOT NULL DEFAULT 45 CHECK (max_days_ahead BETWEEN 1 AND 365),
  -- In-person meetings can only be booked from this date (office opening).
  in_person_from date NOT NULL DEFAULT DATE '2026-12-25',
  online_providers text[] NOT NULL DEFAULT ARRAY['google_meet']::text[]
    CHECK (online_providers <@ ARRAY['google_meet','zoom','teams']::text[]),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.booking_settings (id) VALUES (true) ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- CRM: leads and activities
-- ---------------------------------------------------------------------
CREATE TYPE public.lead_status AS ENUM (
  'new','contacted','qualified','consultation_booked','proposal_sent','negotiation','won','lost'
);

CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (length(full_name) BETWEEN 1 AND 200),
  email text CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text CHECK (phone IS NULL OR length(phone) <= 40),
  country text,
  preferred_language text CHECK (preferred_language IS NULL OR preferred_language IN ('en','ar','fa')),
  source text NOT NULL,                 -- booking | calculator | contact | quote | demo_request | manual | …
  source_page text,
  utm jsonb NOT NULL DEFAULT '{}'::jsonb,
  service_interest text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  status public.lead_status NOT NULL DEFAULT 'new',
  assigned_consultant_id uuid REFERENCES public.consultants(id) ON DELETE SET NULL,
  estimated_value_aed numeric(12,2),
  lost_reason text,
  next_follow_up_at timestamptz,
  last_contacted_at timestamptz,
  won_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone IS NOT NULL)
);
CREATE INDEX idx_leads_status ON public.leads(status, created_at DESC);
CREATE INDEX idx_leads_email ON public.leads(lower(email));
CREATE INDEX idx_leads_followup ON public.leads(next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;

CREATE TABLE public.lead_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('note','call','email','whatsapp','meeting','status_change','system')),
  body text CHECK (body IS NULL OR length(body) <= 8000),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_lead_activities_lead ON public.lead_activities(lead_id, created_at DESC);

-- ---------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------
CREATE TYPE public.appointment_status AS ENUM ('confirmed','completed','cancelled','no_show');

CREATE SEQUENCE IF NOT EXISTS public.appointment_ref_seq START 1000;

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('SBC-' || to_char(now(),'YY') || '-' || nextval('public.appointment_ref_seq')),
  consultant_id uuid NOT NULL REFERENCES public.consultants(id) ON DELETE RESTRICT,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  mode text NOT NULL CHECK (mode IN ('in_person','online')),
  provider text CHECK (provider IS NULL OR provider IN ('google_meet','zoom','teams')),
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en','ar','fa')),
  service text CHECK (service IS NULL OR length(service) <= 160),
  full_name text NOT NULL CHECK (length(full_name) BETWEEN 1 AND 200),
  email text NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND length(email) <= 320),
  phone text NOT NULL CHECK (length(phone) BETWEEN 5 AND 40),
  requirements text CHECK (requirements IS NULL OR length(requirements) <= 4000),
  customer_timezone text CHECK (customer_timezone IS NULL OR length(customer_timezone) <= 64),
  status public.appointment_status NOT NULL DEFAULT 'confirmed',
  meeting_url text,
  calendar_event_id text,
  manage_token_hash text NOT NULL UNIQUE,   -- sha256 of the secret link token; the token itself is never stored
  internal_notes text,
  converted boolean NOT NULL DEFAULT false, -- consultation led to a sale
  converted_value_aed numeric(12,2),
  reminder_24h_sent_at timestamptz,
  reminder_2h_sent_at timestamptz,
  cancel_reason text,
  cancelled_at timestamptz,
  created_by uuid,                          -- set when staff create the booking on a customer's behalf
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (starts_at < ends_at),
  CHECK (mode = 'online' OR provider IS NULL),
  -- Double-booking prevention enforced by the database itself: a consultant can
  -- never hold two live appointments whose time ranges overlap.
  CONSTRAINT appointments_no_overlap EXCLUDE USING gist (
    consultant_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status = 'confirmed')
);
CREATE INDEX idx_appointments_time ON public.appointments(starts_at);
CREATE INDEX idx_appointments_email ON public.appointments(lower(email));
CREATE INDEX idx_appointments_lead ON public.appointments(lead_id);

CREATE TABLE public.appointment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('created','rescheduled','cancelled','completed','no_show','reminder_sent','note','updated')),
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor text NOT NULL DEFAULT 'customer',   -- customer | staff | system
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_appointment_events_a ON public.appointment_events(appointment_id, created_at);

-- ---------------------------------------------------------------------
-- Pricing and payment configuration (admin-controlled)
-- ---------------------------------------------------------------------
-- One row per fee component. Nothing is shown to the public unless it is
-- active AND has been verified by staff against a source (verified_on set)
-- AND has not passed valid_until.
CREATE TABLE public.pricing_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction_slug text NOT NULL,           -- free zone slug, or 'mainland-<emirate>'
  label text NOT NULL,
  category text NOT NULL CHECK (category IN ('government_fee','free_zone_fee','third_party_fee','service_charge')),
  amount_aed numeric(12,2) NOT NULL CHECK (amount_aed >= 0),
  unit text NOT NULL DEFAULT 'fixed' CHECK (unit IN ('fixed','per_visa','per_shareholder')),
  applies_when text NOT NULL DEFAULT 'always'
    CHECK (applies_when IN ('always','visas_0','visas_1_plus','office_flexi','office_physical','banking','tax')),
  vat_applicable boolean NOT NULL DEFAULT false,
  recurring_annually boolean NOT NULL DEFAULT false,
  source_url text,
  verified_on date,
  valid_until date,
  -- Internal only; never returned by public endpoints:
  internal_cost_aed numeric(12,2),
  min_price_aed numeric(12,2),
  notes text,
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_pricing_items_j ON public.pricing_items(jurisdiction_slug) WHERE active;

CREATE TABLE public.service_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  audience text,                               -- startup | standard | premium | industry | family | multi_company | annual_bundle | subscription
  summary text,
  price_aed numeric(12,2),
  price_prefix text NOT NULL DEFAULT 'From',   -- 'From' or ''
  billing text NOT NULL DEFAULT 'one_time' CHECK (billing IN ('one_time','monthly','annual')),
  inclusions jsonb NOT NULL DEFAULT '[]'::jsonb,
  exclusions jsonb NOT NULL DEFAULT '[]'::jsonb,
  internal_cost_aed numeric(12,2),
  min_price_aed numeric(12,2),
  active boolean NOT NULL DEFAULT false,       -- unpublished until staff approve
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Payment plans. A plan is advertised only when BOTH approved and active.
CREATE TABLE public.payment_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  deposit_percent numeric(5,2) NOT NULL DEFAULT 50 CHECK (deposit_percent BETWEEN 0 AND 100),
  installments integer NOT NULL DEFAULT 1 CHECK (installments BETWEEN 1 AND 24),
  interval_days integer NOT NULL DEFAULT 30 CHECK (interval_days BETWEEN 1 AND 365),
  min_order_aed numeric(12,2) NOT NULL DEFAULT 0,
  applies_to text NOT NULL DEFAULT 'service_charge' CHECK (applies_to IN ('service_charge','total')),
  eligibility text,
  approved boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(code) AND length(code) BETWEEN 3 AND 32),
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value numeric(12,2) NOT NULL CHECK (discount_value > 0),
  valid_from date,
  valid_until date,
  max_uses integer,
  used_count integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percent' OR discount_value <= 100)
);

-- Calculator results saved by visitors (each one is linked to a CRM lead).
CREATE SEQUENCE IF NOT EXISTS public.calc_ref_seq START 1000;
CREATE TABLE public.calculator_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE
    DEFAULT ('SBE-' || to_char(now(),'YY') || '-' || nextval('public.calc_ref_seq')),
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  input jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Revenue tracking (manual entries by staff; feeds the management dashboard)
-- ---------------------------------------------------------------------
CREATE TABLE public.revenue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  description text NOT NULL,
  service_category text NOT NULL,   -- formation | visa | pro | banking | accounting_tax | infrastructure | digital | other
  amount_aed numeric(12,2) NOT NULL CHECK (amount_aed >= 0),      -- Soft Bridge revenue (excl. pass-through fees)
  cost_aed numeric(12,2) NOT NULL DEFAULT 0 CHECK (cost_aed >= 0),
  recurring text NOT NULL DEFAULT 'none' CHECK (recurring IN ('none','monthly','annual')),
  due_date date,
  paid_at timestamptz,
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due','paid','void')),
  consultant_id uuid REFERENCES public.consultants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_revenue_entries_status ON public.revenue_entries(status, due_date);

-- ---------------------------------------------------------------------
-- Audit log and request throttling
-- ---------------------------------------------------------------------
CREATE TABLE public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_log_time ON public.audit_log(created_at DESC);

-- Rate limiting for public forms. key_hash is a salted hash of the caller's
-- IP address or email; raw values are not stored.
CREATE TABLE public.request_log (
  id bigserial PRIMARY KEY,
  bucket text NOT NULL,
  key_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_request_log_lookup ON public.request_log(bucket, key_hash, created_at DESC);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['consultants','leads','appointments','pricing_items','service_packages',
                           'payment_plans','promo_codes','revenue_entries','booking_settings']
  LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()',
                   t || '_updated', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- Row level security
--   * anon: no access to any of these tables.
--   * staff (admin/consultant): read operational data.
--   * admin only: pricing internals, payment configuration, revenue, audit.
--   * all writes go through server functions (service role), which check roles.
-- ---------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['consultants','consultant_hours','blocked_periods','booking_settings','leads',
                           'lead_activities','appointments','appointment_events','pricing_items',
                           'service_packages','payment_plans','promo_codes','calculator_submissions',
                           'revenue_entries','audit_log','request_log']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY['consultants','consultant_hours','blocked_periods','booking_settings','leads',
                           'lead_activities','appointments','appointment_events','calculator_submissions']
  LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', t);
    EXECUTE format('CREATE POLICY "staff read" ON public.%I FOR SELECT TO authenticated USING (public.is_staff(auth.uid()))', t);
  END LOOP;

  FOREACH t IN ARRAY ARRAY['pricing_items','service_packages','payment_plans','promo_codes','revenue_entries','audit_log']
  LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', t);
    EXECUTE format('CREATE POLICY "admin read" ON public.%I FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''))', t);
  END LOOP;
END $$;

GRANT USAGE ON SEQUENCE public.appointment_ref_seq, public.calc_ref_seq, public.request_log_id_seq TO service_role;
