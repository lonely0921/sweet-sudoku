import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <aside className="pwa-banner anim-toast-in" role="status" aria-label="發現新版本">
      <span>發現新甜點版本 🍰</span>
      <div className="pwa-banner-actions">
        <button
          type="button"
          className="pwa-btn-update"
          onClick={() => {
            void updateServiceWorker(true);
          }}
        >
          立即更新
        </button>
        <button
          type="button"
          className="pwa-btn-dismiss"
          onClick={() => setNeedRefresh(false)}
          aria-label="稍後更新"
        >
          稍後
        </button>
      </div>
    </aside>
  );
}
