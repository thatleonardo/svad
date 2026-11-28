import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../lib/auth';
import Login from './Login';

/** CT-W03 — tela de login: mostra o erro devolvido pela API (RF-024). */
describe('Login', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/auth/refresh')) return new Response('{}', { status: 401 });
        return new Response(JSON.stringify({ codigo: 'CREDENCIAIS_INVALIDAS', mensagem: 'E-mail ou senha incorretos.' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );
  });

  it('exibe a mensagem de credenciais inválidas', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <AuthProvider>
            <Login />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'x@svad.edu.br' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.'));
  });
});
