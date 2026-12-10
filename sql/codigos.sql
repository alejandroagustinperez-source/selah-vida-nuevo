-- ============================================================
-- SELAH VIDA — Acceso con código (sin mail de Google)
-- Correr UNA vez en el SQL Editor de Supabase.
-- Es solo una tabla nueva: no toca profiles, auth.users ni ninguna cuenta existente.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.codigos_acceso (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo      TEXT NOT NULL UNIQUE,          -- 8 caracteres, sin guion
  nick        TEXT NOT NULL,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creado      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_uso  TIMESTAMPTZ,
  activo      BOOLEAN NOT NULL DEFAULT true
);

-- RLS activado y SIN políticas: solo el backend (service role) puede leerla o escribirla.
ALTER TABLE public.codigos_acceso ENABLE ROW LEVEL SECURITY;
