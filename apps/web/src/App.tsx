import { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Carregando } from './components/ui';
import { inicioDoPapel, useAuth } from './lib/auth';
import Login from './pages/Login';
import { DetalheConflito, ListaConflitos } from './pages/coordenacao/Conflitos';
import Docentes from './pages/coordenacao/Docentes';
import Grade from './pages/coordenacao/Grade';
import OfertaPagina from './pages/coordenacao/Oferta';
import Solicitacoes from './pages/coordenacao/Solicitacoes';
import Auditoria from './pages/gestao/Auditoria';
import DashboardGestao from './pages/gestao/Dashboard';
import ImportacaoPagina from './pages/gestao/Importacao';
import OfertasCurso from './pages/gestao/OfertasCurso';
import SemestrePagina from './pages/gestao/Semestre';
import Agenda from './pages/professor/Agenda';
import Disponibilidade from './pages/professor/Disponibilidade';
import DocentesSecretaria from './pages/secretaria/DocentesSecretaria';
import Homologadas from './pages/secretaria/Homologadas';

/** RNF-004 no front: cada área só abre para o seu perfil (a API valida de novo). */
function Protegida({ papel, children }: { papel: string; children: ReactNode }) {
  const { usuario, carregando } = useAuth();
  if (carregando) return <Carregando texto="Abrindo sua sessão…" />;
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.papel !== papel) return <Navigate to={inicioDoPapel(usuario.papel)} replace />;
  return <>{children}</>;
}

function Inicio() {
  const { usuario, carregando } = useAuth();
  if (carregando) return <Carregando texto="Abrindo sua sessão…" />;
  return <Navigate to={usuario ? inicioDoPapel(usuario.papel) : '/login'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/coordenacao" element={<Protegida papel="COORDENADOR"><Grade /></Protegida>} />
        <Route path="/coordenacao/ofertas/:id" element={<Protegida papel="COORDENADOR"><OfertaPagina /></Protegida>} />
        <Route path="/coordenacao/conflitos" element={<Protegida papel="COORDENADOR"><ListaConflitos /></Protegida>} />
        <Route path="/coordenacao/conflitos/:id" element={<Protegida papel="COORDENADOR"><DetalheConflito /></Protegida>} />
        <Route path="/coordenacao/docentes" element={<Protegida papel="COORDENADOR"><Docentes /></Protegida>} />
        <Route path="/coordenacao/solicitacoes" element={<Protegida papel="COORDENADOR"><Solicitacoes /></Protegida>} />
        <Route path="/coordenacao/grade" element={<Navigate to="/coordenacao" replace />} />
        <Route path="/professor" element={<Protegida papel="PROFESSOR"><Disponibilidade /></Protegida>} />
        <Route path="/professor/disponibilidade" element={<Navigate to="/professor" replace />} />
        <Route path="/professor/agenda" element={<Protegida papel="PROFESSOR"><Agenda /></Protegida>} />
        <Route path="/secretaria" element={<Protegida papel="SECRETARIA"><Homologadas /></Protegida>} />
        <Route path="/secretaria/docentes" element={<Protegida papel="SECRETARIA"><DocentesSecretaria /></Protegida>} />
        <Route path="/gestao" element={<Protegida papel="GESTAO"><DashboardGestao /></Protegida>} />
        <Route path="/gestao/cursos/:id" element={<Protegida papel="GESTAO"><OfertasCurso /></Protegida>} />
        <Route path="/gestao/semestre" element={<Protegida papel="GESTAO"><SemestrePagina /></Protegida>} />
        <Route path="/gestao/auditoria" element={<Protegida papel="GESTAO"><Auditoria /></Protegida>} />
        <Route path="/gestao/importacao" element={<Protegida papel="GESTAO"><ImportacaoPagina /></Protegida>} />
      </Route>
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
