alter table public.children
  add column avatar_key text
  check (avatar_key is null or avatar_key in (
    'fox', 'mouse', 'dog', 'cat', 'rabbit', 'bear', 'lion', 'penguin', 'raccoon'
  ));
