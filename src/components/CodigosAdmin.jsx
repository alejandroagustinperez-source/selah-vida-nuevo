import { useEffect, useState } from 'react';
import { supabase } from '../supabase';

const API_BASE = import.meta.env.VITE_API_URL || '/api';
const fmt = (c) => c.replace(/(.{4})(?=.)/g, '$1-');
const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-AR') : '—');

async function llamar(body) {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch(`${API_BASE}/codigo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Error');
  return json;
}

export default function CodigosAdmin() {
  const [lista, setLista] = useState([]);
  const [nick, setNick] = useState('');
  const [premium, setPremium] = useState(true);
  const [dias, setDias] = useState(30);
  const [msg, setMsg] = useState('');
  const [nuevo, setNuevo] = useState(null);
  const [cargando, setCargando] = useState(false);

  const cargar = async () => {
    try { setLista((await llamar({ accion: 'listar' })).codigos); }
    catch (e) { setMsg('No pude cargar los códigos (¿corriste sql/codigos.sql?)'); }
  };
  useEffect(() => { cargar(); }, []);

  const crear = async (e) => {
    e.preventDefault();
    setMsg(''); setCargando(true);
    try {
      const r = await llamar({ accion: 'crear', nick, premium, dias: premium ? dias : 0 });
      setNuevo(r); setNick(''); cargar();
    } catch (err) { setMsg(err.message); }
    setCargando(false);
  };

  const link = (c) => `https://www.selah-vida.com.ar/login?c=${c}`;
  const copiar = (t) => navigator.clipboard?.writeText(t);

  return (
    <div className="rounded-xl bg-[#16213e] border border-[#1e2d4a] p-5">
      <h3 className="text-sm font-semibold text-white mb-1">🔑 Accesos con código</h3>
      <p className="text-xs text-gray-500 mb-4">Para dar acceso sin Google ni email. Mandás el link por WhatsApp y la persona entra con un toque.</p>

      <form onSubmit={crear} className="flex flex-wrap items-end gap-3 mb-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Nombre</label>
          <input value={nick} onChange={(e) => setNick(e.target.value)} required placeholder="maria-lopez"
            className="px-3 py-2 rounded-lg bg-[#1a1a2e] border border-[#2a3d5e] text-white text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300 pb-2">
          <input type="checkbox" checked={premium} onChange={(e) => setPremium(e.target.checked)} /> Premium
        </label>
        {premium && (
          <div>
            <label className="block text-xs text-gray-400 mb-1">Días (0 = sin vencimiento)</label>
            <input type="number" min="0" value={dias} onChange={(e) => setDias(e.target.value)}
              className="w-24 px-3 py-2 rounded-lg bg-[#1a1a2e] border border-[#2a3d5e] text-white text-sm" />
          </div>
        )}
        <button disabled={cargando} className="bg-gold text-white text-sm font-semibold px-4 py-2 rounded-lg disabled:opacity-50">
          {cargando ? 'Creando…' : 'Crear código'}
        </button>
      </form>

      {msg && <div className="text-red-400 text-xs mb-3">{msg}</div>}

      {nuevo && (
        <div className="rounded-lg border border-gold/40 bg-gold/10 p-3 mb-4 text-sm text-white">
          <b>{nuevo.nick}</b> — código <span className="tracking-widest font-mono">{fmt(nuevo.codigo)}</span>
          <div className="flex flex-wrap gap-2 mt-2">
            <a target="_blank" rel="noopener noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent(`Hola! Este es tu acceso a Selah Vida: ${link(nuevo.codigo)}  Si te pide un código, es: ${fmt(nuevo.codigo)}`)}`}
              className="bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg">Enviar por WhatsApp</a>
            <button onClick={() => copiar(link(nuevo.codigo))} className="bg-[#1e2d4a] text-gray-200 text-xs px-3 py-1.5 rounded-lg">Copiar link</button>
            <button onClick={() => setNuevo(null)} className="text-gray-400 text-xs px-2">Cerrar</button>
          </div>
        </div>
      )}

      {lista.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-gray-300">
            <thead><tr className="text-gray-500 text-left">
              <th className="py-1 pr-3">Nombre</th><th className="pr-3">Código</th><th className="pr-3">Premium</th><th className="pr-3">Último uso</th><th></th>
            </tr></thead>
            <tbody>
              {lista.map((c) => (
                <tr key={c.id} className="border-t border-[#1e2d4a]">
                  <td className="py-1.5 pr-3 text-white">{c.nick}</td>
                  <td className="pr-3 font-mono">{fmt(c.codigo)}</td>
                  <td className="pr-3">{c.premium ? `Sí${c.premium_hasta ? ' hasta ' + fecha(c.premium_hasta) : ''}` : 'No'}</td>
                  <td className="pr-3">{fecha(c.ultimo_uso)}</td>
                  <td>
                    <button onClick={async () => { await llamar({ accion: 'extender', id: c.id, dias: 30 }); cargar(); }} className="text-green-400 mr-2">+30 días</button>
                    <button onClick={() => copiar(link(c.codigo))} className="text-gold mr-2">Copiar link</button>
                    <button onClick={async () => { await llamar({ accion: 'desactivar', id: c.id, activo: !c.activo }); cargar(); }}
                      className="text-gray-400">{c.activo ? 'Desactivar' : 'Activar'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
