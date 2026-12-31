# CETPRO San Pedro de Aplao — portal administrable (Firebase independiente)

Proyecto Firebase: **cetpro-san-pedro**. La configuración pública de la aplicación web está integrada en firebase-config.js. El portal mantiene su diseño, panel de administración y gestión de imágenes por URL HTTPS. No necesita Firebase Storage ni subir imágenes en base64.

## 1. Configurar Firestore

1. Entra a https://console.firebase.google.com/project/cetpro-san-pedro/firestore/rules y comprueba que estás en **cetpro-san-pedro**, NO en el proyecto de San Tarcisio.
2. Guarda una copia de tus reglas actuales antes de modificar. Este archivo está pensado para comenzar un proyecto independiente: las colecciones distintas de las dos del portal quedarán sin acceso de clientes.
3. Copia todo el archivo **firestore.rules** en la pestaña Reglas y pulsa Publicar. Las reglas no tienen vencimiento temporal; el portal tiene lectura pública del documento de contenidos y únicamente administradores podrán escribir.
4. La aplicación no utiliza ni modifica la colección existente USUARIOS. Queda privada hasta que se implemente un permiso específico. Firebase Console permite seguir administrando los documentos según los permisos del propietario del proyecto.

## 2. Autorizar al administrador

1. En https://console.firebase.google.com/project/cetpro-san-pedro/authentication/providers habilita Correo electrónico/contraseña.
2. En Authentication > Users, crea tu usuario administrador o selecciona uno existente. Copia su UID.
3. En Firestore > Datos, crea una colección **cetpro_web_admins**.
4. Crea un documento cuyo ID sea exactamente el UID de Authentication.
5. Agrega el campo **active**, tipo booleano, valor **true**.
6. En Authentication > Settings > Authorized domains, agrega el dominio de Vercel o los dominios donde se usará el sitio, si corresponde.
7. Abre admin.html e inicia sesión con el correo y contraseña del usuario.

El documento cetpro_web/principal se crea automáticamente al publicar los primeros cambios. No necesitas crear manualmente las 93 propiedades.

## 3. Estructura de datos

```
cetpro_web/
  principal
    fields: map      (textos y datos institucionales)
    media: map       (URLs HTTPS: logo, hero, tech, textil, belleza)
    updatedAt: timestamp

cetpro_web_admins/
  <UID del administrador de Authentication>
    active: true    (boolean)
```

El panel comprueba que la colección administrativa no se pueda leer sin autenticación. Los administradores se asignan desde Firebase Console, no desde el sitio público. El portal administrativo no permite crear administradores desde la web. El aula virtual sí ofrece registro público para las cuentas de estudiantes y personas externas.

## 4. Cambiar las imágenes

En admin.html > Logo e imágenes, pega una URL HTTPS directa a la imagen (PNG, JPG o WebP). Pulsa Verificar imagen y comprueba su vista previa. Luego pulsa Publicar cambios.

Un enlace directo debe mostrar la imagen, no una página de álbum ni un recurso privado. Las direcciones personalizadas deben mantenerse activas y públicas. Si una imagen deja de estar disponible, el portal conserva la original. El botón Usar original elimina la URL personalizada.

Solo se guardan URLs (máximo 2048 caracteres), no archivos de imágenes.

## 5. GitHub y Vercel

Descomprime el ZIP y reemplaza los archivos de la versión previa conservando assets/. index.html y admin.html deben estar en la raíz de tu repositorio. No hace falta Node.js ni instalar dependencias.

En Vercel importa el repositorio: Framework Preset Other; Root Directory raíz; Build Command vacío; Output Directory . (raíz); sin variables de entorno.

Página pública: https://TU-DOMINIO.vercel.app/
Administración: https://TU-DOMINIO.vercel.app/admin.html

## 6. Próxima etapa: alumnos y matrícula

Los datos de alumnos del proyecto anterior no se han copiado ni trasladado. Cuando se implemente el módulo, recomendamos exportar únicamente la colección de alumnos pertinente, validar y normalizar identificadores, detectar duplicados por DNI u otro identificador autorizado, realizar una copia de seguridad e importar en una colección privada del proyecto nuevo. No incluir DNI, teléfonos, direcciones, contraseñas, pensiones ni historial académico en cetpro_web.

Antes de importar datos reales se deben definir roles y permisos específicos por administrador, docente y alumno. No uses reglas públicas por comodidad. Las colecciones no previstas permanecen bloqueadas por defecto. La página pública y el panel de contenidos no acceden a USUARIOS ni al proyecto anterior.

Referencias oficiales:
- https://firebase.google.com/docs/auth/web/password-auth
- https://firebase.google.com/docs/firestore/security/rules-structure
- https://firebase.google.com/docs/firestore/security/rules-conditions
- https://vercel.com/docs/builds/configure-a-build

## 7. CETPRO Virtual 1.0 — aula virtual

**IMPORTANTE:** antes de usarla, publica el nuevo archivo completo firestore.rules únicamente en el proyecto **cetpro-san-pedro**. Conserva el respaldo de las reglas actuales. No modifica los documentos existentes; las reglas previas del portal y el permiso administrativo permanecen. La colección USUARIOS y las demás colecciones no previstas siguen privadas. No cambies las reglas de San Tarcisio.

### Acceso y puesta en marcha

- Portal institucional: /index.html
- Aula virtual para estudiantes y público externo: /aula.html
- Registro directo: /aula.html#registro
- Gestión de cursos: /admin-cursos.html (mismo administrador de admin.html).
- Agrega tu dominio Vercel a Authentication > Settings > Authorized domains. Habilita Email/Password. Configura y revisa también la plantilla de verificación de correo y recuperación de contraseña en Authentication.
- En gestión de cursos, pulsa **Crear cursos de ejemplo**. Crea cuatro borradores (IA, HTML/CSS, Canva y Excel), con tres lecciones introductorias cada uno. No sobrescribe cursos si ya existen. Revisa y amplía los contenidos y las horas referenciales antes de publicar.
- Crea o edita un curso: título, área, descripción, nivel, horas, imagen HTTPS (ImageKit recomendado). Guarda como borrador. Añade lecciones (módulo, orden, texto, video YouTube opcional, material HTTPS opcional). Vuelve a Información y cambia estado a Publicado.
- Cualquier persona, sea estudiante matriculado en el CETPRO o visitante externo, puede pulsar Crear cuenta, ingresar nombre y apellidos, correo, contraseña y confirmación. Debe verificar su correo antes de inscribirse. La barra de verificación permite reenviar el enlace y comprobar su estado. La cuenta se crea en Firebase Authentication; al inscribirse se crea su registro privado de curso en Firestore. No otorga permisos administrativos ni matrícula académica oficial. Al inscribirse, puede leer las lecciones y marcar o desmarcar su progreso.
- El administrador consulta los inscritos por curso y puede suspender/reactivar su acceso. Archivar un curso lo retira del catálogo y evita nuevas inscripciones y acceso a lecciones; mantiene las inscripciones y el progreso.
- Desde la versión 1.2 hay cursos gratuitos y de pago con verificación manual en Yape o Plin. No hay cobro automático ni emisión de certificados. El progreso es auto-reportado y no una nota. Tampoco se han importado alumnos del Firebase anterior.

### Colecciones nuevas

- cetpro_lms_courses/{courseId}: metadatos públicos solo si status == published; borradores y archivados solo para admin.
- cetpro_lms_courses/{courseId}/lessons/{lessonId}: contenido privado para administradores y estudiantes con inscripción activa de curso publicado.
- cetpro_lms_enrollments/{uid}__{courseId}: inscripción privada; el estudiante solo inscribe su propia cuenta con correo verificado. El administrador puede cambiar únicamente el estado activo/suspendido.
- cetpro_lms_enrollments/{uid}__{courseId}/progress/{lessonId}: lección completada. Solo el alumno inscrito puede modificarla. No contiene notas ni constancias.

Los datos se escriben en Firebase exclusivamente; no hay un modo de demostración local en CETPRO Virtual. Las imágenes y materiales se alojan externamente; YouTube puede mostrar videos a través de enlaces directos con reproducción permitida. No añadas datos de estudiantes o contenidos confidenciales a URLs públicas. Antes de abrir registros al público configura las medidas contra abuso y consumo de cuota y revisa privacidad/consentimiento institucional. Prueba los permisos con dos cuentas de estudiante y una cuenta admin.

### Despliegue de actualización
Reemplaza los archivos del repositorio de GitHub con el contenido del ZIP (conservando assets). Vercel desplegará cuando se haga push. No es necesario cambiar la configuración de Firebase, el UID administrativo ni crear manualmente las nuevas colecciones. Se crearán cuando publiques un curso o un alumno se inscriba. La nueva versión no modifica las colecciones del proyecto anterior.

## 8. Actualización 1.1 — registro abierto

La versión 1.1 solo cambió la interfaz de registro. La versión 1.2 requiere las reglas nuevas de Firestore antes de configurar cursos de pago. Conserva el proyecto independiente, la lista de administradores y el contenido que ya tengas publicado.

## 9. CETPRO Virtual 1.2 — precios, promociones y verificación de pagos

### Primero, publicar las reglas nuevas

Publica el archivo completo firestore.rules en **cetpro-san-pedro** (no en San Tarcisio). Guarda el respaldo anterior. Las reglas previas del portal institucional, el catálogo y los cursos gratuitos se conservan. No utilices las reglas 1.0 / 1.1 para cursos de pago. No se eliminan documentos ni se modifica el proyecto anterior.

### Configurar la recepción

1. En admin.html o admin-cursos.html entra a **Pagos** / **Pagos e inscripciones** (/admin-pagos.html).
2. Habilita Yape o Plin, o ambos. Escribe el número receptor de 9 dígitos y el titular exacto que verá el participante. Guarda. Utiliza solamente números autorizados para recibir pagos institucionales. No escribas claves, PIN ni credenciales.
3. En Administración de cursos, selecciona un curso, abre Información y en Precio e inscripción elige Gratuito o De pago. Introduce el precio normal en soles.
4. Si quieres una promoción, activa la casilla y define el precio promocional menor al normal y fechas de inicio/fin (hora de Perú UTC-5). El inicio es inclusivo; el fin es exclusivo. El servidor comprueba la vigencia y los importes, guardados en céntimos.
5. Guarda con estado Publicado después de agregar lecciones. Los cursos anteriores sin precio siguen siendo gratuitos; quienes ya tenían acceso activo lo conservan aunque cambie el precio del curso.

### Flujo de estudiante

- La cuenta debe estar verificada por correo. En el catálogo, el estudiante elige un curso.
- Gratuito: inscripción directa, acceso activo.
- De pago: elige un medio habilitado y genera una orden. Se guarda el precio vigente y el destinatario de la orden. La cotización tiene 24 horas; si transcurre el plazo sin pago debe cancelar y crear otra. Si ya pagó dentro del plazo, puede reportar después para que el administrador compruebe la fecha real del abono.
- La página muestra importe, celular y titular. El pago se hace en la aplicación externa de Yape/Plin. El participante ingresa el número de operación de su comprobante, no contraseñas ni códigos de verificación.
- Estado pendiente: sin acceso a lecciones. El administrador abre Gestión de pagos, selecciona Por verificar y coteja importe, destinatario, operación, fecha y abono real (en su aplicación de pago).
- Solo si es correcto, marca la confirmación y pulsa Confirmar pago y activar acceso. La operación queda registrada junto a la activación en una escritura atómica; no puede reutilizarse con la misma billetera/receptor. Si no corresponde, observa la solicitud con un motivo. El participante consulta el estado desde Mis cursos; refresca al entrar.
- Un pago observado no es una devolución. Si ya se recibió dinero, gestionar primero la situación con el participante. No archivar cursos mientras haya órdenes sin resolver. El historial de confirmaciones no descuenta devoluciones hechas fuera del sistema.

### Datos y controles

- cetpro_lms_courses: campos nuevos priceCents, promoCents, promoStart, promoEnd (precio en céntimos; timestamps). Los anuncios pueden cambiar sin perder los accesos ya autorizados.
- cetpro_lms_config/payments: datos de cobro autorizados, exclusivamente número y titular de cada medio, de lectura pública; sin credenciales financieras. La escritura es administrativa.
- cetpro_lms_enrollments: los cursos pagados registran amountCents, method, recipient, recipientName; estados awaiting (orden), pending (reportado), active (confirmado), rejected (observado), canceled (cancelado sin pagar), revoked (suspendido). La operación y la fecha de reporte son privadas; verificación manual con verifiedAt/verifiedBy.
- cetpro_lms_payment_refs: uso único de operación, clave método + número receptor + código normalizado. Solo admin puede leer y crear mediante el batch de confirmación. No permite modificar o borrar confirmaciones desde el cliente.
- El alumno no puede cambiar un pago reportado a activo, ni editar precio, receptor ni un reporte ya enviado. Los administradores identificados por cetpro_web_admins conservan el control. No hay acceso privado a lecciones hasta active.
- La verificación de correo no valida pagos. Las operaciones repetidas o con formato alternativo deben contrastarse con los abonos reales. No se consulta automáticamente la billetera ni se procesa dinero en la web.
- Por seguridad, prueba las reglas con cuentas de alumno y admin antes de aceptar dinero real: inscripción gratuita, intento de autoactivación denegado, orden pagada pendiente sin lecciones, activación admin, intento de reutilizar operación denegado y reporte observado/cancelado.

### Despliegue

Reemplaza los archivos del repositorio con el ZIP 1.2. Publica las reglas incluidas en el proyecto Firebase y configura Yape/Plin desde Gestión de pagos. Los nuevos documentos se crean automáticamente. Todavía no hay cupones ni certificados.

## CETPRO Virtual 1.3 — Ficha pública y temario

1. Antes de subir la nueva versión a GitHub/Vercel, guarda una copia de las reglas actuales del proyecto **cetpro-san-pedro** y publica el nuevo archivo completo `firestore.rules`. No uses estas reglas en San Tarcisio. No se recrean ni se trasladan los cursos, pagos ni inscripciones.
2. Reemplaza los archivos del repositorio por los del ZIP (incluye el nuevo `curso.html`). En el catálogo, la descripción ocupa como máximo seis líneas justificadas. La imagen, el título y el botón enlazan a la ficha individual `curso.html?id=ID_DEL_CURSO`.
3. En **admin-cursos.html > Información**, selecciona el curso ya creado. Completa los campos de la ficha: video público de presentación de YouTube (opcional), resultados de aprendizaje (uno por línea), requisitos, docente, especialidad, biografía y foto HTTPS (opcionales). Conserva la descripción, horas, precio y estado existentes. Guarda el curso. La ficha usa los mismos datos de Firebase.
4. Al guardar un curso existente se sincroniza el temario a partir de las lecciones existentes. También puedes usar **Lecciones > Actualizar temario público**. No es necesario crearlas nuevamente. La duración individual es opcional: edita cada lección e introduce el tiempo estimado en minutos; si está vacío, se muestran únicamente sus títulos y las horas referenciales totales del curso. No se inventan horas de video ni nombres de docentes.
5. El temario se agrupa automáticamente por módulo. La colección `cetpro_lms_courses/{cid}/syllabus/{lid}` almacena exclusivamente título, módulo, orden, duración opcional y fecha de actualización. Las reglas permiten leerla públicamente solo si el curso está publicado; comparan la proyección con la lección original. Guardar o borrar una lección actualiza la proyección mediante el mismo batch. El contenido, materiales y video de cada lección permanecen en la subcolección privada `lessons`, accesible solo a administradores e inscritos activos de un curso publicado.
6. El video de presentación es público, separado del video de cada clase. Si no se ha configurado, aparece la portada y se indica que la presentación está pendiente. Usa únicamente datos y fotos del docente autorizados. YouTube no listado y las URLs directas de PDF pueden compartirse fuera del sitio.
7. El precio y la inscripción mantienen el flujo existente de Yape/Plin. La página no presenta calificaciones, reseñas, garantías, certificados ni cifras de participantes inventadas.
8. Tras publicar las reglas y Vercel, abre una ficha sin iniciar sesión y verifica que solo se muestre el temario público; comprueba también la inscripción y acceso con una cuenta de prueba. Las reglas no se han publicado ni probado en el Firebase real desde esta entrega.

## Versión 1.4 — Cursos reales en la portada y diseño móvil

- El bloque «Reinventa cómo aprendes» de `index.html` consulta automáticamente los documentos con `status == 'published'` de `cetpro_lms_courses` mediante el SDK de Firestore. Usa una suscripción a los cambios del catálogo; muestra portada, categoría, nivel, duración, docente (si se ha configurado), descripción de seis líneas como máximo y precio vigente, incluyendo promociones. Cada tarjeta abre `curso.html?id=...`.
- No se muestran borradores, archivados ni cursos de ejemplo. En caso de error de conexión, se muestra un botón de reintento; no se simulan cursos.
- La información se administra exclusivamente en `admin-cursos.html`. Los antiguos campos de demostración no aparecen en el panel institucional; sus valores se conservan en el documento de contenido por compatibilidad.
- Mejora de cabecera, menú, botones táctiles, tarjetas, filtros, formularios, ficha de curso y navegación del aula para pantallas pequeñas. El menú «Cursos virtuales» dirige al catálogo de la portada y «Aula virtual» conserva el acceso a la plataforma.
- Para actualizar desde 1.3, reemplaza los archivos del ZIP en GitHub y deja que Vercel publique la actualización. **No es necesario volver a publicar las reglas de Firestore** si ya instalaste las de la versión 1.3. Esta actualización no altera reglas ni escribe en Firestore. Todos los cursos existentes se mantienen.

## Versión 1.5 — Registro e inicio de sesión con Google

- En `aula.html` y `curso.html`, los formularios Crear cuenta e Iniciar sesión incluyen «Continuar con Google». La primera autenticación con Google crea la cuenta de Firebase; las siguientes recuperan la misma identidad. Se mantiene el formulario de correo y contraseña, con verificación y recuperación de contraseña.
- Firebase Console > proyecto **cetpro-san-pedro** > Authentication > Método de acceso: deben estar habilitados Google y Correo electrónico/contraseña. En Authentication > Configuración > Dominios autorizados, agrega `cetprosanpedro.vercel.app` (solo el dominio, sin https ni ruta). Autoriza cada dominio adicional desde el que se vaya a utilizar este acceso.
- Sube los archivos de la versión 1.5 a GitHub y espera al despliegue de Vercel. Prueba desde un navegador normal, no incrustado dentro de otra aplicación. Si bloquea las ventanas emergentes, permítelas para el sitio o usa correo y contraseña.
- El registro con Google no crea inscripciones ni activa cursos pagados. Se conserva la verificación de email de Firebase, el flujo de matrícula, las promociones, Yape/Plin y la activación manual del pago. No se modifican las reglas ni se requiere migración. Si Firebase informa de un conflicto con una cuenta previa, usa el método de acceso habitual para no perder el historial.
- Valida el registro real con una cuenta de prueba antes de ofrecer el acceso a los alumnos. No se ha cambiado la configuración de producción de Firebase desde esta entrega.
