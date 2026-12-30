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

El panel comprueba que la colección administrativa no se pueda leer sin autenticación. Los administradores se asignan desde Firebase Console, no desde el sitio público. No existe un formulario de registro abierto.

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
