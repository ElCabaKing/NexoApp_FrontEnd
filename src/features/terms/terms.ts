/**
 * The terms people accept to join. When the text changes, change the version
 * here and in the backend (`src/invitations/terms.ts`).
 */
export const TERMS_VERSION = '2026-12-28';

export const TERMS: { title: string; body: string[] }[] = [
  {
    title: 'Qué es NexoApp',
    body: [
      'NexoApp es una aplicación privada, gratuita y sin fines comerciales, hecha para un grupo de amigos. Solo se entra con una invitación personal.',
      'En estos términos, "la administración" es la persona que creó NexoApp y envía las invitaciones.',
    ],
  },
  {
    title: 'Tu cuenta',
    body: [
      'La invitación es solo para ti. No la reenvíes ni compartas tu contraseña: lo que se haga desde tu cuenta se considera hecho por ti.',
      'Debes ser mayor de edad, o contar con el permiso de tu madre, padre o representante.',
      'Puedes dejar de usar NexoApp cuando quieras y pedir que se elimine tu cuenta.',
    ],
  },
  {
    title: 'Convivencia',
    body: [
      'Eres responsable de lo que escribes y compartes. No publiques contenido ilegal, amenazas, acoso, datos privados de otras personas ni material que no tengas derecho a usar.',
      'Lo que se comparte aquí es para el grupo. No lo difundas fuera sin permiso de quienes aparecen o lo escribieron.',
      'No intentes entrar a cuentas ajenas, dañar el servicio ni saltarte sus límites.',
    ],
  },
  {
    title: 'Apodos, personajes y bromas',
    body: [
      'NexoApp usa apodos del grupo y personajes de caricatura inspirados en ellos, también dentro del juego. Al aceptar, autorizas ese uso dentro de la aplicación, con fines de entretenimiento y sin pago.',
      'Puedes retirar ese permiso en cualquier momento: pídelo a la administración y se cambiará o quitará tu apodo y tu personaje.',
      'La rareza, los ingresos o el precio de un personaje son parte del juego y no dicen nada sobre la persona real.',
    ],
  },
  {
    title: 'Gastos compartidos',
    body: [
      'Los gastos y saldos son una ayuda para llevar cuentas. NexoApp no guarda, cobra ni transfiere dinero, y no garantiza que alguien pague.',
      'Los datos los cargan los propios integrantes y pueden tener errores. Revísalos antes de pagar. Cualquier deuda o desacuerdo es entre las personas involucradas.',
    ],
  },
  {
    title: 'El juego',
    body: [
      'Las monedas, cajas, personajes y mejoras son ficticios. No se compran con dinero real, no tienen valor económico y no se pueden canjear.',
      'Los resultados de las cajas son al azar. Las reglas y probabilidades pueden cambiar, y el progreso puede reiniciarse o perderse.',
    ],
  },
  {
    title: 'Planes y encuentros',
    body: [
      'NexoApp solo ayuda a organizarse. Cada persona decide si asiste y responde por su seguridad, sus gastos y su conducta en los encuentros.',
    ],
  },
  {
    title: 'Tus datos',
    body: [
      'Guardamos tu correo, tu nombre, tu contraseña cifrada de forma irreversible, tus sesiones, la fecha en que aceptaste estos términos y lo que registres en la aplicación. Se usan para que NexoApp funcione y no se venden.',
      'Para funcionar, NexoApp utiliza proveedores externos de alojamiento, base de datos y envío de correos, que procesan esos datos por nosotros y pueden estar en otros países.',
      'Puedes pedir a la administración ver, corregir o eliminar tus datos. Algunos registros compartidos, como un gasto con otras personas, pueden conservarse sin tu nombre.',
      'Ningún sistema es completamente seguro. No guardes aquí contraseñas, datos bancarios ni información delicada.',
    ],
  },
  {
    title: 'Sin garantías',
    body: [
      'NexoApp se ofrece tal como está. Puede fallar, interrumpirse, perder datos o cerrarse. Guarda una copia de lo que sea importante para ti.',
      'Hasta donde la ley lo permita, la administración no responde por daños o pérdidas derivados del uso de la aplicación, del contenido de los integrantes o de acuerdos entre ellos. Nada de esto limita los derechos que la ley no permite limitar.',
    ],
  },
  {
    title: 'Suspensión y cambios',
    body: [
      'La administración puede suspender o eliminar cuentas que incumplan estos términos o pongan en riesgo al grupo.',
      'Si los términos cambian de forma importante, se avisará al grupo. La versión vigente está siempre en esta página.',
    ],
  },
  {
    title: 'Contacto y desacuerdos',
    body: [
      'Para cualquier consulta o pedido, responde a la persona que te invitó. Si surge un problema, primero intentaremos resolverlo hablando.',
      'Se aplican las leyes del país donde reside la administración, sin quitarte la protección que te den las de tu lugar de residencia.',
    ],
  },
];
