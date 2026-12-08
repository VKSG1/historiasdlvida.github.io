HISTORIAS - De La Vida

Sitio web responsive orientado a compartir historias reales de amor, amistad, superación, memoria y terror, así como a solicitar libros personalizados o elegir títulos de la galería.


Dirección del repositorio: https://github.com/VKSG1/historiasdlvida.github.io


Dirección del hosting: https://vksg1.github.io/historiasdlvida.github.io/

## Contenido del sitio

- **Inicio:** presentación de HISTORIAS, carruseles de imágenes por categoría, accesos temáticos y listado de noticias.
- **Galería:** catálogo dinámico de libros cargado desde `data/galeria.json`.
- **Presupuesto:** simulador con formatos, extras, plazos y descuentos; permite solicitar un libro del catálogo o personalizar uno propio.
- **Contacto:** información de contacto y mapa interactivo con cálculo de ruta desde la ubicación del usuario.

## Tecnologías utilizadas

- HTML5
- CSS3
- JavaScript
- XMLHttpRequest y JSON para la carga dinámica de contenidos
- Leaflet 1.9.4
- OpenStreetMap
- OSRM para calcular rutas


## Estructura del proyecto

```text
vielka_segovia_trabajoHTML/
├── index.html
├── css/
│   └── styles.css
├── data/
│   ├── galeria.json
│   └── noticias.json
├── essets/
│   ├── icons/
│   ├── images/
│   └── videos/
├── js/
│   └── script.js
└── views/
    ├── contacto.html
    ├── galeria.html
    └── presupuesto.html
```

## Ejecución

Debido a que la galería y las noticias utilizan solicitudes AJAX, el proyecto debe ejecutarse mediante un servidor HTTP. Abrir los archivos HTML directamente puede bloquear la carga de los JSON.


## Funcionalidades JavaScript

### Inicio

- Control de reproducción de los videos de fondo.
- Carruseles independientes con botones anterior/siguiente e indicadores.
- Reproducción automática cuando no está activa la preferencia de movimiento reducido.
- Carga de noticias desde `data/noticias.json`.

### Galería

- Generación dinámica de las fichas de libros.
- Formato de precios en euros.
- Enlace al presupuesto con el título y el formato seleccionados.

### Presupuesto

- Dos modalidades: libro de la galería o libro personalizado.
- Validación de nombre, apellidos, teléfono, correo electrónico, relato y privacidad.
- Contador de caracteres y límite de 5.000 caracteres para el relato.
- Descuentos según el plazo:
  - 4 a 6 meses: 5 %
  - 7 a 12 meses: 10 %
  - Más de 12 meses: 15 %
- Extras de portada, dedicatoria y envío a domicilio.
- Apertura de la aplicación de correo con los datos de la solicitud.

### Contacto

- Mapa interactivo centrado aproximadamente en Barcelona.
- Solicitud opcional de ubicación al usuario.
- Cálculo de distancia y duración mediante OSRM.

## Accesibilidad y preferencias

- Navegación con estados `aria-current`.
- Controles con etiquetas accesibles.
- Soporte básico de regiones activas y estados visuales.
- Pausa del carrusel y los videos cuando el usuario configura `prefers-reduced-motion: reduce`.
- Indicadores de carga y mensajes de error en los contenidos dinámicos y el mapa.

## Servicios externos

Para usar todas las funciones se necesita conexión a Internet:

- Leaflet y sus estilos se cargan desde `unpkg.com`.
- Las imágenes del mapa proceden de OpenStreetMap.
- Las rutas se solicitan al servicio público OSRM.

El cálculo de ruta solo se activa después de que el usuario lo solicita y concede el permiso de ubicación del navegador.

## Autoría

Proyecto realizado por Vielka Segovia.
