export default function CancelModal({ open, onClose }) {
  if (!open) return null;


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" style={{ backgroundColor: 'rgba(15,61,61,0.5)' }} onClick={onClose} />
      <div className="relative max-w-md w-full p-6 sm:p-8 text-center" style={{ backgroundColor: '#FAF7F2', borderRadius: '10px', border: '1px solid #C9922A' }}>
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="font-serif text-xl font-bold mb-3" style={{ color: '#0F3D3D' }}>
          ¿Querés dejar tu suscripción Premium?
        </h2>
        <p className="text-sm leading-relaxed mb-6" style={{ color: 'rgba(15,61,61,0.6)' }}>
          No hace falta hacer ningún trámite: si no pagás el mes siguiente, tu cuenta vuelve al plan gratuito cuando termine el período.
          Hasta entonces seguís con Premium.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg font-medium text-sm transition-colors"
            style={{ backgroundColor: '#C9922A', color: '#FAF7F2' }}
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
