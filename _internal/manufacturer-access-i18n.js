/* Local interface translations only. Confidential values never leave the browser. */
(() => {
  const es = {
    'Manufacturer Management':'Gestión de fabricantes','Account Access Requests':'Solicitudes de acceso a cuentas','Back':'Volver',
    'Choose a workspace to continue.':'Elija un espacio de trabajo para continuar.',
    'Review Word documents before adding or correcting records. Nothing is imported until you confirm.':'Revise los documentos de Word antes de añadir o corregir registros. Nada se importa hasta que lo confirme.',
    'Your private document imports, saved reviews and results.':'Sus importaciones privadas, revisiones guardadas y resultados.',
    'Manufacturer Access Request':'Solicitud de acceso de fabricante','Manufacturer Accounts':'Cuentas de fabricantes',
    'Manufacturer Dashboard':'Panel de fabricantes','Import Records':'Importar registros','Import History':'Historial de importaciones',
    'My Manufacturer':'Mi fabricante','My Products and Test Records':'Mis productos y registros de pruebas',
    'Upcoming Expirations':'Próximos vencimientos','My Profile':'Mi perfil','Preferences':'Preferencias',
    'Request Status':'Estado de la solicitud','Language':'Idioma','Checking access…':'Comprobando acceso…',
    'Sign in with your registered account to continue.':'Inicie sesión con su cuenta registrada para continuar.',
    'Sign In':'Iniciar sesión','Refresh':'Actualizar','Authorized SFI staff access is required.':'Se requiere acceso de personal autorizado de SFI.',
    'Approved manufacturer access is required.':'Se requiere acceso de fabricante aprobado.',
    'Request manufacturer access':'Solicitar acceso de fabricante','Company name':'Nombre de la empresa',
    'Business email':'Correo electrónico de trabajo','Position or job title':'Cargo o puesto',
    'Additional verification information':'Información adicional de verificación',
    'SFI staff must verify your affiliation before you can view company records. Your profile interests do not grant access.':'El personal de SFI debe verificar su afiliación antes de mostrar los registros. Los intereses del perfil no otorgan acceso.',
    'Provide only information needed to verify your company affiliation. No invitation or approval email will be sent.':'Proporcione solo los datos necesarios para verificar su afiliación. No se enviarán invitaciones ni correos de aprobación.',
    'Submit request':'Enviar solicitud','Save request':'Guardar solicitud','Search accounts':'Buscar cuentas',
    'Status':'Estado','All statuses':'Todos los estados','Pending':'Pendiente','Approved':'Aprobado','Rejected':'Rechazado',
    'Revoked':'Revocado','No request':'Sin solicitud','Search':'Buscar','Previous':'Anterior','Next':'Siguiente',
    'No accounts match these filters.':'Ninguna cuenta coincide con estos filtros.','Select an account to review.':'Seleccione una cuenta para revisar.',
    'No manufacturer access requests yet':'Todavía no hay solicitudes de acceso de fabricantes',
    'No accounts match your filters':'Ninguna cuenta coincide con sus filtros',
    'Certification records are read-only. Report presence does not establish certification or complete testing.':'Los registros de certificación son de solo lectura. Un informe no acredita certificación ni pruebas completas.',
    'Search products':'Buscar productos','Reminder delivery is disabled until SFI confirms its notification policy.':'El envío de recordatorios está desactivado hasta que SFI confirme su política de notificaciones.',
    'No manufacturer access has been requested.':'No se ha solicitado acceso de fabricante.',
    'Your request is awaiting SFI staff verification.':'Su solicitud está pendiente de verificación por SFI.',
    'Your manufacturer access is approved.':'Su acceso de fabricante está aprobado.',
    'Your request was rejected. You may submit updated verification information.':'Su solicitud fue rechazada. Puede enviar información de verificación actualizada.',
    'Your access was revoked. Company records are no longer available.':'Su acceso fue revocado. Los registros de la empresa ya no están disponibles.',
    'Request saved. Staff approval is required before access is granted.':'Solicitud guardada. Se requiere aprobación del personal para obtener acceso.',
    'History':'Historial','Requested':'Solicitado','Updated':'Actualizado','Resubmitted':'Enviado de nuevo',
    'Approve':'Aprobar','Reject':'Rechazar','Revoke':'Revocar','Decision saved.':'Decisión guardada.',
    'Existing manufacturer':'Fabricante existente','Choose a manufacturer':'Seleccione un fabricante',
    'Review reason (staff only)':'Motivo de la revisión (solo personal)','Review history':'Historial de revisión',
    'Account':'Cuenta','Last updated':'Última actualización','Approved by':'Aprobado por','Approved at':'Fecha de aprobación',
    'No history yet.':'Todavía no hay historial.','Account results':'Resultados de cuentas',
    'Company':'Empresa','Specification programs':'Programas de especificaciones','Products':'Productos',
    'Reports':'Informes','Expiring soon':'Próximo a vencer','Elapsed':'Vencido','As of':'A fecha de',
    'No participating programs are recorded.':'No hay programas de participación registrados.',
    'No products match this search.':'Ningún producto coincide con la búsqueda.',
    'No confirmed test associations.':'No hay asociaciones de pruebas confirmadas.',
    'No upcoming expirations are recorded.':'No hay próximos vencimientos registrados.',
    'Classifications':'Clasificaciones','Materials and variations':'Materiales y variantes',
    'Test records':'Registros de pruebas','Test type':'Tipo de prueba','Report':'Informe','Current test':'Prueba actual',
    'Expiration':'Vencimiento','Date status':'Estado de la fecha','Shared report':'Informe compartido',
    'Outcome':'Resultado','Passed':'Superada','Failed':'No superada','Inconclusive':'No concluyente',
    'Unknown date':'Fecha desconocida','Expires today':'Vence hoy','Future date':'Fecha futura',
    'Unconfirmed':'Sin confirmar','Not recorded':'No registrado','Read-only':'Solo lectura',
    'Access changed. Refresh or sign in again.':'El acceso cambió. Actualice o inicie sesión de nuevo.',
    'The service could not be reached. Try again.':'No se pudo conectar al servicio. Inténtelo de nuevo.',
    'The request changed. Refresh before trying again.':'La solicitud cambió. Actualice antes de intentarlo de nuevo.',
    'Check the form fields.':'Revise los campos del formulario.',
    'Another staff account must review your request.':'Otra cuenta del personal debe revisar su solicitud.',
    'Select an existing manufacturer before approving.':'Seleccione un fabricante existente antes de aprobar.',
    'Confirm this access decision?':'¿Confirma esta decisión de acceso?',
    'Unable to load access information.':'No se pudo cargar la información de acceso.',
    'View request status':'Ver estado de la solicitud','Manufacturer access':'Acceso de fabricante',
    'Request access or check the status of your company affiliation.':'Solicite acceso o consulte el estado de su afiliación a la empresa.',
    'No organizations are available for association.':'No hay organizaciones disponibles para asociar.',
    'Edit Preferences':'Editar preferencias','Admin Dashboard':'Panel de administración','Sign Out':'Cerrar sesión',
    'Account navigation':'Navegación de la cuenta','Company information':'Información de la empresa',
    'Account review':'Revisión de la cuenta','Manufacturer account results':'Resultados de cuentas de fabricantes'
  };
  let language='en';
  try { if(JSON.parse(localStorage.getItem('sitePreferences'))?.language==='es')language='es'; } catch {}
  const t=key=>language==='es'?(es[key]||key):key;
  const translate=(node=document)=>{
    node.querySelectorAll('[data-access-text]').forEach(el=>{el.textContent=t(el.dataset.accessText);});
    node.querySelectorAll('[data-access-aria]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.accessAria)));
    if(document.documentElement.dataset.sfiConfidential==='true')document.querySelectorAll('#accountMenu [data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
  };
  function setLanguage(value){language=value==='es'?'es':'en';translate();if(document.documentElement.dataset.sfiConfidential==='true')document.documentElement.lang=language;window.dispatchEvent(new CustomEvent('sfi-manufacturer-language'));}
  window.addEventListener('sfi-language-preference',e=>setLanguage(e.detail.language));
  window.addEventListener('storage',e=>{if(e.key==='sitePreferences'){try{setLanguage(JSON.parse(e.newValue)?.language);}catch{setLanguage('en');}}});
  window.addEventListener('pageshow',()=>{try{setLanguage(JSON.parse(localStorage.getItem('sitePreferences'))?.language);}catch{setLanguage('en');}});
  const links=p=>p?.staff?[
    ['Manufacturer Dashboard','/sfi-manufacturer-records/'],['Manufacturer Accounts','/sfi-manufacturer-accounts/'],
    ['Import Records','/sfi-import-records/'],['Import History','/sfi-import-history/']
  ]:p?.can_view?[
    ['My Manufacturer','/sfi-my-manufacturer/'],['My Products and Test Records','/sfi-my-manufacturer/#products'],
    ['Upcoming Expirations','/sfi-my-manufacturer/#expirations']
  ]:[['Manufacturer Access Request','/sfi-manufacturer-access/'],['Request Status','/sfi-manufacturer-access/#request-status']];
  window.SFIManufacturerUI={t,translate,setLanguage,language:()=>language,links};
})();
