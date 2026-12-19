import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Landing from './pages/Landing';

// O painel é carregado sob demanda para manter a página dos ouvintes leve.
const Admin = lazy(() => import('./pages/Admin'));

function AdminFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper text-ink">
      <div className="flex items-center gap-3 text-sm text-ink/60">
        <span className="size-5 animate-spin rounded-full border-2 border-ink/15 border-t-brand" />
        Carregando painel…
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminFallback />}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
