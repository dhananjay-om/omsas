import { Nav } from './nav';
import { StoreSwitcher } from './store-switcher';

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col overflow-hidden border-r border-gray-800 bg-gray-900">
      <div className="flex items-center gap-2.5 border-b border-gray-800 px-4 py-4">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-orange-600 text-xs font-black text-white">
          O
        </div>
        <span className="text-sm font-bold text-gray-100">
          OMS <span className="text-orange-500">SaaS</span>
        </span>
      </div>

      <div className="border-b border-gray-800 px-2 py-3">
        <StoreSwitcher />
      </div>

      <div className="flex-1 overflow-y-auto py-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-800">
        <Nav />
      </div>

      <div className="border-t border-gray-800 px-4 py-3">
        <p className="text-[10px] font-medium uppercase tracking-widest text-gray-700">
          OrangeMantra · OMS SaaS
        </p>
      </div>
    </aside>
  );
}
