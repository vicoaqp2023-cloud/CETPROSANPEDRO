# CETPRO San Pedro de Aplao — portal administrable (Firebase independiente)

## Versión 1.9 — Continuar curso y valoraciones

### Actualización desde 1.8
1. Conserva el mismo proyecto de Firebase **cetpro-san-pedro** y la variable de entorno secreta `FIREBASE_SERVICE_ACCOUNT_JSON` que ya funciona en Vercel. No borres datos ni crees otro proyecto.
2. Haz copia de las reglas actuales. Publica el nuevo `firestore.rules` únicamente en **cetpro-san-pedro**. Si añadiste otras reglas desde la versión anterior, intégralas para no perder permisos de colecciones adicionales. No modifiques San Tarcisio.
3. Extrae este ZIP y sube su contenido a la raíz del mismo repositorio GitHub, incluyendo `api/valoraciones.js`, `server/reviews-core.cjs`, `lms-resume.js`, `lms-reviews.js`, `lms-reviews-admin.js`, `reviews.css`, y los archivos anteriores. Espera que el despliegue de producción en Vercel esté Ready. No subas credenciales ni claves privadas.
4. Alumno: desde **Mis cursos**, **Mi aprendizaje** o **Mi perfil**, pulsa Continuar curso. El sistema recupera de Firestore la última lección abierta. Si está completada, busca la siguiente lección disponible sin completar, o una pendiente anterior; si todas las lecciones accesibles del módulo están completadas pero falta la evaluación o el trabajo práctico, muestra las acciones correspondientes. No desbloquea módulos ni inicia exámenes por sí solo. Si la última lección ya no existe o está bloqueada, busca una accesible. Si el curso ya terminó con todos los módulos aprobados, muestra la finalización y permite repasar.
5. Para valorar: abre la ficha pública del curso o pulsa **Valorar curso** dentro del aula o Mi aprendizaje. Necesitas correo verificado, inscripción activa y al menos una lección marcada como completada. Selecciona 1 a 5 estrellas y opcionalmente un comentario de hasta 1000 caracteres. Una opinión por alumno y curso. Puede editarla o retirarla.
6. Administrador: `admin-cursos.html` > selecciona curso > **Valoraciones**. Filtra pendientes, publicadas, observadas o retiradas. Revisa el contenido, publica o solicita corrección con motivo. Puedes retirar una opinión ya publicada con un motivo. No puedes modificar la calificación ni el texto del alumno. Modera spam y datos personales, no elimines críticas por ser negativas.
7. La ficha pública muestra el promedio sobre 5, cantidad de opiniones aprobadas, distribución de estrellas y comentarios, en páginas de 12. La portada institucional y el catálogo muestran el resumen de valoraciones, con caché local breve (hasta un minuto) y sin inventar estrellas. Los comentarios públicos solo llevan la etiqueta Estudiante inscrito y fecha de publicación: no muestran nombre, UID, correo ni fotografía del alumno. El estudiante debe evitar incluir datos personales dentro de su comentario; la revisión es manual y no garantiza anonimización del texto.
8. El promedio y distribución de estrellas se actualizan transaccionalmente al moderar, editar o retirar. Las opiniones pendientes, observadas y retiradas no cuentan. Al editar una opinión publicada se retira de inmediato la anterior y se requiere una nueva revisión. Una valoración publicada puede mantenerse si más adelante se suspende la inscripción (la opinión se emitió durante el acceso activo); el alumno puede retirarla. Los cursos archivados ocultan sus reseñas públicas.

### Datos y límites
- La reanudación usa `cetpro_lms_enrollments/{uid}__{cid}/activity/last`, creado desde 1.6. No exige migración. Si no se había registrado actividad, elige una lección pendiente. Guarda la lección consultada, no el segundo de reproducción del video. Funciona entre dispositivos con la misma cuenta, si se guardó correctamente en Firestore.
- Reseñas privadas en `cetpro_lms_courses/{cid}/reviews/{uid}`, copias aprobadas anónimas en `publishedReviews/{randomId}`, resumen público (solo conteo, suma, promedio y distribución) en `rating/summary`. La función `/api/valoraciones` verifica el token y los permisos en acciones privadas, filtra la proyección pública y usa transacciones para evitar duplicados y desajustes de promedio. Los SDK web no tienen permiso directo de lectura/escritura de reseñas ni de escritura del resumen. El endpoint público solo devuelve opiniones aprobadas y de cursos publicados.
- No usa Firebase Storage, servicios de pago nuevos ni datos de otros proyectos. Las consultas públicas y privadas consumen lecturas de Firestore y las funciones de Vercel. Si crece el tráfico, conviene añadir control de volumen, supervisar cuotas y definir la política institucional de moderación.
- Ejecuta `npm test`: 27 pruebas unitarias y de API con datos simulados. Se verificó en una vista local reanudar la última lección, abrir valoraciones desde el aula, enviar una reseña de prueba y ver la bandeja de moderación. No se ha desplegado ni comprobado con Firebase real. Antes de anunciar la función, prueba una cuenta normal y otra administrativa en producción, el acceso a un módulo bloqueado, una reseña pendiente y su publicación, y verifica las reglas.
- Si se retoma un trabajo/práctica/examen no enviado, el borrador no se guarda automáticamente. El sistema recupera la última lección, y señala evaluaciones o trabajos pendientes cuando no hay más lecciones abiertas.

---
**Instrucciones anteriores (1.8 y anteriores) son históricas: usa primero la sección 1.9.**

## Versión 1.8 — Trabajos prácticos y Mi aprendizaje

### Instalación (desde 1.7 o 1.6)
1. Conserva Firebase **cetpro-san-pedro** y tus cuentas, perfiles, cursos, pagos y evaluaciones. No borres documentos. Mantén la variable de entorno secreta de producción `FIREBASE_SERVICE_ACCOUNT_JSON` que ya funciona en Vercel.
2. Haz copia de las reglas actuales. En Firebase Console, proyecto **cetpro-san-pedro** > Firestore > Reglas, copia todo el nuevo `firestore.rules` y pulsa **Publicar**. No apliques estas reglas a San Tarcisio ni a otros proyectos. Si agregaste reglas para nuevas colecciones después de la versión 1.7, intégralas antes de publicar en lugar de perder sus permisos.
3. Extrae el ZIP y sube su contenido a la raíz del mismo repositorio GitHub conectado a Vercel (incluidas las carpetas `api`, `server`, `assets`, el `package.json` y `vercel.json`). Espera que Vercel indique Ready. No incluyas cuentas de servicio, claves privadas ni bancos de respuestas.
4. Admin: abre `admin-cursos.html`, selecciona el curso y entra a **Trabajos prácticos**. Selecciona módulo, activa el requisito si corresponde, completa título, instrucciones y criterios de revisión, guarda. En cursos sin plan activo, configura todos los exámenes y actívalos desde Evaluaciones para exigir las prácticas. En cursos ya activos, el requisito empieza inmediatamente para quienes aún no aprobaron ese módulo. Los módulos ya aprobados conservan su estado.
5. El estudiante encuentra el trabajo en el menú de lecciones de cada módulo. Completa las lecciones y entrega descripción más un PDF o un enlace de Google Drive/Docs, OneDrive o SharePoint. Comparte el enlace únicamente con el docente autorizado. No hay Firebase Storage. El PDF tiene un máximo de 450 KB (450 000 bytes); para archivos grandes utiliza un enlace privado. La comprobación de cabecera y final PDF no equivale a un análisis de malware; trata los archivos recibidos y enlaces como contenido no confiable.
6. Admin: en el mismo módulo abre la entrega, revisa y registra nota de 0 a 20 y observaciones. **Aceptar** finaliza la práctica; **Solicitar corrección** deja observaciones obligatorias y permite una nueva entrega. No hay mínimo de nota práctica; solo el examen exige 14/20. En un módulo con práctica obligatoria, ambos requisitos deben cumplirse para desbloquear el siguiente. El alumno no puede editar mientras haya revisión pendiente ni después de la aceptación; se conserva el historial.
7. Alumno: inicia sesión y pulsa **Mi aprendizaje** (`mi-aprendizaje.html`). Consulta cursos activos, lecciones completadas, módulos aprobados, trabajos pendientes, última lección abierta, mejores y últimas notas de examen, estados y notas de práctica y retroalimentación. El historial presenta los últimos 30 intentos de examen por curso; en el aula se muestran hasta las 20 entregas más recientes por práctica. Los detalles requieren curso publicado con inscripción activa. El progreso no mide minutos de reproducción.
8. Admin: Inscritos > Ver avance muestra también el estado y nota de práctica. La bandeja de trabajos muestra entregas por módulo (40 por página, filtro sobre la página actual). No se incorporan roles docentes separados en esta versión.

### Compatibilidad, seguridad y límites
- La API `/api/practicas` comparte la misma cuenta de servicio existente; no activa servicios de pago adicionales. Usa transacciones con las notas del examen y el estado del módulo. Los documentos privados se crean automáticamente al configurar y entregar. No se concede acceso directo a prácticas, PDFs ni respuestas correctas a SDK cliente; las funciones verifican token y permisos; la descarga está restringida a la propia entrega o administrador activo.
- Una vez obligatoria en un plan activo, la práctica no se puede retirar desde la interfaz, para preservar la evaluación; las instrucciones se pueden actualizar sin perder notas existentes. Las prácticas ya aceptadas no admiten modificación de nota desde esta versión. Un trabajo con corrección permite nueva entrega. No genera certificados ni notas promedio oficiales.
- Los enlaces externos dependen de los permisos de Drive/OneDrive; no se comprueba la disponibilidad del enlace automáticamente. Los archivos consumen almacenamiento y lecturas de Firestore. Los trabajos se conservan; define una política institucional de retención y manejo de información de menores.
- Los cursos antiguos con plan activo sin prácticas conservan la regla anterior. Si añades un requisito después de que un estudiante aprobó el módulo, ese estudiante queda exento de la nueva práctica.
- Ejecuta `npm test`: 19 pruebas unitarias/API simuladas, incluyendo ambos órdenes de aprobación, 14/20 con práctica pendiente, aceptación de 9/20, corrección y reenvío, PDF, permisos y preservación de aprobaciones. No prueba acceso real a Firebase ni despliega. Verifica con un alumno de prueba y administrador antes de publicar para todos, especialmente acceso a otro UID, práctica/corrección/PDF, historial y seguridad de las reglas. 

---
**Guía histórica a continuación. Para actualizar usa primero la versión 1.8 de arriba.**

## Versión 1.7 — Mi perfil y directorio de estudiantes

### Actualización desde 1.6 (seguir estos pasos primero)

1. **Conserva el proyecto Firebase existente `cetpro-san-pedro`**, su Authentication, cursos, inscripciones, evaluaciones y pagos. No hay migración ni borrado. Mantén también la misma variable secreta `FIREBASE_SERVICE_ACCOUNT_JSON` de Vercel (no generar otra si la anterior funciona).
2. Guarda copia de tus reglas actuales de Firestore. Publica el archivo `firestore.rules` de esta entrega **solo en cetpro-san-pedro**. Las reglas 1.6 ya denegaban las fichas por defecto; esta versión añade un bloqueo explícito. NO reemplazar reglas de otros proyectos ni añadir accesos genéricos.
3. Extrae este ZIP y sube el contenido a la raíz del repositorio de GitHub conectado a Vercel, incluyendo `api/perfil.js`, `server/profile-core.cjs`, `mi-perfil.html`, `admin-alumnos.html`, sus JS/CSS y los archivos anteriores. Mantén `vercel.json` y `package.json` en la raíz. No subas claves privadas ni el banco de respuestas.
4. Espera el despliegue de producción de Vercel (Ready). El mismo build y SDK Admin despliegan la nueva función /api/perfil; no es necesario activar Firebase Storage ni crear manualmente las colecciones. Si la función no responde, revisa los archivos y logs de Vercel, y que la cuenta de servicio tenga permiso de lectura/listado de usuarios de Authentication y lectura/escritura de Firestore.
5. Alumno: entra a `aula.html`, inicia sesión y abre **Mi perfil**; también `mi-perfil.html`. Correo verificado para guardar, pero no exige completar los campos opcionales ni modifica el acceso a cursos. La cuenta de correo no cambia desde la ficha.
6. Administrador: **Estudiantes** en el menú del panel, o `admin-alumnos.html`. El directorio incluye cuentas incluso sin cursos, perfiles todavía no completados y cuentas administrativas identificadas como tales. Busca nombre, DNI, celular, correo, colegio, provincia o distrito. Los resultados y filtros de vínculo se muestran por página; si hay más cuentas, pulsa Siguiente. El administrador consulta (no edita) las fichas. En Cursos > Inscritos > Ver ficha se abre directamente el perfil. Ver avance permanece disponible.

### Datos y privacidad

- Campos: nombres y apellidos, tipo y número de documento (DNI 8 dígitos), celular, grupo de edad opcional, departamento, provincia, distrito, dirección opcional, nivel de estudios, grado si cursa secundaria, colegio, año de culminación si corresponde, vínculo con CETPRO, ocupación e intereses. Solo el nombre y aceptar el aviso son obligatorios para guardar; DNI y celular recomendados. La ficha no acredita identidad, matrícula ni grado académico.
- El alumno puede reemplazar o quitar su foto. Si hay una foto válida del proveedor Google, se usa como opción inicial; si no, iniciales. La carga acepta JPG/PNG/WebP hasta 10 MB de origen; recorte central y JPEG 320 × 320, hasta aproximadamente 120 KB. La imagen se guarda por separado en Firestore, **no mediante URLs públicas** ni Storage. Las fotos de Google se consultan mediante su URL de proveedor (pueden dejar de estar disponibles). El directorio no descarga fotos privadas hasta abrir una ficha.
- Los perfiles se guardan en `cetpro_lms_profiles/{uid}` y la foto cargada en `cetpro_lms_profiles/{uid}/private/photo`. Desde los SDK web todos los accesos directos están denegados. La API privada verifica token revocado, UID, rol y tipos de datos; el propietario verificado puede guardar su ficha; solo los administradores activos pueden listar o consultar otras fichas. La revisión evita guardar cambios encima de una edición concurrente. No se registran claves privadas ni datos personales en logs de errores.
- El nombre de la ficha es el nombre actualizado del directorio, no reemplaza automáticamente los nombres históricos de inscripciones ni el nombre de Firebase Authentication. No hay cambios de correo ni contraseña en esta pantalla. No se verifica el DNI con RENIEC, no se exige una dirección exacta, no se solicitan fechas de nacimiento ni contactos de terceros. Los campos geográficos son de texto; no validan una dirección oficial. El aviso de privacidad orienta a los menores a completar la ficha con apoyo de su responsable, pero no sustituye un proceso institucional de autorización verificable. Define el aviso y política de retención y acceso de la institución antes de solicitar datos de menores.
- El avance muestra marcas de lección y módulos aprobados (no tiempo real de reproducción). Los cursos archivados pueden no mostrar detalles al alumno. El sistema previo de evaluaciones, promociones, pagos y acceso continúa sin cambios de lógica.

### Pruebas antes de ofrecerlo al público

Ejecuta `npm test` (17 tests unitarios/API con datos simulados). Se probó también el formulario dinámico, guardado y ficha administrativa en una vista local con datos ficticios. No se ha desplegado ni probado contra producción. Valida con una cuenta de alumno de prueba y otra administrativa: editar perfil, omitir DNI/celular/dirección, cambiar estudios, cargar/quitar foto, revisar la consulta administrativa y comprobar que una cuenta de alumno no pueda llamar a directory/student ni leer otra ficha directamente. Prueba además que los cursos y exámenes anteriores sigan accesibles según los permisos vigentes.

---
**Las secciones siguientes son históricas (1.0 a 1.6). Para el despliegue actual utiliza los pasos de la versión 1.7 de arriba.**


**Importante: esta guía conserva las instrucciones históricas de las versiones anteriores. Para instalar o actualizar a la versión 1.6, utiliza primero el apartado final «Versión 1.6» y no apliques las antiguas instrucciones de despliegue.**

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

Para la versión 1.6 (actual), sigue los pasos de instalación del apartado final de esta guía. Las evaluaciones requieren Node.js 22, el SDK Admin, una función de Vercel y una variable de entorno privada. Conserva todos los archivos del ZIP, incluidos api/, server/, package.json y vercel.json. No uses la configuración estática de versiones anteriores.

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

## Versión 1.6 — Avance individual y evaluaciones obligatorias

Esta actualización conserva las inscripciones, cuentas, pagos, progreso existente, promociones, información y diseño de la versión 1.5. Los cursos no cambian de comportamiento hasta activar las evaluaciones de cada uno. La publicación de esta versión requiere actualizar las reglas de Firestore y desplegar una función de Vercel para calificar del lado del servidor.

### Instalación (una sola vez; proyecto cetpro-san-pedro)

1. Guarda una copia de las reglas actuales de **Cloud Firestore > Reglas** del proyecto `cetpro-san-pedro`. Aplica el archivo completo `firestore.rules` de esta versión y pulsa Publicar. No publiques estas reglas en el proyecto antiguo santarcisio2025. No borres documentos.
2. La calificación automática y el desbloqueo requieren el SDK Admin en Vercel. Desde Firebase Console > Configuración del proyecto > Cuentas de servicio > Firebase Admin SDK, genera una clave privada del proyecto **cetpro-san-pedro**. Preferiblemente usa una cuenta de servicio dedicada con los permisos mínimos de lectura de usuarios de Authentication y acceso a Firestore. Mantén la clave protegida. No compartas el archivo con nadie, no lo subas a GitHub, no lo incluyas en JavaScript web y no lo envíes por chat.
3. En tu proyecto Vercel, Settings > Environment Variables, agrega **FIREBASE_SERVICE_ACCOUNT_JSON**. Como valor copia el contenido completo del JSON de la cuenta de servicio (incluidas las llaves exteriores). Selecciona entorno Production y marca Sensitive si está disponible. No uses prefijos PUBLIC, VITE ni NEXT_PUBLIC. Si utilizas un entorno de prueba, configura allí una cuenta y proyecto de prueba adecuados; la función incluida verifica que project_id sea cetpro-san-pedro.
4. Descomprime este ZIP y sube su contenido a la raíz de tu repositorio GitHub, preservando las carpetas `api/`, `server/`, `assets/`, `tests/` y los archivos `package.json`, `vercel.json`, `.gitignore`, HTML, CSS y JS. El archivo de configuración de Vercel instala firebase-admin, construye los archivos estáticos en public/ y despliega /api/evaluacion como función Node.js. No subas el directorio public/ generado localmente; se crea durante el despliegue. Si agregaste la variable después del despliegue, haz Redeploy en Vercel. Esta versión está diseñada para el repositorio Vercel, no para hosting estático puro.
5. Accede a https://cetprosanpedro.vercel.app/admin-cursos.html y verifica que la nueva opción Evaluaciones carga los módulos. Si aparece "Falta configurar la función de evaluaciones en Vercel", revisa la variable y vuelve a desplegar. Si muestra "La función de evaluaciones aún no está disponible", confirma que api/evaluacion.js, package.json y vercel.json estén en la raíz prevista por Vercel, sin una carpeta adicional en el repositorio. Si las lecciones no cargan, comprueba que publicaste las reglas 1.6.

### Seguimiento de los estudiantes

En Administración de cursos > selecciona un curso > Inscritos > Ver avance. Verás porcentaje de lecciones marcadas, cantidad de módulos aprobados, última lección abierta y su fecha/hora (Perú), las lecciones terminadas/pendientes y sus fechas, mejor nota por módulo, último resultado e intentos disponibles, e historial de los últimos 50 exámenes. Si el alumno agotó todos sus intentos, puedes autorizar **3 intentos más** en el detalle de ese módulo. El historial no se elimina. La última visita se empieza a registrar con esta versión; las visitas históricas no pueden reconstruirse, pero las marcas de progreso existentes se mantienen. El registro no es un monitoreo en vivo ni prueba cuánto tiempo vio un video o si hizo la actividad práctica.

### Configurar un examen por módulo

- En Lecciones, comprueba que el módulo y el número de orden sean consistentes, y pulsa Actualizar temario público.
- Selecciona Evaluaciones. El sistema agrupa las lecciones por su nombre de módulo exacto y ordena los módulos según la primera lección (orden ascendente). Usa el desplegable para elegir uno.
- Escribe entre 5 y 20 preguntas con cuatro alternativas distintas; señala una correcta. Todas tienen el mismo peso. Recomendación: 10 preguntas para que cada acierto valga 2 puntos y siete aciertos sean exactamente 14/20.
- Si tienes el archivo privado Banco_Privado_Examenes_IA_20h.json, elige Importar banco privado de preguntas, selecciona el archivo desde tu equipo, elige el contenido que corresponda al módulo (verifica el nombre) y pulsa Cargar preguntas en este examen. Revisa y guarda. Repite por cada módulo. El JSON se lee en tu navegador y solo se guardan las preguntas elegidas por la función autorizada. **No subas ese archivo a GitHub, Vercel, ImageKit, Google Drive público ni al material del curso: contiene las claves correctas.**
- Una vez guardado un examen válido en TODOS los módulos, pulsa Activar evaluaciones y bloqueo por módulo. Esto aplica también a los alumnos que se inscribieron antes. Sus marcas de lecciones se conservan, pero el acceso a módulos posteriores queda sujeto a la aprobación de los anteriores.
- Al activar se congela la estructura: ya no se pueden crear o eliminar lecciones, editar su módulo ni reordenarlas. Puedes actualizar contenido, título, video, PDF, duración y preguntas. Las notas previas se conservan al cambiar preguntas. Si necesitas cambiar la estructura pedagógica, crea una nueva edición del curso; no elimines el plan o los documentos de evaluación desde Firebase.
- El estudiante debe tener acceso activo, correo verificado y todas las lecciones del módulo marcadas como completadas antes de rendir. Tiene tres intentos, ampliables por el administrador en Ver avance. Calificación entre 0 y 20 con dos decimales; solo se aprueba con el equivalente exacto a 14/20 o más. Cada intento queda registrado y el mejor resultado se conserva. Aprobar desbloquea el módulo siguiente. Aprobar el último completa el curso. No se emite certificado automáticamente.
- No se comprueba automáticamente el proyecto práctico ni se obliga a ver el video en su totalidad: las evaluaciones son de selección múltiple y el progreso es autodeclarado por el estudiante. Para un certificado formal, aplica una evaluación práctica con evidencias y revisión docente.

### Seguridad y pruebas previas a activar un curso de pago

La función /api/evaluacion verifica el token de Firebase Auth (incluyendo revocación), el rol de administrador para gestionar preguntas, la inscripción activa, el curso publicado, los módulos anteriores, las lecciones completadas y el límite de intentos. Corrige exclusivamente en el servidor, sin enviar claves al alumno ni permitirle escribir sus notas o aprobación. Los resultados se escriben en transacciones y repetir el mismo identificador de envío no consume otro intento. Las reglas bloquean lectura directa de lecciones futuras y escrituras de notas por el cliente. El temario público contiene títulos, no el contenido privado. Los enlaces a YouTube/PDF ya conocidos pueden compartirse fuera de la plataforma: no son DRM. No es un examen supervisado.

Antes de activar un curso con alumnos reales, crea un curso de prueba con dos módulos, al menos una lección por módulo, un examen de 10 preguntas por módulo y una cuenta de estudiante. Valida:
- Inscripción de estudiante no activa: no puede acceder ni rendir.
- Estudiante activo: puede ver el primer módulo, no el contenido del segundo.
- El examen no se habilita hasta marcar todas las lecciones.
- 6 aciertos = 12/20: no desbloquea. 7 aciertos = 14/20: desbloquea.
- Agotamiento de 3 intentos, autorización de 3 adicionales desde Inscritos, preservación de historial.
- Una cuenta de alumno no puede consultar las respuestas correctas ni alterar notas, plan o estados de pago; la lectura directa de la lección bloqueada debe dar permiso denegado.
- Progreso previo y pagos conservados; alumno suspendido pierde acceso.
- Usa una cuenta de administrador y otra de alumno para evaluar los permisos reales. Asegúrate de no dejar reglas generales de acceso público que anulen las restricciones.
- Las pruebas locales incluidas (`npm test`) verifican la lógica y el flujo API contra datos simulados. También se revisó la UI con datos ficticios. No se ha desplegado ni probado el backend contra tu Firebase/Vercel real, y las reglas no se han compilado en el emulador de Firestore. Haz la prueba real antes de habilitar a tus alumnos.

Nuevos documentos: `cetpro_lms_courses/{cid}/evaluation/plan` (estructura protegida), `.../examKeys/{mid}` (preguntas y claves privadas, solo servidor), `cetpro_lms_enrollments/{eid}/evaluation/state` (estado y notas), `.../attempts/{id}` (historial) y `.../activity/last` (última lección abierta). No se crea otra base de datos.
