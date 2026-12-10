import { createClient } from '@supabase/supabase-js';
import { randomInt } from 'crypto';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

const ADMIN_EMAIL = 'alejandro.agustin.perez@gmail.com';
const DOMINIO = 'acceso.selah-vida.com.ar'; // mails internos, nunca se envían
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O/1/I

const limpiar = (c) => String(c || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
const generar = () => Array.from({ length: 8 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function usuarioAdmin(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const { data: { user } } = await supabase.auth.getUser(auth.split(' ')[1]);
  return user && user.email?.toLowerCase() === ADMIN_EMAIL ? user : null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

  try {
    // ── Público: entrar con un código ──
    if (body.accion === 'entrar') {
      const codigo = limpiar(body.codigo);
      const { data: fila } = codigo.length === 8
        ? await supabase.from('codigos_acceso').select('*').eq('codigo', codigo).eq('activo', true).maybeSingle()
        : { data: null };
      if (!fila) { await espera(800); return res.status(401).json({ error: 'Código no válido' }); }

      const email = `${fila.nick}.${fila.codigo.toLowerCase()}@${DOMINIO}`;
      const { data: link, error } = await supabase.auth.admin.generateLink({ type: 'magiclink', email });
      if (error || !link?.properties?.hashed_token) throw error || new Error('sin token');
      await supabase.from('codigos_acceso').update({ ultimo_uso: new Date().toISOString() }).eq('id', fila.id);
      return res.json({ token_hash: link.properties.hashed_token });
    }

    // ── Solo admin: crear y listar ──
    const admin = await usuarioAdmin(req);
    if (!admin) return res.status(403).json({ error: 'Acceso denegado' });

    if (body.accion === 'listar') {
      const { data: filas } = await supabase.from('codigos_acceso').select('*').order('creado', { ascending: false });
      const ids = (filas || []).map((f) => f.user_id);
      const { data: perfiles } = ids.length
        ? await supabase.from('profiles').select('id,is_premium,premium_until').in('id', ids)
        : { data: [] };
      const mapa = Object.fromEntries((perfiles || []).map((p) => [p.id, p]));
      return res.json({
        codigos: (filas || []).map((f) => ({
          id: f.id, nick: f.nick, codigo: f.codigo, creado: f.creado, ultimo_uso: f.ultimo_uso, activo: f.activo,
          premium: !!mapa[f.user_id]?.is_premium, premium_hasta: mapa[f.user_id]?.premium_until ?? null,
        })),
      });
    }

    if (body.accion === 'crear') {
      const nick = String(body.nick || '').trim().toLowerCase().replace(/\s+/g, '-');
      if (!/^[a-z0-9-]{3,24}$/.test(nick)) return res.status(400).json({ error: 'El nombre debe tener 3 a 24 letras o números, sin espacios.' });
      const dias = Math.max(0, Math.min(3650, parseInt(body.dias, 10) || 0));
      const premium = !!body.premium;

      let codigo = generar();
      for (let i = 0; i < 5; i++) {
        const { data: ya } = await supabase.from('codigos_acceso').select('id').eq('codigo', codigo).maybeSingle();
        if (!ya) break;
        codigo = generar();
      }

      const email = `${nick}.${codigo.toLowerCase()}@${DOMINIO}`;
      const { data: creado, error: eU } = await supabase.auth.admin.createUser({ email, email_confirm: true });
      if (eU || !creado?.user) throw eU || new Error('no se pudo crear el usuario');
      const uid = creado.user.id;

      // el trigger handle_new_user crea el profile; aseguramos y marcamos premium
      const premium_until = premium && dias ? new Date(Date.now() + dias * 86400000).toISOString() : null;
      await supabase.from('profiles').upsert({ id: uid, email, is_premium: premium, premium_until });

      const { error: eC } = await supabase.from('codigos_acceso').insert({ codigo, nick, user_id: uid });
      if (eC) { await supabase.auth.admin.deleteUser(uid); throw eC; }
      return res.json({ ok: true, nick, codigo });
    }

    if (body.accion === 'extender') {
      const dias = Math.max(1, Math.min(3650, parseInt(body.dias, 10) || 30));
      const { data: fila } = await supabase.from('codigos_acceso').select('user_id').eq('id', body.id).maybeSingle();
      if (!fila) return res.status(404).json({ error: 'Código no encontrado' });
      const { data: perfil } = await supabase.from('profiles').select('is_premium,premium_until').eq('id', fila.user_id).maybeSingle();
      // si todavía tiene días a favor se suman a esos; si ya venció (o no era premium) se cuentan desde hoy
      const actual = perfil?.premium_until ? new Date(perfil.premium_until).getTime() : 0;
      const base = perfil?.is_premium && actual > Date.now() ? actual : Date.now();
      const premium_until = new Date(base + dias * 86400000).toISOString();
      await supabase.from('profiles').update({ is_premium: true, premium_until }).eq('id', fila.user_id);
      return res.json({ ok: true, premium_until });
    }

    if (body.accion === 'desactivar') {
      await supabase.from('codigos_acceso').update({ activo: !!body.activo }).eq('id', body.id);
      return res.json({ ok: true });
    }

    return res.status(400).json({ error: 'Acción no válida' });
  } catch (err) {
    console.error('Codigo API error:', err?.message || err);
    return res.status(500).json({ error: 'Error interno' });
  }
}
