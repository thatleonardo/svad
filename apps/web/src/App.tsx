import { Navigate, Route, Routes } from 'react-router-dom';

/**
 * Rotas por perfil, espelhando o mapa de navegação (artefato 04).
 * As páginas serão implementadas na Macro Entrega 3 a partir de docs/fase-2/prototipos/.
 */
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<p>Login</p>} />
      <Route path="/coordenacao/*" element={<p>Área do Coordenador</p>} />
      <Route path="/professor/*" element={<p>Área do Professor</p>} />
      <Route path="/secretaria/*" element={<p>Área da Secretaria</p>} />
      <Route path="/gestao/*" element={<p>Área da Gestão</p>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
