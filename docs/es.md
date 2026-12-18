# Smart Oil Gauge

Controla el nivel de tus depósitos de gasóleo con Smart Oil Gauge.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Smart Oil Gauge** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abre la pestaña **Configuración** e introduce el **correo** y la **contraseña** de tu cuenta Smart Oil Gauge (la de app.smartoilgauge.com; el servicio no tiene clave de API). Otros ajustes: el intervalo de actualización (el medidor envía datos cada hora aproximadamente, 3600 s por defecto) y el umbral de nivel bajo (20 % por defecto). **Probar la conexión** comprueba tu cuenta.

## Uso

Abre la pestaña **Descubrimiento** y añade los depósitos encontrados: cada uno se convierte en un dispositivo con el nivel de gasóleo (%), el volumen (litros, convertidos desde los galones del servicio) y la batería del medidor (buena = 100 %, correcta = 50 %, baja = 10 %). Los valores vienen de la nube: la integración necesita Internet y no accede a la red local (transporte: nube). El servicio no se limita a ciertos países.

## Escenas y paneles

**Disparadores**: _Nivel de depósito bajo_ (un depósito baja del umbral; variables: nombre, nivel, volumen) y _Medidor sin conexión_ (el servicio lo ve sin conexión). Cada uno se activa una vez por cambio, con filtro por depósito.

**Acción**: _Actualizar los niveles_ lee la nube ahora; salidas: número de depósitos y nivel más bajo.

**Widget**: _Depósitos de gasóleo_ muestra un medidor por depósito, el estado, la última lectura y el volumen, con botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-smart-oil-gauge/issues).
