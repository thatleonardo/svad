import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Aviso, Botao, Campo, Entrada } from '../components/ui';
import { ErroApi } from '../lib/api';
import { inicioDoPapel, useAuth } from '../lib/auth';

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={inicioDoPapel(usuario.papel)} replace />;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const u = await entrar(email.trim(), senha);
      navegar(inicioDoPapel(u.papel), { replace: true });
    } catch (err) {
      setErro(err instanceof ErroApi ? err.message : 'Não foi possível entrar. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-marca-700 to-marca-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-sm font-bold text-marca-800">SV</div>
          <div>
            <p className="text-lg font-bold">SVAD</p>
            <p className="text-sm text-marca-200">Sistema de Validação e Alocação Docente</p>
          </div>
        </div>
        <div className="max-w-md">
          <h1 className="text-3xl font-bold leading-tight">Bem-vindo ao SVAD</h1>
          <p className="mt-3 text-marca-100">Monte a grade do semestre e aloque professores sem choques de horário, tudo em um só lugar.</p>
        </div>
        <p className="text-sm text-marca-200">© 2026 SVAD · Todos os direitos reservados</p>
      </div>

      <div className="flex items-center justify-center bg-white px-6 py-12">
        <form onSubmit={enviar} className="w-full max-w-sm space-y-5" noValidate>
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-marca-700 text-sm font-bold text-white">SV</div>
            <p className="text-lg font-bold text-marca-800">SVAD</p>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Entrar</h2>
            <p className="mt-1 text-sm text-slate-500">Use seu e-mail institucional.</p>
          </div>
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <Campo rotulo="E-mail" id="email">
            <Entrada id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@instituicao.edu.br" required autoFocus />
          </Campo>
          <Campo rotulo="Senha" id="senha">
            <Entrada id="senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </Campo>
          <Botao type="submit" variante="primario" className="w-full py-2.5" carregando={enviando} disabled={!email || !senha}>
            Entrar
          </Botao>
        </form>
      </div>
    </div>
  );
}
