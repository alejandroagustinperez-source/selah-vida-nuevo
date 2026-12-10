// Webhook de Hotmart DADO DE BAJA (2026-12-10): no verificaba el origen del aviso y permitía
// activar Premium con un POST falso. Responde 200 para que Hotmart no reintente y no modifica nada.
// La versión anterior está en el historial de git (commit cdef8f6 y anteriores).
export default function handler(req, res) {
  return res.status(200).json({ message: 'Webhook desactivado' });
}
