/** Remove pontuação: "123.456.789-09" → "12345678909". */
export function normalizarCpf(cpf: string): string {
  return (cpf ?? '').replace(/\D/g, '');
}

/** RF-002: valida os dígitos verificadores do CPF. */
export function cpfValido(cpf: string): boolean {
  const c = normalizarCpf(cpf);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const digito = (base: string, pesoInicial: number) => {
    const soma = [...base].reduce((acc, d, i) => acc + Number(d) * (pesoInicial - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(c.slice(0, 9), 10) === Number(c[9]) && digito(c.slice(0, 10), 11) === Number(c[10]);
}

/** RNF-006: "12345678909" → "***.456.789-**". */
export function mascararCpf(cpf: string): string {
  const c = normalizarCpf(cpf);
  return c.length === 11 ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : '***';
}

/** "12345678909" → "123.456.789-09". */
export function formatarCpf(cpf: string): string {
  const c = normalizarCpf(cpf);
  return c.length === 11 ? `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}` : cpf;
}
