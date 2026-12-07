// La ruta base permite cargar los mismos recursos desde la portada y desde las páginas de /views.
const siteRoot = document.body.dataset.siteRoot || '';

// Marca como activa en la navegación la página que coincide con la URL actual.
const currentPage = window.location.pathname.split('/').filter(Boolean).pop() || 'index.html';
document.querySelectorAll('.nav-item a').forEach(link => {
    const linkPage = link.getAttribute('href').split('/').pop();
    const isCurrentPage = linkPage === currentPage;
    link.closest('.nav-item').classList.toggle('active', isCurrentPage);

    if (isCurrentPage) {
        link.setAttribute('aria-current', 'page');
    } else {
        link.removeAttribute('aria-current');
    }
});

const videoFondo = document.getElementById('video-fondo');
if (videoFondo) {
    // Reduce gradualmente la opacidad del video al desplazarse, sin ocultarlo por completo.
    const opacidadInicial = 0.65;
    const opacidadMinima = 0.22;
    const actualizarOpacidadVideo = () => {
        const progreso = Math.min(window.scrollY / window.innerHeight, 1);
        videoFondo.style.opacity = Math.max(opacidadMinima, opacidadInicial * (1 - progreso));
    };

    window.addEventListener('scroll', actualizarOpacidadVideo, { passive: true });
    window.addEventListener('resize', actualizarOpacidadVideo);
    actualizarOpacidadVideo();

    const controlFondo = document.getElementById('controlar-fondo');
    if (controlFondo) {
        // Mantiene el texto y el nombre accesible del botón sincronizados con el estado del video.
        const actualizarControlFondo = () => {
            const pausado = videoFondo.paused;
            controlFondo.textContent = pausado ? 'Reanudar fondo' : 'Pausar fondo';
            controlFondo.setAttribute('aria-label', pausado ? 'Reanudar video de fondo' : 'Pausar video de fondo');
        };

        controlFondo.addEventListener('click', () => {
            if (videoFondo.paused) {
                videoFondo.play().then(actualizarControlFondo).catch(error => {
                    console.error('No se pudo reanudar el video de fondo.', error);
                    controlFondo.textContent = 'No se pudo reanudar el fondo';
                });
            } else {
                videoFondo.pause();
                actualizarControlFondo();
            }
        });

        videoFondo.addEventListener('play', actualizarControlFondo);
        videoFondo.addEventListener('pause', actualizarControlFondo);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            videoFondo.pause();
            document.querySelector('.hero-video')?.pause();
        }
        actualizarControlFondo();
    }
}

// Inicializa cada carrusel de servicios de forma independiente.
document.querySelectorAll('.servicios-carousel').forEach(carousel => {
    const slides = Array.from(carousel.querySelectorAll('.servicios-carousel-slide'));
    const indicators = Array.from(carousel.querySelectorAll('.servicios-carousel-indicator'));
    const controls = carousel.querySelectorAll('.servicios-carousel-control');

    if (slides.length === 0 || slides.length !== indicators.length) {
        console.error('El carrusel necesita una imagen y un indicador por cada diapositiva.', carousel);
        return;
    }

    let activeSlide = 0;
    let autoplay;

    // Muestra una diapositiva y actualiza sus indicadores accesibles.
    const showSlide = index => {
        activeSlide = (index + slides.length) % slides.length;
        slides.forEach((slide, slideIndex) => {
            slide.hidden = slideIndex !== activeSlide;
        });
        indicators.forEach((indicator, indicatorIndex) => {
            if (indicatorIndex === activeSlide) {
                indicator.setAttribute('aria-current', 'true');
            } else {
                indicator.removeAttribute('aria-current');
            }
        });
    };

    // Pausa el avance automático durante la interacción y respeta la preferencia de movimiento reducido.
    const stopAutoplay = () => window.clearInterval(autoplay);
    const startAutoplay = () => {
        stopAutoplay();
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            autoplay = window.setInterval(() => showSlide(activeSlide + 1), 5000);
        }
    };

    controls.forEach(control => {
        control.addEventListener('click', () => {
            showSlide(activeSlide + Number(control.dataset.direction));
            startAutoplay();
        });
    });

    indicators.forEach(indicator => {
        indicator.addEventListener('click', () => {
            showSlide(Number(indicator.dataset.slideIndex));
            startAutoplay();
        });
    });

    carousel.addEventListener('mouseenter', stopAutoplay);
    carousel.addEventListener('mouseleave', startAutoplay);
    carousel.addEventListener('focusin', stopAutoplay);
    carousel.addEventListener('focusout', event => {
        if (!carousel.contains(event.relatedTarget)) {
            startAutoplay();
        }
    });

    showSlide(activeSlide);
    startAutoplay();
});

// Las noticias y la galería se obtienen mediante AJAX desde archivos JSON.
// Comprueba el estado HTTP, el formato JSON y que la respuesta sea una lista antes de continuar.
function cargarJson(url, onSuccess, onError) {
    const request = new XMLHttpRequest();
    request.open('GET', url);
    request.onload = () => {
        if (request.status < 200 || request.status >= 300) {
            onError(new Error(`La solicitud falló con el estado ${request.status}.`));
            return;
        }

        let data;
        try {
            data = JSON.parse(request.responseText);
        } catch (error) {
            onError(error);
            return;
        }

        if (!Array.isArray(data)) {
            onError(new TypeError('El archivo JSON debe contener una lista.'));
            return;
        }

        onSuccess(data);
    };
    request.onerror = () => onError(new Error(`No se pudo cargar ${url}.`));
    request.send();
}

const noticiasElement = document.getElementById('noticias-dinamicas');
if (noticiasElement) {
    // Convierte los datos de noticias en tarjetas; las entradas con video incluyen un reproductor.
    cargarJson(`${siteRoot}data/noticias.json`, noticias => {
        const cards = noticias.map(noticia => {
            const article = document.createElement('article');
            article.className = 'noticia';

            if (noticia.fecha) {
                const date = document.createElement('time');
                date.dateTime = noticia.fecha;
                date.textContent = new Date(`${noticia.fecha}T00:00:00`).toLocaleDateString('es-ES');
                article.append(date);
            }

            const title = document.createElement('h3');
            title.textContent = noticia.titulo;
            article.append(title);

            if (noticia.tipo === 'video' && noticia.video) {
                const video = document.createElement('video');
                video.className = 'noticia-video';
                video.controls = true;
                video.preload = 'metadata';
                video.playsInline = true;
                video.setAttribute('aria-label', noticia.titulo);

                const source = document.createElement('source');
                source.src = `${siteRoot}${noticia.video}`;
                source.type = 'video/mp4';
                video.append(source);
                video.append('Tu navegador no admite videos HTML5.');
                article.append(video);
            }

            const summary = document.createElement('p');
            summary.textContent = noticia.resumen;

            article.append(summary);
            return article;
        });
        noticiasElement.replaceChildren(...cards);
    }, error => {
        console.error('No se pudieron cargar las novedades.', error);
        noticiasElement.textContent = 'No se pudieron cargar las novedades. Inténtalo más tarde.';
    });
}

const galeriaElement = document.getElementById('galeria-dinamica');
if (galeriaElement) {
    // Genera las fichas del catálogo y transmite el libro y el formato elegidos al presupuesto.
    cargarJson(`${siteRoot}data/galeria.json`, libros => {
        const cards = libros.map(libro => {
            const article = document.createElement('article');
            article.className = 'producto';
            const media = document.createElement('img');
            media.className = 'producto-img';
            media.src = `${siteRoot}${libro.imagen}`;
            media.alt = `Portada del libro ${libro.titulo}`;
            media.loading = 'lazy';

            const title = document.createElement('h3');
            title.textContent = libro.titulo;

            const description = document.createElement('p');
            description.textContent = libro.texto;

            const price = document.createElement('p');
            price.className = 'producto-precio';
            price.textContent = Number(libro.precio).toLocaleString('es-ES', {
                style: 'currency',
                currency: 'EUR'
            });

            const purchase = document.createElement('a');
            purchase.className = 'btn producto-comprar';
            purchase.href = `presupuesto.html?libro=${encodeURIComponent(libro.titulo)}&formato=${encodeURIComponent(libro.formato || '')}`;
            purchase.textContent = 'Solicitar este libro';

            article.append(media);

            if (libro.categoria) {
                const category = document.createElement('p');
                category.className = 'producto-categoria';
                category.textContent = libro.categoria;
                article.append(category);
            }

            article.append(title, description, price, purchase);
            return article;
        });
        galeriaElement.replaceChildren(...cards);
    }, error => {
        console.error('No se pudo cargar la galería.', error);
        galeriaElement.textContent = 'No se pudo cargar la galería. Inténtalo más tarde.';
    });
}

const formPresupuesto = document.getElementById('form-presupuesto');
if (formPresupuesto) {
    // Reúne referencias del formulario para validar campos y actualizar el cálculo sin buscar nodos repetidamente.
    const formStatus = document.getElementById('form-presupuesto-status');
    const producto = document.getElementById('producto');
    const plazo = document.getElementById('plazo');
    const extras = Array.from(formPresupuesto.querySelectorAll('input[name="extra"]'));
    const totalOutput = document.getElementById('presupuesto-total');
    const detalleOutput = document.getElementById('presupuesto-detalle');
    const libroSolicitado = document.getElementById('libro-solicitado');
    const libroSeleccionado = document.getElementById('libro-seleccionado');
    const seccionesHistoria = [
        document.getElementById('seccion-historia'),
        document.getElementById('seccion-autorizacion')
    ];
    const historia = document.getElementById('historia');
    const contadorCaracteres = document.getElementById('contador-caracteres');
    const tituloHistoria = document.getElementById('titulo-historia');
    const categoriaHistoria = document.getElementById('categoria-historia');
    const opcionesAutorizacion = Array.from(
        formPresupuesto.querySelectorAll('input[name="autoriza-publicacion"]')
    );
    const publicarAnonimo = document.getElementById('publicar-anonimo');

    // La opción de anonimato solo se habilita cuando se autoriza la publicación.
    const deseaPublicar = () => opcionesAutorizacion.some(opcion =>
        opcion.checked && opcion.value === 'si'
    );

    opcionesAutorizacion.forEach(opcion => {
        opcion.addEventListener('change', () => {
            publicarAnonimo.disabled = !deseaPublicar();
            if (!deseaPublicar()) {
                publicarAnonimo.checked = false;
            }
        });
    });

    if (historia && contadorCaracteres) {
        // Actualiza el contador y aplica el mínimo de caracteres del relato.
        const actualizarContador = () => {
            contadorCaracteres.textContent = String(historia.value.length);
            historia.setCustomValidity(
                historia.value.trim().length >= 50
                    ? ''
                    : 'Escribe al menos 50 caracteres para tu historia.'
            );
        };
        historia.addEventListener('input', actualizarContador);
        actualizarContador();
    }

    if (tituloHistoria) {
        tituloHistoria.addEventListener('input', () => {
            tituloHistoria.setCustomValidity(
                tituloHistoria.value.trim().length > 0
                    ? ''
                    : 'Introduce un título para tu historia.'
            );
        });
    }

    if (categoriaHistoria) {
        categoriaHistoria.addEventListener('change', () => {
            categoriaHistoria.setCustomValidity(
                categoriaHistoria.value ? '' : 'Selecciona el tipo de vivencia.'
            );
        });
    }

    const parametros = new URLSearchParams(window.location.search);
    const libroUrl = parametros.get('libro');
    const formatoUrl = parametros.get('formato');
    if (libroUrl) {
        // La selección desde la galería desactiva los campos exclusivos de una historia personalizada.
        libroSolicitado.value = libroUrl;
        libroSolicitado.defaultValue = libroUrl;
        libroSeleccionado.textContent = `Has elegido “${libroUrl}”. Completa tus datos de contacto y las opciones del presupuesto.`;
        libroSeleccionado.hidden = false;
        seccionesHistoria.forEach(seccion => {
            seccion.hidden = true;
            seccion.disabled = true;
        });
        detalleOutput.textContent = `Libro seleccionado: ${libroUrl}. Elige las opciones adicionales y confirma el presupuesto.`;
    }
    if (formatoUrl) {
        // Preselecciona el formato enviado desde la ficha del catálogo, si existe entre las opciones.
        for (const opcion of producto.options) {
            if (opcion.value === formatoUrl) {
                producto.value = formatoUrl;
                break;
            }
        }
    }

    // Reglas de validación reutilizadas para los datos de contacto.
    const soloLetras = value => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/.test(value.trim());
    const soloTelefono = value => /^\d{9}$/.test(value);
    const correoValido = value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(value);

    const obtenerDescuento = meses => {
        if (meses > 12) return 0.15;
        if (meses >= 7) return 0.10;
        if (meses >= 4) return 0.05;
        return 0;
    };

    // Recalcula el total con formato, extras y descuento según el plazo seleccionado.
    const actualizarPresupuesto = () => {
        const opcionSeleccionada = producto.options[producto.selectedIndex];
        const precioProducto = Number(opcionSeleccionada?.dataset.precio || 0);
        const numeroMeses = Number(plazo.value);
        const mesesValidos = Number.isInteger(numeroMeses) && numeroMeses >= 1 && numeroMeses <= 24;
        const descuento = mesesValidos ? obtenerDescuento(numeroMeses) : 0;
        const totalExtras = extras.reduce((total, extra) =>
            total + (extra.checked ? Number(extra.dataset.precio) : 0), 0);
        const subtotal = precioProducto + totalExtras;
        const total = subtotal * (1 - descuento);

        totalOutput.value = total.toLocaleString('es-ES', {
            style: 'currency',
            currency: 'EUR'
        });

        if (!precioProducto) {
            detalleOutput.textContent = 'Selecciona un producto para calcular el presupuesto.';
            return;
        }

        const libroDetalle = libroSolicitado.value
            ? `Libro seleccionado: ${libroSolicitado.value}. `
            : '';
        detalleOutput.textContent = `${libroDetalle}Formato: ${precioProducto.toLocaleString('es-ES')} € + extras: ${totalExtras.toLocaleString('es-ES')} € − descuento por plazo: ${Math.round(descuento * 100)} %.`;
    };

    const validarCampoTexto = input => {
        const valor = input.value.trim();
        const limite = Number(input.maxLength);
        const valido = valor.length > 0 && valor.length <= limite && soloLetras(valor);
        input.setCustomValidity(valido ? '' : `Introduce un máximo de ${limite} letras válidas.`);
    };

    const nombre = document.getElementById('nombre');
    const apellidos = document.getElementById('apellidos');
    const telefono = document.getElementById('telefono');
    const email = document.getElementById('email');

    // Valida y normaliza los datos de contacto conforme se escriben.
    nombre.addEventListener('input', () => validarCampoTexto(nombre));
    apellidos.addEventListener('input', () => validarCampoTexto(apellidos));
    telefono.addEventListener('input', () => {
        telefono.value = telefono.value.replace(/\D/g, '').slice(0, 9);
        telefono.setCustomValidity(soloTelefono(telefono.value) ? '' : 'Introduce exactamente 9 dígitos.');
    });
    email.addEventListener('input', () => {
        email.setCustomValidity(correoValido(email.value.trim()) ? '' : 'Introduce un correo electrónico válido.');
    });

    [producto, plazo, ...extras].forEach(control => {
        control.addEventListener('input', actualizarPresupuesto);
        control.addEventListener('change', actualizarPresupuesto);
    });

    formPresupuesto.addEventListener('reset', () => {
        // Conserva el libro elegido desde la galería al limpiar el resto de datos del formulario.
        formStatus.textContent = '';
        window.setTimeout(() => {
            if (libroUrl) {
                libroSolicitado.value = libroUrl;
                if (formatoUrl) {
                    producto.value = formatoUrl;
                }
            }
            actualizarPresupuesto();
            if (historia) {
                historia.setCustomValidity('');
                contadorCaracteres.textContent = '0';
            }
            publicarAnonimo.disabled = true;
        }, 0);
        [nombre, apellidos, telefono, email].forEach(input => input.setCustomValidity(''));
    });

    formPresupuesto.addEventListener('submit', event => {
        // Valida la solicitud y prepara un correo para que el usuario confirme el envío.
        event.preventDefault();
        validarCampoTexto(nombre);
        validarCampoTexto(apellidos);
        telefono.setCustomValidity(soloTelefono(telefono.value) ? '' : 'Introduce exactamente 9 dígitos.');
        email.setCustomValidity(correoValido(email.value.trim()) ? '' : 'Introduce un correo electrónico válido.');

        if (!formPresupuesto.checkValidity()) {
            formPresupuesto.reportValidity();
            formStatus.textContent = 'Revisa los datos de contacto, el presupuesto y la aceptación de la privacidad.';
            return;
        }

        const opcion = producto.options[producto.selectedIndex];
        const libro = libroSolicitado.value
            ? ` para el libro “${libroSolicitado.value}”`
            : '';
        const detallesSolicitud = [
            `Nombre: ${nombre.value.trim()} ${apellidos.value.trim()}`,
            `Teléfono: ${telefono.value}`,
            `Correo de respuesta: ${email.value.trim()}`,
            `Solicitud: ${libro || 'libro personalizado'}`,
            `Formato: ${opcion.value}`,
            `Plazo: ${plazo.value} meses`,
            `Extras: ${extras.filter(extra => extra.checked).map(extra => extra.value).join(', ') || 'Ninguno'}`,
            `Presupuesto calculado: ${totalOutput.value}`,
            'Privacidad: aceptada'
        ];

        if (!libroSolicitado.value) {
            const autorizacion = deseaPublicar()
                ? `Sí${publicarAnonimo.checked ? ', de forma anónima' : ''}`
                : 'No';
            detallesSolicitud.push(
                `Título de la historia: ${tituloHistoria.value.trim()}`,
                `Tipo de vivencia: ${categoriaHistoria.value}`,
                `Autorización de publicación: ${autorizacion}`,
                '',
                'Historia:',
                historia.value.trim()
            );
        }

        const asunto = `Solicitud de presupuesto - ${nombre.value.trim()} ${apellidos.value.trim()}`;
        const cuerpo = detallesSolicitud.join('\n');
        const correo = 'historias.de.la.vida.pagina.web@gmail.com';
        const enlaceCorreo = `mailto:${correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

        formStatus.textContent = `Se abrirá tu aplicación de correo para enviar la solicitud${libro}. Pulsa “Enviar” allí; si no se abre, escribe a ${correo}.`;
        window.location.href = enlaceCorreo;
    });

    actualizarPresupuesto();
}

const mapaElement = document.getElementById('mapa-dinamico');
if (mapaElement) {
    // Crea el mapa de referencia y, si se solicita, calcula una ruta desde la ubicación autorizada.
    const mapaStatus = document.getElementById('mapa-status');
    const botonRuta = document.getElementById('calcular-ruta');

    if (!window.L) {
        mapaStatus.textContent = 'No se pudo cargar la librería del mapa. Comprueba tu conexión a Internet.';
    } else {
        const ubicacionEmpresa = [41.3874, 2.1686];
        const mapa = window.L.map(mapaElement).setView(ubicacionEmpresa, 15);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapa);
        window.L.marker(ubicacionEmpresa).addTo(mapa)
            .bindPopup('HISTORIAS — Barcelona (punto de referencia aproximado)')
            .openPopup();

        let rutaActual;
        let marcadorCliente;

        // La ubicación solo se solicita después de pulsar el botón y conceder permiso en el navegador.
        botonRuta.addEventListener('click', () => {
            if (!navigator.geolocation) {
                mapaStatus.textContent = 'Este navegador no permite obtener tu ubicación.';
                return;
            }

            mapaStatus.textContent = 'Solicitando permiso de ubicación y calculando la ruta...';
            navigator.geolocation.getCurrentPosition(position => {
                const ubicacionCliente = [position.coords.latitude, position.coords.longitude];
                const rutaUrl = `https://router.project-osrm.org/route/v1/driving/${ubicacionCliente[1]},${ubicacionCliente[0]};${ubicacionEmpresa[1]},${ubicacionEmpresa[0]}?overview=full&geometries=geojson`;
                const request = new XMLHttpRequest();
                request.open('GET', rutaUrl);
                request.onload = () => {
                    if (request.status < 200 || request.status >= 300) {
                        mapaStatus.textContent = 'El servicio de rutas no está disponible. Inténtalo más tarde.';
                        return;
                    }

                    let result;
                    try {
                        result = JSON.parse(request.responseText);
                    } catch (error) {
                        console.error('Respuesta inválida del servicio de rutas.', error);
                        mapaStatus.textContent = 'No se pudo interpretar la respuesta del servicio de rutas.';
                        return;
                    }

                    if (result.code !== 'Ok' || !Array.isArray(result.routes) || result.routes.length === 0) {
                        mapaStatus.textContent = 'No se encontró una ruta para esta ubicación.';
                        return;
                    }

                    if (rutaActual) {
                        mapa.removeLayer(rutaActual);
                    }
                    if (marcadorCliente) {
                        mapa.removeLayer(marcadorCliente);
                    }

                    const ruta = result.routes[0];
                    rutaActual = window.L.geoJSON(ruta.geometry, {
                        style: { color: '#c43d79', weight: 5 }
                    }).addTo(mapa);
                    marcadorCliente = window.L.marker(ubicacionCliente).addTo(mapa)
                        .bindPopup('Tu ubicación');
                    mapa.fitBounds(rutaActual.getBounds(), { padding: [24, 24] });
                    mapaStatus.textContent = `Ruta calculada: ${(ruta.distance / 1000).toFixed(1)} km, aproximadamente ${Math.ceil(ruta.duration / 60)} minutos en coche.`;
                };
                request.onerror = () => {
                    mapaStatus.textContent = 'No se pudo conectar con el servicio de rutas. Inténtalo más tarde.';
                };
                request.send();
            }, error => {
                const mensajes = {
                    1: 'No se autorizó el acceso a tu ubicación.',
                    2: 'No se pudo determinar tu ubicación.',
                    3: 'Se agotó el tiempo de espera al obtener tu ubicación.'
                };
                mapaStatus.textContent = mensajes[error.code] || 'Ocurrió un error al obtener tu ubicación.';
            }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
        });
    }
}
