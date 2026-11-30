-- App renamed to whatsthelink: messages say so, and the name is a reserved page address.
do $$
declare d text;
begin
  for d in select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname, p.proname) in (('private','series_unique'), ('private','venues_unique'), ('public','slug_available'))
  loop
    d := replace(d, 'already in Racenxt', 'already in whatsthelink');
    d := replace(d, '''racenxt'', ''www''', '''racenxt'', ''whatsthelink'', ''www''');
    execute d;
  end loop;
end $$;
