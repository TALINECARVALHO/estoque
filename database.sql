-- Cole este código no SQL Editor do seu painel Supabase e clique em "Run"

create table public.inventory (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  category text not null,
  "minQty" integer not null default 1,
  "currentQty" integer not null default 0,
  unit text not null default 'un',
  "imageUrl" text,
  "inCart" boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Configuração de segurança básica (opcional para testes, mas recomendável)
-- alter table public.inventory enable row level security;
-- create policy "Permitir acesso total (dev)" on public.inventory for all using (true);

-- Para testar a API, você pode inserir os itens iniciais (opcional):
insert into public.inventory (name, category, "minQty", "currentQty", unit, "inCart") values
('Arroz Agulhinha 5kg', 'Alimentos', 1, 2, 'pct', false),
('Detergente Líquido', 'Limpeza', 3, 1, 'un', false),
('Leite Integral 1L', 'Alimentos', 6, 8, 'L', false),
('Café Torrado 500g', 'Alimentos', 2, 3, 'pct', false),
('Azeite de Oliva', 'Alimentos', 2, 1, 'un', false);
