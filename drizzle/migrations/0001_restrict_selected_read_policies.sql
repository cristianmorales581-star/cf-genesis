DROP POLICY IF EXISTS dia_docs_select ON public.emision_dia_documentos;
CREATE POLICY dia_docs_select_staff
ON public.emision_dia_documentos
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'backoffice'::public.app_role));

DROP POLICY IF EXISTS emisiones_select_auth ON public.emisiones;
CREATE POLICY emisiones_select_staff
ON public.emisiones
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'backoffice'::public.app_role));

DROP POLICY IF EXISTS confirmaciones_select_auth ON public.confirmaciones;
CREATE POLICY confirmaciones_select_staff
ON public.confirmaciones
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.has_role(auth.uid(), 'backoffice'::public.app_role));

DROP POLICY IF EXISTS "Auth users can read role permissions" ON public.role_section_permissions;
CREATE POLICY role_permissions_select_own_role_or_admin
ON public.role_section_permissions
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR EXISTS (
    SELECT 1
    FROM public.user_roles AS ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = role_section_permissions.role
  )
);