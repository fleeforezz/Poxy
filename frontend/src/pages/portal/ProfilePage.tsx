import { useEffect } from 'react';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/stores/auth.store';
import { useUiStore } from '@/stores/ui.store';

export function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const { dark, toggleDark } = useUiStore();

  useEffect(() => {
    void authApi.me().then(setUser).catch(() => {});
  }, [setUser]);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Hồ sơ cá nhân</h1>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Họ tên</span>
          <span className="font-medium">{user?.fullName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Email</span>
          <span className="font-mono">{user?.email}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Vai trò</span>
          <span>{user?.role}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Xác thực sinh viên</span>
          <span className={user?.studentVerified ? 'font-medium text-emerald-500' : 'text-slate-500'}>
            {user?.studentVerified ? 'Đã xác thực (.edu.vn)' : 'Chưa xác thực'}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-6">
        <div>
          <p className="text-sm font-medium">Giao diện tối (Dark Mode)</p>
          <p className="text-xs text-slate-500">Chuyển đổi giữa nền sáng và nền tối.</p>
        </div>
        <button
          type="button"
          onClick={toggleDark}
          className="h-9 rounded-lg border border-border px-4 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          {dark ? 'Đang bật Tối' : 'Đang bật Sáng'}
        </button>
      </div>
    </div>
  );
}
