export default function Loading() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      gap: '10px',
    }}>
      <div style={{
        width: '8px', height: '8px',
        borderRadius: '50%',
        background: 'var(--accent-link)',
        animation: 'pulseDot 1.2s ease-in-out infinite',
        animationDelay: '0s',
      }} />
      <div style={{
        width: '8px', height: '8px',
        borderRadius: '50%',
        background: 'var(--accent-link)',
        animation: 'pulseDot 1.2s ease-in-out infinite',
        animationDelay: '0.2s',
      }} />
      <div style={{
        width: '8px', height: '8px',
        borderRadius: '50%',
        background: 'var(--accent-link)',
        animation: 'pulseDot 1.2s ease-in-out infinite',
        animationDelay: '0.4s',
      }} />
      <style>{`
        @keyframes pulseDot {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
