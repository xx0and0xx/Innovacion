# Reto cruzado

Mesa virtual para un ejercicio de innovación con personas de distintas áreas. Cada persona escribe los problemas de su área en su carpeta, el facilitador pulsa **Revolver** y a cada una le llega la carpeta de otra área. Luego se voltean cartas de restricción, se escriben ideas, se vota y se cierra con un resumen.

- **Página:** `index.html` (se publica gratis con GitHub Pages).
- **Base de datos:** una hoja de Google Sheets con un Apps Script que hace de API.
- La página consulta la hoja cada 2,5 segundos, así que todos ven los cambios casi en vivo.

## 1. Preparar la hoja de Google (10 min)

1. Crea una hoja de cálculo nueva en Google Drive, por ejemplo *Reto cruzado – BD*.
2. Ve a **Extensiones > Apps Script**, borra lo que haya y pega el contenido de `apps-script/Codigo.gs`.
3. En la línea `const CLAVE_FACILITADOR = 'cambia-esta-clave';`, pon tu propia clave.
4. Guarda, elige la función **configurar** en el menú de funciones y pulsa **Ejecutar**. Acepta los permisos. Se crean las pestañas Estado, Participantes, Carpetas, Aportes y Votos.
5. Pulsa **Implementar > Nueva implementación**, elige el tipo **Aplicación web** y configura:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
6. Copia la **URL de la aplicación web** (termina en `/exec`).

> Si después cambias el código, usa **Implementar > Gestionar implementaciones > Editar > Nueva versión** para que la URL siga siendo la misma.

## 2. Conectar la página

Abre `index.html` y pega la URL en esta línea:

```js
const API_URL='';
```

Para una prueba rápida sin editar el archivo, también puedes abrir la página con `?api=URL_DEL_APPS_SCRIPT` al final del enlace.

## 3. Publicar en GitHub Pages

1. Crea un repositorio (por ejemplo `reto-cruzado`) y sube `index.html` a la raíz.
2. Ve a **Settings > Pages**. En *Branch* elige `main` y la carpeta `/ (root)`, y guarda.
3. En uno o dos minutos la página queda en `https://TU-USUARIO.github.io/reto-cruzado/`.

En el plan gratuito de GitHub, Pages solo funciona con repositorios públicos. La página no contiene la clave ni datos: eso queda en tu Apps Script y en tu hoja.

## 4. Usarla en la sesión por Meet

- **Participantes:** comparte el enlace en el chat de Meet. Cada persona escribe su nombre y su área y se sienta a la mesa.
- **Facilitador:** abre el mismo enlace con `#facilitar` al final (`.../reto-cruzado/#facilitar`) y escribe tu clave. Te aparecen los controles de fases, el temporizador, Reiniciar mesa, y podrás voltear cartas y pulsar Revolver. Comparte esta pantalla en Meet.

### Agenda sugerida para 60 minutos

| Min | Fase | Qué hace el facilitador |
|---|---|---|
| 0–5 | Bienvenida | Comparte el enlace y espera a que todos se sienten |
| 5–12 | Dolores reales | Temporizador de 7 min; cada quien llena su carpeta |
| 12–14 | Revolver | Pulsa Revolver: las carpetas viajan por la mesa |
| 14–19 | ¿Cómo podríamos…? | Temporizador de 5 min |
| 19–34 | Ideas con restricción | Invita a alguien distinto a voltear la carta de cada ronda (cada carta arranca 5 min solos) |
| 34–40 | Votación | Pasa a Votación: se abre el muro, 3 votos por persona |
| 40–55 | Cierre y mini pitch | Pasa a Cierre: ranking; las 3 ideas top se trabajan en salas de Meet |
| 55–60 | Compromisos | Pulsa Copiar resumen y pégalo en un correo |

## Detalles

- Cada navegador recibe un identificador propio, guardado en el equipo. Si alguien cambia de navegador, se sentará como una persona nueva; el facilitador puede quitar puestos sobrantes desde la carpeta.
- **Revolver** reparte las carpetas sin que a nadie le toque la suya y evitando, cuando se puede, que le toque una de su misma área. Las carpetas vacías quedan por fuera.
- Todo queda en la hoja: después de la sesión puedes revisar problemas, preguntas, ideas y votos en sus pestañas.
- Hay 8 cartas de restricción, en orden aleatorio en cada sesión. Puedes cambiarlas en la lista `CARTAS` de `index.html`.
- Las restricciones se acumulan: en la ronda 3, las ideas deben cumplir las tres cartas volteadas. Las ideas de rondas anteriores quedan marcadas con un botón **Ajustar** para adaptarlas a la nueva restricción.
- Cualquier persona sentada puede voltear una carta después de revolver las carpetas. Solo se voltea una carta por ronda: la siguiente se puede voltear cuando termine el tiempo de la ronda, o antes si el facilitador pulsa Detener. Al voltearla, todos ven la carta en grande con el nombre de quien la volteó.
- Si cambias el código del Apps Script, crea una nueva versión de la implementación (Implementar > Gestionar implementaciones > Editar > Nueva versión).
- Cualquier persona con el enlace puede escribir en su propio puesto. Para una sesión interna es suficiente; no la uses para datos sensibles.
