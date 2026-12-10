import { NavLink, Outlet } from 'react-router-dom';

const ABAS = [
  { para: '/', rotulo: 'Início', icone: '🏠' },
  { para: '/cadastros', rotulo: 'Cadastros', icone: '📇' },
  { para: '/laudos', rotulo: 'Laudos', icone: '📄' },
  { para: '/configuracoes', rotulo: 'Ajustes', icone: '⚙️' },
];

export function Layout() {
  return (
    <div className="mx-auto min-h-dvh max-w-3xl">
      <main className="pb-seguro px-4 pt-4">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-3xl">
          {ABAS.map((a) => (
            <NavLink
              key={a.para}
              to={a.para}
              end={a.para === '/'}
              className={({ isActive }) => `flex flex-1 flex-col items-center py-2 text-xs ${isActive ? 'font-bold text-marca' : 'text-slate-500'}`}
            >
              <span className="text-xl">{a.icone}</span>
              {a.rotulo}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
