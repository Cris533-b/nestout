-- Nestout — permisos para borrar (pegar en Supabase > SQL Editor > Run)
create policy "cuartos: admin borra" on public.cuartos for delete using (public.is_admin());
create policy "contacto: admin borra" on public.cuartos_contacto for delete using (public.is_admin());
create policy "resenas: autor o admin borra" on public.resenas for delete using (autor_id = auth.uid() or public.is_admin());
create policy "roomies: borrar el propio" on public.roomies for delete using (user_id = auth.uid());
create policy "muebles: dueño o admin borra" on public.muebles for delete using (vendedor_id = auth.uid() or public.is_admin());
create policy "posts: autor o admin borra" on public.posts for delete using (autor_id = auth.uid() or public.is_admin());
create policy "comentarios: autor o admin borra" on public.comentarios for delete using (autor_id = auth.uid() or public.is_admin());
create policy "likes: quitar el propio" on public.likes for delete using (user_id = auth.uid());
create policy "aliados: admin borra" on public.aliados for delete using (public.is_admin());
create policy "credenciales: borrar las tuyas o admin" on storage.objects for delete to authenticated
  using (bucket_id = 'credenciales' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create or replace function public.borrar_mi_cuenta()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.borrar_mi_cuenta() from anon, public;
grant execute on function public.borrar_mi_cuenta() to authenticated;
