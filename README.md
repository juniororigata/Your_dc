# Your DC — Controle de Dívidas e Finanças Pessoais

Aplicativo web de finanças pessoais para o microempreendedor que tem PJ junto com PF: controle de saldo, gastos, dívidas de clientes, contas a pagar, ativos e projeções — tudo num só lugar.

🌐 **No ar:** https://yourdc.com.br/

## O que o app faz

- **Saldo e contas** — Conta Corrente, Dinheiro e Caixinha (reserva), com saldo separado de projeção
- **Clientes** — cadastro com CPF validado, busca por nome ou CPF, cada dívida em cartão próprio com origem, vencimento e juros
- **Vendas e serviços** — venda à vista (Pix ou Dinheiro) ou a prazo, com ou sem juros; prestação de serviço com descrição
- **Contas a pagar** — normais e recorrentes, com divisões Atrasadas, A pagar e Pagas; ao pagar, escolhe de onde sai o dinheiro
- **Ativos** — grupos Finanças, Automóveis, Imóveis e Outros bens, mais o grupo A receber (dinheiro a receber de clientes e vendas a prazo)
- **Gráficos** — donut de gastos por categoria, Evolução em gráfico de onda (Dia, Semana, Mês e Ano) comparando entradas e saídas
- **Projeção** — próximos 1, 6, 9 ou 12 meses, com mês a mês e próximos movimentos
- **Login e backup em nuvem** — conta por e-mail (código de 6 dígitos) ou Google, com salvamento automático no aparelho e na nuvem e backup criptografado
- **Temas profissionais** e funcionamento offline depois do primeiro acesso

## Tecnologias

- HTML, CSS e JavaScript puros (sem framework)
- [Supabase](https://supabase.com/) — autenticação e backup em nuvem
- [Vercel](https://vercel.com/) — hospedagem em https://yourdc.com.br/

## Como rodar

É um site estático. Basta servir a pasta com qualquer servidor estático, por exemplo:

```bash
npx serve .
```

Depois abra http://localhost:3000 no navegador.

## Autor

**Irenildo Raimundo de Sales Pereira Junior** — em transição de carreira de agente funerário para desenvolvedor. Criou o Your DC do zero: do código ao domínio próprio e à publicação.
