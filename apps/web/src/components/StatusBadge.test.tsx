import { StatusOferta } from '@svad/shared';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from './StatusBadge';

/** CT-W01 — RNF-002: status com cor, ícone E texto (nunca só cor). */
describe('StatusBadge', () => {
  it.each([
    [StatusOferta.NAO_INICIADO, 'Não Iniciado'],
    [StatusOferta.RASCUNHO, 'Rascunho'],
    [StatusOferta.EM_CONFLITO, 'Em Conflito'],
    [StatusOferta.HOMOLOGADO, 'Homologado'],
  ])('%s mostra o texto "%s" e um ícone decorativo', (status, texto) => {
    const { container } = render(<StatusBadge status={status} />);
    expect(screen.getByText(texto)).toBeInTheDocument();
    const icone = container.querySelector('svg');
    expect(icone).not.toBeNull();
    expect(icone).toHaveAttribute('aria-hidden', 'true');
  });
});
