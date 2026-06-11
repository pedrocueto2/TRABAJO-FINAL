/* ==========================================
   LÓGICA DEL PORTAL - FINANZAS EN FAMILIA
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- VISTAS / RUTAS (SPA) ---
    function mostrarVista(vista) {
        const heroSection = document.querySelector('.hero');
        const herramientasSection = document.getElementById('herramientas');
        const metasSection = document.getElementById('metas');
        const consejosSection = document.getElementById('consejos');
        const perfilSection = document.getElementById('perfil-section');
        const footerSection = document.querySelector('footer');

        if (vista === 'perfil') {
            if (heroSection) heroSection.style.display = 'none';
            if (herramientasSection) herramientasSection.style.display = 'none';
            if (metasSection) metasSection.style.display = 'none';
            if (consejosSection) consejosSection.style.display = 'none';
            if (perfilSection) perfilSection.style.display = 'block';
            if (footerSection) footerSection.style.display = 'none';
            
            // Redibujar gráfico si la pestaña del simulador pro está activa
            const activeProfileTab = document.querySelector('.profile-tab-btn.active');
            if (activeProfileTab && activeProfileTab.getAttribute('data-profile-tab') === 'simulator') {
                if (typeof calcularInteresCompuestoPro === 'function') calcularInteresCompuestoPro();
            }
        } else {
            if (heroSection) heroSection.style.display = 'block';
            if (herramientasSection) herramientasSection.style.display = 'block';
            if (metasSection) metasSection.style.display = 'block';
            if (consejosSection) consejosSection.style.display = 'block';
            if (perfilSection) perfilSection.style.display = 'none';
            if (footerSection) footerSection.style.display = 'block';
            
            // Forzar recálculo al mostrar la vista pública
            if (typeof calcularInteresCompuesto === 'function') calcularInteresCompuesto();
        }
    }

    // Interceptar clics en enlaces de navegación para simular cambio de página
    function vincularNavegacionVistas() {
        const enlaces = document.querySelectorAll('a[href^="#"], .logo, #navLogo');
        
        enlaces.forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href') || '#';
                
                if (href === '#' || link.classList.contains('logo') || link.id === 'navLogo') {
                    e.preventDefault();
                    mostrarVista('public');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (href === '#perfil-section') {
                    e.preventDefault();
                    mostrarVista('perfil');
                    activarProfileTab('wallet');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (href.startsWith('#') && href.length > 1) {
                    e.preventDefault();
                    const targetSec = document.querySelector(href);
                    if (targetSec) {
                        e.preventDefault();
                        mostrarVista('public');
                        // Un breve retardo para asegurar que la sección esté visible antes del scroll
                        setTimeout(() => {
                            targetSec.scrollIntoView({ behavior: 'smooth' });
                        }, 50);
                    }
                }
            });
        });
    }

    // --- TABS MANAGEMENT ---
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    function activarTab(targetTab) {
        tabButtons.forEach(btn => {
            if (btn.getAttribute('data-tab') === targetTab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.getAttribute('id') === `content-${targetTab}`) {
                content.classList.add('active');
            }
        });

        if (targetTab === 'interes') {
            calcularInteresCompuesto();
        } else if (targetTab === 'presupuesto') {
            calcularPresupuesto();
        }
    }

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            activarTab(targetTab);
        });
    });

    // --- 1. CALCULADORA DE INTERÉS COMPUESTO ---
    const slideInicial = document.getElementById('slide-inicial');
    const slideMensual = document.getElementById('slide-mensual');
    const slideTasa = document.getElementById('slide-tasa');
    const slideTiempo = document.getElementById('slide-tiempo');

    const valInicial = document.getElementById('val-inicial');
    const valMensual = document.getElementById('val-mensual');
    const valTasa = document.getElementById('val-tasa');
    const valTiempo = document.getElementById('val-tiempo');

    const resInvertido = document.getElementById('res-invertido');
    const resIntereses = document.getElementById('res-intereses');
    const resTotal = document.getElementById('res-total');

    const svgChart = document.getElementById('svg-chart');
    const chartGrid = document.getElementById('chart-grid');
    const chartArea = document.getElementById('chart-area');
    const chartLineInvested = document.getElementById('chart-line-invested');
    const chartLineTotal = document.getElementById('chart-line-total');

    function formatearMoneda(valor) {
        return new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
            maximumFractionDigits: 0
        }).format(valor).replace('MXN', '$');
    }

    function calcularInteresCompuesto() {
        if (!slideInicial || !slideMensual || !slideTasa || !slideTiempo) return;
        const ingresos = parseFloat(slideInicial.value);
        const gastos = parseFloat(slideMensual.value);
        const anos = parseInt(slideTasa.value);
        const inicial = parseFloat(slideTiempo.value);

        // Actualizar etiquetas en la interfaz
        if (valInicial) valInicial.textContent = formatearMoneda(ingresos);
        if (valMensual) valMensual.textContent = formatearMoneda(gastos);
        if (valTasa) valTasa.textContent = `${anos} ${anos === 1 ? 'Año' : 'Años'}`;
        if (valTiempo) valTiempo.textContent = formatearMoneda(inicial);

        // Ahorro mensual neto
        const mensualAhorro = Math.max(0, ingresos - gastos);
        const mesesTotales = anos * 12;
        const tasaMensual = 0.08 / 12; // 8% anual estimado de rendimiento (e.g. fondo de inversión o cuenta de alto rendimiento)

        let totalInvertidoAcum = inicial;
        let balanceAcum = inicial;
        
        // Historial anual para el gráfico (punto 0 inicial)
        const historial = [{
            ano: 0,
            invertido: inicial,
            total: inicial
        }];

        for (let mes = 1; mes <= mesesTotales; mes++) {
            balanceAcum = balanceAcum * (1 + tasaMensual) + mensualAhorro;
            totalInvertidoAcum += mensualAhorro;

            // Guardamos el punto cada 12 meses (fin de año)
            if (mes % 12 === 0) {
                historial.push({
                    ano: mes / 12,
                    invertido: totalInvertidoAcum,
                    total: balanceAcum
                });
            }
        }

        const interesesGenerados = Math.max(0, balanceAcum - totalInvertidoAcum);

        // Mostrar resultados principales
        if (resInvertido) resInvertido.textContent = formatearMoneda(totalInvertidoAcum);
        if (resIntereses) resIntereses.textContent = formatearMoneda(interesesGenerados);
        if (resTotal) resTotal.textContent = formatearMoneda(balanceAcum);

        // Dibujar Gráfico SVG
        dibujarGrafico(historial, totalInvertidoAcum, balanceAcum, anos);
    }

    function dibujarGrafico(historial, finalInvertido, finalTotal, anos) {
        if (!chartGrid || !chartArea || !chartLineInvested || !chartLineTotal) return;
        const maxVal = finalTotal;
        const width = 500;
        const height = 220;
        const paddingLeft = 50;
        const paddingRight = 20;
        const paddingTop = 20;
        const paddingBottom = 30;

        const chartWidth = width - paddingLeft - paddingRight;
        const chartHeight = height - paddingTop - paddingBottom;

        // Limpiar cuadrícula
        chartGrid.innerHTML = '';

        // Dibujar líneas de cuadrícula horizontales (3 líneas)
        for (let i = 0; i <= 3; i++) {
            const ratio = i / 3;
            const y = height - paddingBottom - ratio * chartHeight;
            const valorCuadrícula = ratio * maxVal;

            // Línea
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", paddingLeft);
            line.setAttribute("y1", y);
            line.setAttribute("x2", width - paddingRight);
            line.setAttribute("y2", y);
            line.setAttribute("class", "grid-line");
            chartGrid.appendChild(line);

            // Texto de valor
            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", paddingLeft - 8);
            text.setAttribute("y", y + 4);
            text.setAttribute("text-anchor", "end");
            text.textContent = formatearMonedaAbreviado(valorCuadrícula);
            chartGrid.appendChild(text);
        }

        // Generar las coordenadas de los puntos
        const puntosInvertido = [];
        const puntosTotal = [];

        historial.forEach((pt) => {
            const ratioX = pt.ano / anos;
            const x = paddingLeft + ratioX * chartWidth;
            
            const ratioYInvertido = pt.invertido / maxVal;
            const yInvertido = height - paddingBottom - ratioYInvertido * chartHeight;

            const ratioYTotal = pt.total / maxVal;
            const yTotal = height - paddingBottom - ratioYTotal * chartHeight;

            puntosInvertido.push(`${x},${yInvertido}`);
            puntosTotal.push(`${x},${yTotal}`);
        });

        // Dibujar etiquetas de años en el eje X
        const pasoAno = Math.ceil(anos / 5);
        for (let a = 0; a <= anos; a += pasoAno) {
            const ratioX = a / anos;
            const x = paddingLeft + ratioX * chartWidth;
            const y = height - 10;

            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", x);
            text.setAttribute("y", y);
            text.setAttribute("text-anchor", "middle");
            text.textContent = `A${a}`;
            chartGrid.appendChild(text);
        }

        // Crear strings de comandos de rutas (Paths)
        const pathLineInvertido = `M ${puntosInvertido.join(' L ')}`;
        const pathLineTotal = `M ${puntosTotal.join(' L ')}`;
        const pathAreaTotal = `M ${paddingLeft},${height - paddingBottom} L ${puntosTotal.join(' L ')} L ${width - paddingRight},${height - paddingBottom} Z`;

        chartLineInvested.setAttribute('d', pathLineInvertido);
        chartLineTotal.setAttribute('d', pathLineTotal);
        chartArea.setAttribute('d', pathAreaTotal);
    }

    function formatearMonedaAbreviado(valor) {
        if (valor >= 1000000) {
            return `$${(valor / 1000000).toFixed(1)}M`;
        } else if (valor >= 1000) {
            return `$${(valor / 1000).toFixed(0)}k`;
        }
        return `$${valor.toFixed(0)}`;
    }

    // Event listeners para sliders de interés compuesto
    [slideInicial, slideMensual, slideTasa, slideTiempo].forEach(slide => {
        if (slide) slide.addEventListener('input', calcularInteresCompuesto);
    });

    // --- 1.1 SINCRONIZACIÓN DINÁMICA CON BILLETERA / TARJETA ---
    const syncWalletContainer = document.getElementById('sync-wallet-container');
    const syncWalletToggle = document.getElementById('sync-wallet-toggle');

    function sincronizarSimuladorConBilletera() {
        const usuario = obtenerUsuarioActualDB();
        
        if (!usuario) {
            // No hay sesión activa: ocultar toggle y habilitar todo
            if (syncWalletContainer) syncWalletContainer.style.display = 'none';
            habilitarInputsSimulador();
            return;
        }

        // Mostrar contenedor de sincronización
        if (syncWalletContainer) syncWalletContainer.style.display = 'block';

        const isSyncActive = syncWalletToggle && syncWalletToggle.checked;

        if (isSyncActive) {
            const transacciones = usuario.transacciones || [];
            const totalDepositos = transacciones.filter(t => t.tipo === 'deposito').reduce((acc, t) => acc + t.monto, 0);
            const totalRetiros = transacciones.filter(t => t.tipo === 'retiro').reduce((acc, t) => acc + t.monto, 0);
            const saldoActual = usuario.saldo || 0;

            // Sincronizar "Dinero Ahorrado" con el Saldo Real
            if (slideTiempo) {
                if (saldoActual > parseFloat(slideTiempo.max)) {
                    slideTiempo.max = Math.ceil(saldoActual / 10000) * 10000;
                }
                slideTiempo.value = saldoActual;
                slideTiempo.disabled = true;
                const parent = slideTiempo.closest('.input-group');
                if (parent) {
                    const valEl = parent.querySelector('.input-value');
                    if (valEl) valEl.classList.add('synced');
                }
            }

            // Sincronizar "Ingresos" con los ingresos reales de la tarjeta (Depósitos)
            if (slideInicial) {
                if (totalDepositos > 0) {
                    if (totalDepositos > parseFloat(slideInicial.max)) {
                        slideInicial.max = Math.ceil(totalDepositos / 5000) * 5000;
                    }
                    slideInicial.value = totalDepositos;
                    slideInicial.disabled = true;
                    const parent = slideInicial.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.add('synced');
                    }
                } else {
                    slideInicial.disabled = false;
                    const parent = slideInicial.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.remove('synced');
                    }
                }
            }

            // Sincronizar "Gastos" con los retiros reales (Gastos)
            if (slideMensual) {
                if (totalRetiros > 0) {
                    if (totalRetiros > parseFloat(slideMensual.max)) {
                        slideMensual.max = Math.ceil(totalRetiros / 5000) * 5000;
                    }
                    slideMensual.value = totalRetiros;
                    slideMensual.disabled = true;
                    const parent = slideMensual.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.add('synced');
                    }
                } else {
                    slideMensual.disabled = false;
                    const parent = slideMensual.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.remove('synced');
                    }
                }
            }
        } else {
            habilitarInputsSimulador();
        }

        // Recalcular interés compuesto
        calcularInteresCompuesto();
    }

    function habilitarInputsSimulador() {
        [slideTiempo, slideInicial, slideMensual].forEach(slide => {
            if (slide) {
                slide.disabled = false;
                const parent = slide.closest('.input-group');
                if (parent) {
                    const valEl = parent.querySelector('.input-value');
                    if (valEl) valEl.classList.remove('synced');
                }
            }
        });
    }

    if (syncWalletToggle) {
        syncWalletToggle.addEventListener('change', sincronizarSimuladorConBilletera);
    }

    // --- 1.2 GESTIÓN DEL DASHBOARD DE PERFIL DE USUARIO ---
    const profileTabButtons = document.querySelectorAll('.profile-tab-btn');
    const profileTabContents = document.querySelectorAll('.profile-tab-content');

    function activarProfileTab(targetTab) {
        profileTabButtons.forEach(btn => {
            if (btn.getAttribute('data-profile-tab') === targetTab) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        profileTabContents.forEach(content => {
            content.classList.remove('active');
            if (content.getAttribute('id') === `profile-content-${targetTab}`) {
                content.classList.add('active');
            }
        });

        // Dibujar gráfico o renderizar metas si se selecciona su pestaña respectiva
        if (targetTab === 'simulator') {
            calcularInteresCompuestoPro();
        } else if (targetTab === 'goals') {
            renderMetasPerfil();
        } else if (targetTab === 'presupuesto') {
            calcularPresupuesto();
        }
    }

    profileTabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-profile-tab');
            activarProfileTab(targetTab);
        });
    });

    // Elementos del Simulador Pro dentro del Perfil
    const profileSlideInicial = document.getElementById('profile-slide-inicial');
    const profileSlideMensual = document.getElementById('profile-slide-mensual');
    const profileSlideTasa = document.getElementById('profile-slide-tasa');
    const profileSlideTiempo = document.getElementById('profile-slide-tiempo');

    const profileValInicial = document.getElementById('profile-val-inicial');
    const profileValMensual = document.getElementById('profile-val-mensual');
    const profileValTasa = document.getElementById('profile-val-tasa');
    const profileValTiempo = document.getElementById('profile-val-tiempo');

    const profileResInvertido = document.getElementById('profile-res-invertido');
    const profileResIntereses = document.getElementById('profile-res-intereses');
    const profileResTotal = document.getElementById('profile-res-total');

    const profileSvgChart = document.getElementById('profile-svg-chart');
    const profileChartGrid = document.getElementById('profile-chart-grid');
    const profileChartArea = document.getElementById('profile-chart-area');
    const profileChartLineInvested = document.getElementById('profile-chart-line-invested');
    const profileChartLineTotal = document.getElementById('profile-chart-line-total');

    function calcularInteresCompuestoPro() {
        if (!profileSlideInicial) return;
        const ingresos = parseFloat(profileSlideInicial.value);
        const gastos = parseFloat(profileSlideMensual.value);
        const anos = parseInt(profileSlideTasa.value);
        const inicial = parseFloat(profileSlideTiempo.value);

        profileValInicial.textContent = formatearMoneda(ingresos);
        profileValMensual.textContent = formatearMoneda(gastos);
        profileValTasa.textContent = `${anos} ${anos === 1 ? 'Año' : 'Años'}`;
        profileValTiempo.textContent = formatearMoneda(inicial);

        const mensualAhorro = Math.max(0, ingresos - gastos);
        const mesesTotales = anos * 12;
        const tasaMensual = 0.08 / 12;

        let totalInvertidoAcum = inicial;
        let balanceAcum = inicial;
        
        const historial = [{
            ano: 0,
            invertido: inicial,
            total: inicial
        }];

        for (let mes = 1; mes <= mesesTotales; mes++) {
            balanceAcum = balanceAcum * (1 + tasaMensual) + mensualAhorro;
            totalInvertidoAcum += mensualAhorro;

            if (mes % 12 === 0) {
                historial.push({
                    ano: mes / 12,
                    invertido: totalInvertidoAcum,
                    total: balanceAcum
                });
            }
        }

        const interesesGenerados = Math.max(0, balanceAcum - totalInvertidoAcum);

        profileResInvertido.textContent = formatearMoneda(totalInvertidoAcum);
        profileResIntereses.textContent = formatearMoneda(interesesGenerados);
        profileResTotal.textContent = formatearMoneda(balanceAcum);

        dibujarGraficoPro(historial, totalInvertidoAcum, balanceAcum, anos);
    }

    function dibujarGraficoPro(historial, finalInvertido, finalTotal, anos) {
        if (!profileSvgChart) return;
        const maxVal = finalTotal;
        const width = 500;
        const height = 220;
        const paddingLeft = 50;
        const paddingRight = 20;
        const paddingTop = 20;
        const paddingBottom = 30;

        const chartWidth = width - paddingLeft - paddingRight;
        const chartHeight = height - paddingTop - paddingBottom;

        profileChartGrid.innerHTML = '';

        // Líneas de cuadrícula
        for (let i = 0; i <= 3; i++) {
            const ratio = i / 3;
            const y = height - paddingBottom - ratio * chartHeight;
            const valorGrid = ratio * maxVal;

            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", paddingLeft);
            line.setAttribute("y1", y);
            line.setAttribute("x2", width - paddingRight);
            line.setAttribute("y2", y);
            line.setAttribute("class", "grid-line");
            profileChartGrid.appendChild(line);

            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", paddingLeft - 8);
            text.setAttribute("y", y + 4);
            text.setAttribute("text-anchor", "end");
            text.textContent = formatearMonedaAbreviado(valorGrid);
            profileChartGrid.appendChild(text);
        }

        const puntosInvertido = [];
        const puntosTotal = [];

        historial.forEach((pt) => {
            const ratioX = pt.ano / anos;
            const x = paddingLeft + ratioX * chartWidth;
            
            const ratioYInvertido = pt.invertido / maxVal;
            const yInvertido = height - paddingBottom - ratioYInvertido * chartHeight;

            const ratioYTotal = pt.total / maxVal;
            const yTotal = height - paddingBottom - ratioYTotal * chartHeight;

            puntosInvertido.push(`${x},${yInvertido}`);
            puntosTotal.push(`${x},${yTotal}`);
        });

        // Años en eje X
        const pasoAno = Math.ceil(anos / 5);
        for (let a = 0; a <= anos; a += pasoAno) {
            const ratioX = a / anos;
            const x = paddingLeft + ratioX * chartWidth;
            const y = height - 10;

            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", x);
            text.setAttribute("y", y);
            text.setAttribute("text-anchor", "middle");
            text.textContent = `A${a}`;
            profileChartGrid.appendChild(text);
        }

        const pathLineInvertido = `M ${puntosInvertido.join(' L ')}`;
        const pathLineTotal = `M ${puntosTotal.join(' L ')}`;
        const pathAreaTotal = `M ${paddingLeft},${height - paddingBottom} L ${puntosTotal.join(' L ')} L ${width - paddingRight},${height - paddingBottom} Z`;

        profileChartLineInvested.setAttribute('d', pathLineInvertido);
        profileChartLineTotal.setAttribute('d', pathLineTotal);
        profileChartArea.setAttribute('d', pathAreaTotal);
    }

    [profileSlideInicial, profileSlideMensual, profileSlideTasa, profileSlideTiempo].forEach(slide => {
        if (slide) slide.addEventListener('input', calcularInteresCompuestoPro);
    });

    // Control de sincronización del perfil
    const profileSyncWalletContainer = document.getElementById('profile-sync-wallet-container');
    const profileSyncWalletToggle = document.getElementById('profile-sync-wallet-toggle');

    function sincronizarSimuladorProConBilletera() {
        const usuario = obtenerUsuarioActualDB();
        if (!usuario) {
            if (profileSyncWalletContainer) profileSyncWalletContainer.style.display = 'none';
            habilitarInputsSimuladorPro();
            return;
        }

        if (profileSyncWalletContainer) profileSyncWalletContainer.style.display = 'block';

        const isSyncActive = profileSyncWalletToggle && profileSyncWalletToggle.checked;

        if (isSyncActive) {
            const transacciones = usuario.transacciones || [];
            const totalDepositos = transacciones.filter(t => t.tipo === 'deposito').reduce((acc, t) => acc + t.monto, 0);
            const totalRetiros = transacciones.filter(t => t.tipo === 'retiro').reduce((acc, t) => acc + t.monto, 0);
            const saldoActual = usuario.saldo || 0;

            if (profileSlideTiempo) {
                if (saldoActual > parseFloat(profileSlideTiempo.max)) {
                    profileSlideTiempo.max = Math.ceil(saldoActual / 10000) * 10000;
                }
                profileSlideTiempo.value = saldoActual;
                profileSlideTiempo.disabled = true;
                const parent = profileSlideTiempo.closest('.input-group');
                if (parent) {
                    const valEl = parent.querySelector('.input-value');
                    if (valEl) valEl.classList.add('synced');
                }
            }

            if (profileSlideInicial) {
                if (totalDepositos > 0) {
                    if (totalDepositos > parseFloat(profileSlideInicial.max)) {
                        profileSlideInicial.max = Math.ceil(totalDepositos / 5000) * 5000;
                    }
                    profileSlideInicial.value = totalDepositos;
                    profileSlideInicial.disabled = true;
                    const parent = profileSlideInicial.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.add('synced');
                    }
                } else {
                    profileSlideInicial.disabled = false;
                    const parent = profileSlideInicial.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.remove('synced');
                    }
                }
            }

            if (profileSlideMensual) {
                if (totalRetiros > 0) {
                    if (totalRetiros > parseFloat(profileSlideMensual.max)) {
                        profileSlideMensual.max = Math.ceil(totalRetiros / 5000) * 5000;
                    }
                    profileSlideMensual.value = totalRetiros;
                    profileSlideMensual.disabled = true;
                    const parent = profileSlideMensual.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.add('synced');
                    }
                } else {
                    profileSlideMensual.disabled = false;
                    const parent = profileSlideMensual.closest('.input-group');
                    if (parent) {
                        const valEl = parent.querySelector('.input-value');
                        if (valEl) valEl.classList.remove('synced');
                    }
                }
            }
        } else {
            habilitarInputsSimuladorPro();
        }

        calcularInteresCompuestoPro();
    }

    function habilitarInputsSimuladorPro() {
        [profileSlideTiempo, profileSlideInicial, profileSlideMensual].forEach(slide => {
            if (slide) {
                slide.disabled = false;
                const parent = slide.closest('.input-group');
                if (parent) {
                    const valEl = parent.querySelector('.input-value');
                    if (valEl) valEl.classList.remove('synced');
                }
            }
        });
    }

    if (profileSyncWalletToggle) {
        profileSyncWalletToggle.addEventListener('change', sincronizarSimuladorProConBilletera);
    }

    // Funciones de actualización y sincronización agregadas del Perfil
    function sincronizarTodo() {
        sincronizarSimuladorConBilletera();
        sincronizarSimuladorProConBilletera();
        actualizarPerfilUI();
    }

    function actualizarPerfilUI() {
        const usuario = obtenerUsuarioActualDB();
        
        if (!usuario) {
            return;
        }

        const profileBalanceVal = document.getElementById('profile-wallet-balance-val');
        const profileUsernameVal = document.getElementById('profile-wallet-username-val');

        if (profileUsernameVal) profileUsernameVal.textContent = usuario.nombre;
        if (profileBalanceVal) profileBalanceVal.textContent = formatearMoneda(usuario.saldo || 0);
        
        const inputIngreso = document.getElementById('input-ingreso-mensual');
        if (inputIngreso) {
            inputIngreso.value = usuario.saldo || 0;
            calcularPresupuesto();
        }

        renderProfileTransactions(usuario.transacciones || []);
        renderMetasPerfil();
    }

    function renderProfileTransactions(transacciones) {
        const profileTxBody = document.getElementById('profile-wallet-tx-body');
        if (!profileTxBody) return;
        profileTxBody.innerHTML = '';

        if (!transacciones || transacciones.length === 0) {
            profileTxBody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 1.5rem; background: transparent;">
                        No hay movimientos registrados en esta cuenta.
                    </td>
                </tr>
            `;
            return;
        }

        const reversa = [...transacciones].reverse();
        reversa.forEach(tx => {
            const tr = document.createElement('tr');
            tr.style.borderBottom = '1px solid rgba(255,255,255,0.02)';
            
            const colorMonto = tx.tipo === 'deposito' ? 'var(--color-primary)' : '#EF4444';
            const signo = tx.tipo === 'deposito' ? '+' : '-';
            
            tr.innerHTML = `
                <td style="padding: 0.6rem 0.8rem; font-weight: 500; color: var(--text-primary);">${tx.concepto}</td>
                <td style="padding: 0.6rem 0.8rem; color: var(--text-muted); font-size: 0.75rem;">${tx.fecha}</td>
                <td style="padding: 0.6rem 0.8rem; text-align: right; font-weight: 700; color: ${colorMonto};">
                    ${signo}${formatearMoneda(tx.monto)}
                </td>
            `;
            profileTxBody.appendChild(tr);
        });
    }

    function renderMetasPerfil() {
        const profileGoalsList = document.getElementById('profile-goals-list');
        if (!profileGoalsList) return;
        profileGoalsList.innerHTML = '';

        const metasArray = JSON.parse(localStorage.getItem('ahorrafuturo_metas')) || [];

        if (metasArray.length === 0) {
            profileGoalsList.innerHTML = `
                <div class="empty-goals-msg" style="grid-column: 1 / -1; padding: 2rem; border-radius: 12px; border: 1px dashed var(--border-glass); text-align: center; color: var(--text-secondary);">
                    <p>Aún no has agregado metas financieras.</p>
                    <p style="font-size: 0.85rem; margin-top: 0.5rem;">Utiliza el formulario de metas para plantear tu primer objetivo de ahorro.</p>
                </div>
            `;
            return;
        }

        metasArray.forEach((meta) => {
            const faltante = Math.max(0, meta.objetivo - meta.actual);
            const progresoPct = Math.min(100, Math.round((meta.actual / meta.objetivo) * 100));
            const mensualRequerido = meta.plazo > 0 ? (faltante / meta.plazo) : 0;

            const card = document.createElement('div');
            card.className = 'goal-card-display';
            card.style.margin = '0';
            card.innerHTML = `
                <div class="goal-card-header">
                    <div class="goal-card-title">${meta.nombre}</div>
                    <div class="goal-card-category">${meta.categoria}</div>
                </div>
                
                <div class="goal-card-body">
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Objetivo</div>
                        <div class="goal-body-val" style="font-size: 1.1rem;">${formatearMoneda(meta.objetivo)}</div>
                    </div>
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Ahorrado</div>
                        <div class="goal-body-val highlight" style="font-size: 1.1rem;">${formatearMoneda(meta.actual)}</div>
                    </div>
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Mensualidad</div>
                        <div class="goal-body-val" style="color: var(--color-secondary); font-size: 1.1rem;">${formatearMoneda(mensualRequerido)}</div>
                    </div>
                </div>
                
                <div class="goal-card-progress">
                    <div class="goal-progress-nums">
                        <span>Progreso: ${progresoPct}%</span>
                        <span>Plazo: ${meta.plazo} ${meta.plazo === 1 ? 'mes' : 'meses'}</span>
                    </div>
                    <div class="goal-progress-bar-outer">
                        <div class="goal-progress-bar-inner" style="width: ${progresoPct}%"></div>
                    </div>
                </div>
            `;
            profileGoalsList.appendChild(card);
        });
    }

    // Movimientos bancarios dentro del Perfil
    const btnProfileDepositTab = document.getElementById('btnProfileDepositTab');
    const btnProfileWithdrawTab = document.getElementById('btnProfileWithdrawTab');
    const formProfileDeposit = document.getElementById('form-profile-deposit');
    const formProfileWithdraw = document.getElementById('form-profile-withdraw');
    const profileDepositAmount = document.getElementById('profile-deposit-amount');
    const profileWithdrawAmount = document.getElementById('profile-withdraw-amount');

    function ocultarProfileWalletForms() {
        if (formProfileDeposit) formProfileDeposit.style.display = 'none';
        if (formProfileWithdraw) formProfileWithdraw.style.display = 'none';
    }

    if (btnProfileDepositTab) {
        btnProfileDepositTab.addEventListener('click', () => {
            const isVisible = formProfileDeposit.style.display === 'flex';
            ocultarProfileWalletForms();
            if (!isVisible) {
                formProfileDeposit.style.display = 'flex';
                if (profileDepositAmount) setTimeout(() => profileDepositAmount.focus(), 50);
            }
        });
    }

    if (btnProfileWithdrawTab) {
        btnProfileWithdrawTab.addEventListener('click', () => {
            const isVisible = formProfileWithdraw.style.display === 'flex';
            ocultarProfileWalletForms();
            if (!isVisible) {
                formProfileWithdraw.style.display = 'flex';
                if (profileWithdrawAmount) setTimeout(() => profileWithdrawAmount.focus(), 50);
            }
        });
    }

    if (formProfileDeposit) {
        formProfileDeposit.addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = parseFloat(profileDepositAmount.value);
            if (isNaN(amount) || amount <= 0) return;

            const usuario = obtenerUsuarioActualDB();
            if (usuario) {
                const now = new Date();
                const fechaStr = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
                
                usuario.saldo = (usuario.saldo || 0) + amount;
                
                const nuevaTx = {
                    tipo: 'deposito',
                    monto: amount,
                    concepto: 'Depósito de ahorro',
                    fecha: fechaStr
                };
                
                if (!usuario.transacciones) usuario.transacciones = [];
                usuario.transacciones.push(nuevaTx);
                
                guardarUsuarioActualDB(usuario);
                sincronizarTodo();
                
                profileDepositAmount.value = '';
                ocultarProfileWalletForms();
                
                mostrarToast(`Depósito de ${formatearMoneda(amount)} realizado con éxito en tu tarjeta.`, 'success');
            }
        });
    }

    if (formProfileWithdraw) {
        formProfileWithdraw.addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = parseFloat(profileWithdrawAmount.value);
            if (isNaN(amount) || amount <= 0) return;

            const usuario = obtenerUsuarioActualDB();
            if (usuario) {
                const saldoActual = usuario.saldo || 0;
                if (amount > saldoActual) {
                    mostrarToast('Fondos insuficientes para realizar este retiro.', 'error');
                    return;
                }

                const now = new Date();
                const fechaStr = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
                
                usuario.saldo = saldoActual - amount;
                
                const nuevaTx = {
                    tipo: 'retiro',
                    monto: amount,
                    concepto: 'Retiro de efectivo',
                    fecha: fechaStr
                };
                
                if (!usuario.transacciones) usuario.transacciones = [];
                usuario.transacciones.push(nuevaTx);
                
                guardarUsuarioActualDB(usuario);
                sincronizarTodo();
                
                profileWithdrawAmount.value = '';
                ocultarProfileWalletForms();
                
                mostrarToast(`Retiro de ${formatearMoneda(amount)} exitoso. Generando recibo...`, 'success');
                abrirReceiptModal(usuario.nombre, usuario.email, amount, saldoActual, usuario.saldo, fechaStr);
            }
        });
    }


    // --- 2. PLANIFICADOR DE PRESUPUESTO 50/30/20 ---
    const inputIngreso = document.getElementById('input-ingreso-mensual');
    const budgetNeedsVal = document.getElementById('budget-needs-val');
    const budgetWantsVal = document.getElementById('budget-wants-val');
    const budgetSavingsVal = document.getElementById('budget-savings-val');

    const barNeeds = document.getElementById('bar-needs');
    const barWants = document.getElementById('bar-wants');
    const barSavings = document.getElementById('bar-savings');

    function calcularPresupuesto() {
        let ingreso = parseFloat(inputIngreso.value);
        if (isNaN(ingreso) || ingreso < 0) {
            ingreso = 0;
        }

        const necesidades = ingreso * 0.50;
        const deseos = ingreso * 0.30;
        const ahorro = ingreso * 0.20;

        budgetNeedsVal.textContent = formatearMoneda(necesidades);
        budgetWantsVal.textContent = formatearMoneda(deseos);
        budgetSavingsVal.textContent = formatearMoneda(ahorro);

        // Animación de barras proporcionales
        setTimeout(() => {
            barNeeds.style.width = '50%';
            barWants.style.width = '30%';
            barSavings.style.width = '20%';
        }, 100);
    }

    if (inputIngreso) inputIngreso.addEventListener('input', calcularPresupuesto);


    // --- 3. RETO DE LAS 52 SEMANAS ---
    const weeksGridContainer = document.getElementById('weeks-grid-container');
    const selectMultiplier = document.getElementById('select-multiplier');
    const challengeSaved = document.getElementById('challenge-saved');
    const challengeRemaining = document.getElementById('challenge-remaining');
    const challengePctVal = document.getElementById('challenge-pct-val');
    const challengeProgressBar = document.getElementById('challenge-progress-bar');
    const btnResetChallenge = document.getElementById('btn-reset-challenge');

    let completedWeeks = JSON.parse(localStorage.getItem('ahorrafuturo_reto_weeks')) || [];

    function renderRetoSemanas() {
        if (!weeksGridContainer) return;
        weeksGridContainer.innerHTML = '';
        const multiplier = selectMultiplier ? parseInt(selectMultiplier.value) : 1;
        
        let totalAhorrado = 0;
        let totalTeorico = 0;

        for (let i = 1; i <= 52; i++) {
            const valorSemana = i * multiplier;
            totalTeorico += valorSemana;
            
            const isCompleted = completedWeeks.includes(i);
            if (isCompleted) {
                totalAhorrado += valorSemana;
            }

            const bubble = document.createElement('div');
            bubble.className = `week-bubble ${isCompleted ? 'completed' : ''}`;
            bubble.innerHTML = `
                <span class="week-num">Semana ${i}</span>
                <span class="week-value">${formatearMoneda(valorSemana)}</span>
                <div class="week-checkbox">${isCompleted ? '✓' : ''}</div>
            `;

            bubble.addEventListener('click', () => {
                toggleSemana(i);
            });

            weeksGridContainer.appendChild(bubble);
        }

        const restante = totalTeorico - totalAhorrado;
        const pctProgreso = Math.round((completedWeeks.length / 52) * 100);

        if (challengeSaved) challengeSaved.textContent = formatearMoneda(totalAhorrado);
        if (challengeRemaining) challengeRemaining.textContent = formatearMoneda(restante);
        if (challengePctVal) challengePctVal.textContent = `${pctProgreso}%`;
        if (challengeProgressBar) challengeProgressBar.style.width = `${pctProgreso}%`;
    }

    function toggleSemana(semanaNum) {
        const index = completedWeeks.indexOf(semanaNum);
        if (index > -1) {
            completedWeeks.splice(index, 1); // Quitar de completado
        } else {
            completedWeeks.push(semanaNum); // Agregar a completado
        }
        localStorage.setItem('ahorrafuturo_reto_weeks', JSON.stringify(completedWeeks));
        renderRetoSemanas();
    }

    if (selectMultiplier) selectMultiplier.addEventListener('change', renderRetoSemanas);
    
    if (btnResetChallenge) {
        btnResetChallenge.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que deseas reiniciar todo el progreso de tu reto de 52 semanas?')) {
                completedWeeks = [];
                localStorage.setItem('ahorrafuturo_reto_weeks', JSON.stringify(completedWeeks));
                renderRetoSemanas();
            }
        });
    }


    // --- 4. PLANIFICADOR DE METAS DE AHORRO ---
    const formNuevaMeta = document.getElementById('form-nueva-meta');
    const goalsListContainer = document.getElementById('goals-list-container');

    let metas = JSON.parse(localStorage.getItem('ahorrafuturo_metas')) || [];

    function renderMetas() {
        if (!goalsListContainer) return;
        goalsListContainer.innerHTML = '';

        if (metas.length === 0) {
            goalsListContainer.innerHTML = `
                <div class="empty-goals-msg">
                    <p>Aún no has agregado metas financieras.</p>
                    <p style="font-size: 0.85rem; margin-top: 0.5rem;">Utiliza el formulario de la izquierda para plantear tu primer objetivo de ahorro.</p>
                </div>
            `;
            renderMetasPerfil();
            return;
        }

        metas.forEach((meta) => {
            const faltante = Math.max(0, meta.objetivo - meta.actual);
            const progresoPct = Math.min(100, Math.round((meta.actual / meta.objetivo) * 100));
            const mensualRequerido = meta.plazo > 0 ? (faltante / meta.plazo) : 0;

            const card = document.createElement('div');
            card.className = 'goal-card-display';
            card.innerHTML = `
                <div class="goal-card-header">
                    <div class="goal-card-title">${meta.nombre}</div>
                    <div class="goal-card-category">${meta.categoria}</div>
                </div>
                
                <div class="goal-card-body">
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Objetivo</div>
                        <div class="goal-body-val">${formatearMoneda(meta.objetivo)}</div>
                    </div>
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Ahorrado</div>
                        <div class="goal-body-val highlight">${formatearMoneda(meta.actual)}</div>
                    </div>
                    <div class="goal-body-block">
                        <div class="goal-body-lbl">Ahorro Mensual</div>
                        <div class="goal-body-val" style="color: var(--color-secondary);">${formatearMoneda(mensualRequerido)}</div>
                    </div>
                </div>
                
                <div class="goal-card-progress">
                    <div class="goal-progress-nums">
                        <span>Progreso: ${progresoPct}%</span>
                        <span>Plazo: ${meta.plazo} ${meta.plazo === 1 ? 'mes' : 'meses'}</span>
                    </div>
                    <div class="goal-progress-bar-outer">
                        <div class="goal-progress-bar-inner" style="width: ${progresoPct}%"></div>
                    </div>
                </div>

                <div class="goal-actions">
                    <button class="btn-goal-action add-progress" data-id="${meta.id}">+ Sumar Ahorro</button>
                    <button class="btn-goal-action delete" data-id="${meta.id}">Eliminar</button>
                </div>
            `;

            // Configurar botones de acción de cada tarjeta de meta
            card.querySelector('.add-progress').addEventListener('click', () => {
                const cantidadAAgregar = prompt(`¿Cuánto dinero quieres agregar al ahorro para "${meta.nombre}"?`);
                const valorNumerico = parseFloat(cantidadAAgregar);
                if (!isNaN(valorNumerico) && valorNumerico > 0) {
                    meta.actual += valorNumerico;
                    localStorage.setItem('ahorrafuturo_metas', JSON.stringify(metas));
                    renderMetas();
                }
            });

            card.querySelector('.delete').addEventListener('click', () => {
                if (confirm(`¿Estás seguro de que quieres eliminar la meta "${meta.nombre}"?`)) {
                    metas = metas.filter(m => m.id !== meta.id);
                    localStorage.setItem('ahorrafuturo_metas', JSON.stringify(metas));
                    renderMetas();
                }
            });

            goalsListContainer.appendChild(card);
        });
        
        // Sincronizar con el panel de perfil
        renderMetasPerfil();
    }

    if (formNuevaMeta) {
        formNuevaMeta.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const nombre = document.getElementById('meta-nombre').value;
            const categoria = document.getElementById('meta-categoria').value;
            const objetivo = parseFloat(document.getElementById('meta-objetivo').value);
            const actual = parseFloat(document.getElementById('meta-actual').value) || 0;
            const plazo = parseInt(document.getElementById('meta-plazo').value);

            if (nombre && objetivo > 0 && plazo > 0) {
                const nuevaMeta = {
                    id: Date.now().toString(),
                    nombre,
                    categoria,
                    objetivo,
                    actual,
                    plazo
                };

                metas.push(nuevaMeta);
                localStorage.setItem('ahorrafuturo_metas', JSON.stringify(metas));
                
                formNuevaMeta.reset();
                renderMetas();
            }
        });
    }


    // --- 5. SECCIÓN DE CONSEJOS INTELIGENTES DE AHORRO ---
    const tipsContainer = document.getElementById('tips-container');
    const filterButtons = document.querySelectorAll('.filter-btn');

    let bookmarkedTips = JSON.parse(localStorage.getItem('ahorrafuturo_bookmarks')) || [];

    const consejosData = [
        {
            id: 'tip-1',
            icon: '🏠',
            category: 'hogar',
            categoryName: 'Hogar y Energía',
            title: 'Optimiza el Consumo Fantasma',
            desc: 'Los electrodomésticos en modo Standby representan hasta el 10% del consumo de luz. Desconéctalos por la noche o usa multitomas inteligentes.',
            impact: 'Alto'
        },
        {
            id: 'tip-2',
            icon: '🛍️',
            category: 'compras',
            categoryName: 'Compras',
            title: 'Aplica la Regla de las 72 Horas',
            desc: 'Al ver un antojo no esencial, espera 3 días enteros antes de adquirirlo. Te sorprenderás de cuántos gastos impulsivos evitas con esta regla.',
            impact: 'Muy Alto'
        },
        {
            id: 'tip-3',
            icon: '📈',
            category: 'finanzas',
            categoryName: 'Estrategias Financieras',
            title: 'Automatiza tu Ahorro del Día Uno',
            desc: 'Configura una transferencia automática desde tu banco a tu cuenta de ahorros el mismo día que recibes tu sueldo. Ahorra antes de gastar.',
            impact: 'Muy Alto'
        },
        {
            id: 'tip-4',
            icon: '🍽️',
            category: 'compras',
            categoryName: 'Alimentación',
            title: 'Prepara menús semanales (Meal Prep)',
            desc: 'Planificar lo que comerás en la semana evita que pidas comida cara a domicilio y reduce el desperdicio de comida del refrigerador en un 30%.',
            impact: 'Medio'
        },
        {
            id: 'tip-5',
            icon: '🔌',
            category: 'hogar',
            categoryName: 'Servicios',
            title: 'Audita tus suscripciones fantasma',
            desc: 'Cancela servicios de streaming, apps o membresías de gimnasio que no hayas usado en los últimos 30 días. Tu dinero se va en goteo.',
            impact: 'Alto'
        },
        {
            id: 'tip-6',
            icon: '🏦',
            category: 'finanzas',
            categoryName: 'Finanzas Personales',
            title: 'Invierte tu fondo de emergencia',
            desc: 'Mantén tu fondo de emergencias en cuentas de renta fija de bajo riesgo y liquidez inmediata que rindan al nivel de la inflación.',
            impact: 'Alto'
        }
    ];

    function renderTips(filtro = 'todos') {
        tipsContainer.innerHTML = '';
        
        const consejosFiltrados = consejosData.filter((consejo) => {
            if (filtro === 'todos') return true;
            if (filtro === 'guardados') return bookmarkedTips.includes(consejo.id);
            return consejo.category === filtro;
        });

        if (consejosFiltrados.length === 0) {
            tipsContainer.innerHTML = `
                <div class="empty-goals-msg" style="grid-column: 1 / -1;">
                    <p>No tienes consejos guardados todavía.</p>
                    <p style="font-size: 0.85rem; margin-top: 0.5rem;">Marca tus consejos favoritos con la estrella para verlos agrupados aquí.</p>
                </div>
            `;
            return;
        }

        consejosFiltrados.forEach((c) => {
            const isBookmarked = bookmarkedTips.includes(c.id);
            const card = document.createElement('div');
            card.className = 'tip-card';
            card.innerHTML = `
                <div>
                    <div class="tip-icon">${c.icon}</div>
                    <div class="tip-cat-badge">${c.categoryName}</div>
                    <h4 class="tip-title">${c.title}</h4>
                    <p class="tip-desc">${c.desc}</p>
                </div>
                <div class="tip-footer">
                    <div class="tip-impact">Impacto: <span>${c.impact}</span></div>
                    <button class="btn-bookmark ${isBookmarked ? 'bookmarked' : ''}" data-id="${c.id}">
                        ${isBookmarked ? '★' : '☆'}
                    </button>
                </div>
            `;

            // Event listener de guardar/favorito
            card.querySelector('.btn-bookmark').addEventListener('click', (e) => {
                const button = e.target;
                const index = bookmarkedTips.indexOf(c.id);
                if (index > -1) {
                    bookmarkedTips.splice(index, 1);
                    button.textContent = '☆';
                    button.classList.remove('bookmarked');
                } else {
                    bookmarkedTips.push(c.id);
                    button.textContent = '★';
                    button.classList.add('bookmarked');
                }
                localStorage.setItem('ahorrafuturo_bookmarks', JSON.stringify(bookmarkedTips));
                
                // Si estamos en la pestaña de guardados y desmarcamos uno, volvemos a filtrar
                if (filtro === 'guardados') {
                    renderTips('guardados');
                }
            });

            tipsContainer.appendChild(card);
        });
    }

    // Manejo de clicks en filtros de consejos
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.getAttribute('data-filter');
            renderTips(filter);
        });
    });


    // --- INICIALIZACIONES AL CARGAR LA PÁGINA ---
    vincularNavegacionVistas();
    sincronizarTodo();
    
    // Determinar qué pantalla mostrar al cargar la página
    const usuarioSesionActiva = obtenerUsuarioActualDB();
    if (usuarioSesionActiva) {
        mostrarVista('perfil');
        activarProfileTab('wallet');
    } else {
        mostrarVista('public');
    }

    calcularPresupuesto();
    renderRetoSemanas();
    renderMetas();
    renderTips('todos');
    actualizarNavbarAuth();


    // --- 6. GESTIÓN DE AUTENTICACIÓN (LOGIN / REGISTRO) ---
    const authModal = document.getElementById('authModal');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const tabOpenLogin = document.getElementById('tabOpenLogin');
    const tabOpenRegister = document.getElementById('tabOpenRegister');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');
    const navActions = document.getElementById('navActions');

    // Toast de Notificación Premium
    function mostrarToast(mensaje, tipo = 'success') {
        // Eliminar toasters existentes para evitar solapamientos
        const existingToasts = document.querySelectorAll('.custom-toast');
        existingToasts.forEach(t => t.remove());

        const toast = document.createElement('div');
        toast.className = 'custom-toast';
        toast.style.position = 'fixed';
        toast.style.bottom = '2rem';
        toast.style.right = '2rem';
        toast.style.background = tipo === 'success' ? 'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)' : 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)';
        toast.style.color = tipo === 'success' ? '#070a13' : '#ffffff';
        toast.style.padding = '1rem 2rem';
        toast.style.borderRadius = '12px';
        toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5), 0 0 20px rgba(16, 185, 129, 0.15)';
        toast.style.fontFamily = 'var(--font-heading)';
        toast.style.fontWeight = '700';
        toast.style.zIndex = '2000';
        toast.style.backdropFilter = 'blur(10px)';
        toast.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
        toast.style.transform = 'translateY(50px)';
        toast.style.opacity = '0';
        toast.textContent = mensaje;
        
        document.body.appendChild(toast);
        
        // Entrada suave
        setTimeout(() => {
            toast.style.transform = 'translateY(0)';
            toast.style.opacity = '1';
        }, 50);
        
        // Salida suave
        setTimeout(() => {
            toast.style.transform = 'translateY(20px)';
            toast.style.opacity = '0';
            setTimeout(() => {
                toast.remove();
            }, 400);
        }, 4000);
    }

    function abrirModal(tabInicial = 'login') {
        authModal.classList.add('active');
        document.body.style.overflow = 'hidden'; // Evita scroll de fondo
        
        if (tabInicial === 'login') {
            activarTabLogin();
        } else {
            activarTabRegister();
        }
    }

    function cerrarModal() {
        authModal.classList.remove('active');
        document.body.style.overflow = ''; // Restaura scroll
        
        // Resetear formularios
        formLogin.reset();
        formRegister.reset();
    }

    function activarTabLogin() {
        tabOpenLogin.classList.add('active');
        tabOpenRegister.classList.remove('active');
        formLogin.classList.add('active');
        formRegister.classList.remove('active');
    }

    function activarTabRegister() {
        tabOpenRegister.classList.add('active');
        tabOpenLogin.classList.remove('active');
        formRegister.classList.add('active');
        formLogin.classList.remove('active');
    }

    // Vinculación de eventos al modal
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', cerrarModal);
    if (authModal) {
        authModal.addEventListener('click', (e) => {
            if (e.target === authModal) cerrarModal();
        });
    }

    if (tabOpenLogin) tabOpenLogin.addEventListener('click', activarTabLogin);
    if (tabOpenRegister) tabOpenRegister.addEventListener('click', activarTabRegister);

    // Enlace dinámico de listeners en botones de barra de navegación
    function vincularBotonesNavbar() {
        const btnOpenLogin = document.getElementById('btnOpenLogin');
        const btnOpenRegister = document.getElementById('btnOpenRegister');
        const btnLogout = document.getElementById('btnLogout');
        const btnOpenWallet = document.getElementById('btnOpenWallet');

        if (btnOpenLogin) {
            btnOpenLogin.addEventListener('click', () => abrirModal('login'));
        }
        if (btnOpenRegister) {
            btnOpenRegister.addEventListener('click', () => abrirModal('register'));
        }
        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                localStorage.removeItem('ahorrafuturo_user');
                mostrarToast('Sesión cerrada con éxito.', 'success');
                actualizarNavbarAuth();
                mostrarVista('public');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
        if (btnOpenWallet) {
            btnOpenWallet.addEventListener('click', () => {
                mostrarVista('perfil');
                activarProfileTab('wallet');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    }

    function actualizarNavbarAuth() {
        const navActions = document.getElementById('navActions');
        if (!navActions) return;

        const usuarioSesion = JSON.parse(localStorage.getItem('ahorrafuturo_user'));
        
        if (usuarioSesion) {
            // Usuario está logueado
            const nombre = usuarioSesion.nombre;
            const iniciales = nombre ? nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
            
            navActions.innerHTML = `
                <div class="user-profile">
                    <button class="btn-login" id="btnOpenWallet" style="border-color: var(--color-primary); color: var(--color-primary); margin-right: 0.5rem; display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="stroke: var(--color-primary)">
                            <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
                            <line x1="12" y1="4" x2="12" y2="20"></line>
                            <line x1="2" y1="12" x2="22" y2="12"></line>
                        </svg>
                        Mi Ahorro
                    </button>
                    <div class="user-avatar" title="${nombre}">${iniciales}</div>
                    <span class="user-name">¡Hola, ${nombre.split(' ')[0]}!</span>
                    <button class="btn-logout" id="btnLogout">Salir</button>
                </div>
            `;
        } else {
            // Usuario no está logueado
            navActions.innerHTML = `
                <button class="btn-login" id="btnOpenLogin">Iniciar Sesión</button>
                <button class="btn-register" id="btnOpenRegister">Registrarse</button>
            `;
        }
        vincularBotonesNavbar();
    }

    // Envío del Formulario de Inicio de Sesión
    if (formLogin) {
        formLogin.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const contrasena = document.getElementById('login-password').value;
            
            if (email && contrasena) {
                // Simulación de validación (buscar en base de datos localStorage)
                const usuariosRegistrados = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
                const usuarioEncontrado = usuariosRegistrados.find(u => u.email.toLowerCase() === email.toLowerCase());
                
                let nombreUsuario = '';
                if (usuarioEncontrado) {
                    if (usuarioEncontrado.contrasena !== contrasena) {
                        mostrarToast('La contraseña es incorrecta.', 'error');
                        return;
                    }
                    nombreUsuario = usuarioEncontrado.nombre;
                } else {
                    // Si no está registrado, le notificamos que debe registrarse
                    mostrarToast('Este correo electrónico no está registrado. Por favor, crea una cuenta.', 'error');
                    
                    // Cambiar a la pestaña de registro para facilitarle la acción
                    activarTabRegister();
                    
                    // Pre-llenar el correo en el formulario de registro y enfocar el campo de nombre
                    const registerEmail = document.getElementById('register-email');
                    if (registerEmail) {
                        registerEmail.value = email;
                    }
                    const registerName = document.getElementById('register-name');
                    if (registerName) {
                        setTimeout(() => registerName.focus(), 100);
                    }
                    return;
                }

                const sesion = {
                    email: email,
                    nombre: nombreUsuario
                };

                localStorage.setItem('ahorrafuturo_user', JSON.stringify(sesion));
                mostrarToast(`¡Bienvenido de nuevo, ${nombreUsuario.split(' ')[0]}!`, 'success');
                cerrarModal();
                actualizarNavbarAuth();
                
                // Activar perfil, cambiar a pantalla privada y hacer scroll al top
                actualizarPerfilUI();
                mostrarVista('perfil');
                activarProfileTab('wallet');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                
                // Forzar activación del switch de sincronización por defecto en el perfil
                if (profileSyncWalletToggle) profileSyncWalletToggle.checked = true;
                sincronizarTodo();
            }
        });
    }

    // Envío del Formulario de Registro
    if (formRegister) {
        formRegister.addEventListener('submit', (e) => {
            e.preventDefault();
            const nombre = document.getElementById('register-name').value;
            const email = document.getElementById('register-email').value.trim();
            const contrasena = document.getElementById('register-password').value;

            if (contrasena.length < 6) {
                mostrarToast('La contraseña debe tener al menos 6 caracteres.', 'error');
                return;
            }

            if (nombre && email && contrasena) {
                const usuariosRegistrados = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
                
                // Verificar duplicados
                const correoExiste = usuariosRegistrados.some(u => u.email.toLowerCase() === email.toLowerCase());
                if (correoExiste) {
                    mostrarToast('Este correo ya está registrado.', 'error');
                    return;
                }

                const nuevoUsuario = { nombre, email, contrasena };
                usuariosRegistrados.push(nuevoUsuario);
                localStorage.setItem('ahorrafuturo_registrados', JSON.stringify(usuariosRegistrados));

                // Auto login
                const sesion = { email, nombre };
                localStorage.setItem('ahorrafuturo_user', JSON.stringify(sesion));
                
                mostrarToast('¡Cuenta creada con éxito! Bienvenido a bordo.', 'success');
                cerrarModal();
                actualizarNavbarAuth();
                
                // Activar perfil, cambiar a pantalla privada y hacer scroll al top
                actualizarPerfilUI();
                mostrarVista('perfil');
                activarProfileTab('wallet');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                
                // Forzar activación del switch de sincronización por defecto en el perfil
                if (profileSyncWalletToggle) profileSyncWalletToggle.checked = true;
                sincronizarTodo();
            }
        });
    }

    // --- 7. GESTIÓN DEL PANEL ADMINISTRATIVO ---
    const adminModal = document.getElementById('adminModal');
    const adminModalCloseBtn = document.getElementById('adminModalCloseBtn');
    const btnOpenAdmin = document.getElementById('btnOpenAdmin');
    const formAdminAuth = document.getElementById('form-admin-auth');
    const adminAuthView = document.getElementById('admin-auth-view');
    const adminDashboardView = document.getElementById('admin-dashboard-view');
    const adminUsersTableBody = document.getElementById('admin-users-table-body');
    const adminStatUsers = document.getElementById('admin-stat-users');
    const adminStatSession = document.getElementById('admin-stat-session');
    const btnAdminCerrarSesion = document.getElementById('btnAdminCerrarSesion');
    const btnAdminVolver = document.getElementById('btnAdminVolver');
    const adminPasswordInput = document.getElementById('admin-password');

    let isAdminAuthenticated = false;

    function abrirAdminModal() {
        if (!adminModal) return;
        adminModal.classList.add('active');
        document.body.style.overflow = 'hidden';

        if (isAdminAuthenticated) {
            mostrarAdminDashboard();
        } else {
            mostrarAdminAuth();
        }
    }

    function cerrarAdminModal() {
        if (!adminModal) return;
        adminModal.classList.remove('active');
        document.body.style.overflow = '';
        if (adminPasswordInput) adminPasswordInput.value = '';
    }

    function mostrarAdminAuth() {
        adminAuthView.classList.add('active');
        adminDashboardView.classList.remove('active');
        if (adminPasswordInput) setTimeout(() => adminPasswordInput.focus(), 100);
    }

    function mostrarAdminDashboard() {
        adminAuthView.classList.remove('active');
        adminDashboardView.classList.add('active');
        adminStatSession.textContent = 'Activa';
        renderAdminUsers();
    }

    function renderAdminUsers() {
        if (!adminUsersTableBody) return;
        adminUsersTableBody.innerHTML = '';
        const usuarios = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
        adminStatUsers.textContent = usuarios.length;

        if (usuarios.length === 0) {
            adminUsersTableBody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">
                        No hay usuarios registrados en el sistema.
                    </td>
                </tr>
            `;
            return;
        }

        usuarios.forEach((usr, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="padding: 0.75rem 0.8rem; font-weight: 500;">${usr.nombre}</td>
                <td style="padding: 0.75rem 0.8rem; color: var(--text-secondary);">${usr.email}</td>
                <td style="padding: 0.75rem 0.8rem; text-align: right;">
                    <button class="btn-delete-user" data-index="${index}" style="background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); color: #EF4444; padding: 0.3rem 0.6rem; border-radius: 6px; font-size: 0.75rem; cursor: pointer; transition: var(--transition-fast);">
                        Eliminar
                    </button>
                </td>
            `;

            // Hover effect for the button
            const btnDel = tr.querySelector('.btn-delete-user');
            btnDel.addEventListener('mouseenter', () => {
                btnDel.style.background = '#EF4444';
                btnDel.style.color = '#ffffff';
            });
            btnDel.addEventListener('mouseleave', () => {
                btnDel.style.background = 'rgba(239, 68, 68, 0.1)';
                btnDel.style.color = '#EF4444';
            });

            btnDel.addEventListener('click', () => {
                if (confirm(`¿Estás seguro de que deseas eliminar al usuario "${usr.nombre}" (${usr.email})?`)) {
                    eliminarUsuarioAdmin(index);
                }
            });

            adminUsersTableBody.appendChild(tr);
        });
    }

    function eliminarUsuarioAdmin(index) {
        const usuarios = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
        const usuarioAEliminar = usuarios[index];
        usuarios.splice(index, 1);
        localStorage.setItem('ahorrafuturo_registrados', JSON.stringify(usuarios));
        mostrarToast('Usuario eliminado con éxito.', 'success');
        renderAdminUsers();
        
        // Si el usuario eliminado era el que tenía sesión iniciada, cerramos su sesión actual
        const usuarioSesion = JSON.parse(localStorage.getItem('ahorrafuturo_user'));
        if (usuarioSesion && usuarioAEliminar && usuarioSesion.email.toLowerCase() === usuarioAEliminar.email.toLowerCase()) {
            localStorage.removeItem('ahorrafuturo_user');
            actualizarNavbarAuth();
        }
    }

    // Event Listeners para Admin
    if (btnOpenAdmin) {
        btnOpenAdmin.addEventListener('click', (e) => {
            e.preventDefault();
            abrirAdminModal();
        });
    }

    if (adminModalCloseBtn) {
        adminModalCloseBtn.addEventListener('click', cerrarAdminModal);
    }

    if (adminModal) {
        adminModal.addEventListener('click', (e) => {
            if (e.target === adminModal) cerrarAdminModal();
        });
    }

    if (btnAdminVolver) {
        btnAdminVolver.addEventListener('click', cerrarAdminModal);
    }

    if (btnAdminCerrarSesion) {
        btnAdminCerrarSesion.addEventListener('click', () => {
            isAdminAuthenticated = false;
            mostrarToast('Sesión administrativa cerrada.', 'success');
            mostrarAdminAuth();
            cerrarAdminModal();
        });
    }

    if (formAdminAuth) {
        formAdminAuth.addEventListener('submit', (e) => {
            e.preventDefault();
            const password = adminPasswordInput.value;

            if (password === '1234') {
                isAdminAuthenticated = true;
                mostrarToast('Acceso concedido. ¡Bienvenido, Administrador!', 'success');
                mostrarAdminDashboard();
            } else {
                mostrarToast('Contraseña incorrecta. Acceso denegado.', 'error');
                if (adminPasswordInput) {
                    adminPasswordInput.value = '';
                    adminPasswordInput.focus();
                }
            }
        });
    }

    // --- 8. GESTIÓN DE LA CAJA DE AHORROS Y RETIROS CON RECIBOS ---
    const walletModal = document.getElementById('walletModal');
    const walletModalCloseBtn = document.getElementById('walletModalCloseBtn');
    const btnWalletVolver = document.getElementById('btnWalletVolver');
    const walletBalanceVal = document.getElementById('wallet-balance-val');
    const walletUsernameVal = document.getElementById('wallet-username-val');
    
    const btnWalletTabDeposit = document.getElementById('btnWalletTabDeposit');
    const btnWalletTabWithdraw = document.getElementById('btnWalletTabWithdraw');
    const formWalletDeposit = document.getElementById('form-wallet-deposit');
    const formWalletWithdraw = document.getElementById('form-wallet-withdraw');
    
    const walletDepositAmount = document.getElementById('wallet-deposit-amount');
    const walletWithdrawAmount = document.getElementById('wallet-withdraw-amount');
    const walletTxTableBody = document.getElementById('wallet-tx-table-body');

    // Helper: Obtener datos completos del usuario autenticado en la base de datos local
    function obtenerUsuarioActualDB() {
        const usuarioSesion = JSON.parse(localStorage.getItem('ahorrafuturo_user'));
        if (!usuarioSesion) return null;
        
        const registrados = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
        return registrados.find(u => u.email.toLowerCase() === usuarioSesion.email.toLowerCase()) || null;
    }

    // Helper: Guardar datos actualizados del usuario en la base de datos local
    function guardarUsuarioActualDB(usuarioActualizado) {
        const registrados = JSON.parse(localStorage.getItem('ahorrafuturo_registrados')) || [];
        const index = registrados.findIndex(u => u.email.toLowerCase() === usuarioActualizado.email.toLowerCase());
        if (index > -1) {
            registrados[index] = usuarioActualizado;
            localStorage.setItem('ahorrafuturo_registrados', JSON.stringify(registrados));
        }
    }

    // Ocultar todos los formularios de acción de la billetera
    function ocultarWalletActionForms() {
        if (formWalletDeposit) formWalletDeposit.style.display = 'none';
        if (formWalletWithdraw) formWalletWithdraw.style.display = 'none';
        if (btnWalletTabDeposit) btnWalletTabDeposit.classList.remove('active');
        if (btnWalletTabWithdraw) btnWalletTabWithdraw.classList.remove('active');
    }

    // Abrir modal de Billetera/Ahorros
    function abrirWalletModal() {
        const usuario = obtenerUsuarioActualDB();
        if (!usuario) {
            mostrarToast('Debes iniciar sesión para acceder a tu caja de ahorros.', 'error');
            return;
        }

        if (walletUsernameVal) walletUsernameVal.textContent = usuario.nombre;
        if (walletBalanceVal) walletBalanceVal.textContent = formatearMoneda(usuario.saldo || 0);
        
        renderWalletTransactions(usuario.transacciones || []);
        ocultarWalletActionForms();
        
        if (walletModal) {
            walletModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    // Cerrar modal de Billetera/Ahorros
    function cerrarWalletModal() {
        if (walletModal) {
            walletModal.classList.remove('active');
            document.body.style.overflow = '';
        }
        if (formWalletDeposit) formWalletDeposit.reset();
        if (formWalletWithdraw) formWalletWithdraw.reset();
    }

    // Renderizar lista de movimientos bancarios
    function renderWalletTransactions(transacciones) {
        if (!walletTxTableBody) return;
        walletTxTableBody.innerHTML = '';
        
        if (!transacciones || transacciones.length === 0) {
            walletTxTableBody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 1.5rem; background: transparent;">
                        No hay movimientos registrados en esta cuenta.
                    </td>
                </tr>
            `;
            return;
        }

        // Mostrar del más nuevo al más antiguo
        const reversa = [...transacciones].reverse();
        reversa.forEach(tx => {
            const tr = document.createElement('tr');
            tr.style.borderBottom = '1px solid rgba(255,255,255,0.02)';
            
            const colorMonto = tx.tipo === 'deposito' ? 'var(--color-primary)' : '#EF4444';
            const signo = tx.tipo === 'deposito' ? '+' : '-';
            
            tr.innerHTML = `
                <td style="padding: 0.6rem 0.8rem; font-weight: 500; color: var(--text-primary);">${tx.concepto}</td>
                <td style="padding: 0.6rem 0.8rem; color: var(--text-muted); font-size: 0.75rem;">${tx.fecha}</td>
                <td style="padding: 0.6rem 0.8rem; text-align: right; font-weight: 700; color: ${colorMonto};">
                    ${signo}${formatearMoneda(tx.monto)}
                </td>
            `;
            walletTxTableBody.appendChild(tr);
        });
    }

    // Descarga de recibo de retiro físico en texto (estilo ATM premium)
    function descargarReciboRetiro(nombre, email, montoRetirado, saldoAnterior, saldoRestante, fecha) {
        const txId = 'AF-' + Math.floor(1000000 + Math.random() * 9000000);
        
        const contenido = `================================================
           FINANZAS EN FAMILIA - TICKET DE RETIRO
================================================
Transacción ID: #${txId}
Fecha y Hora: ${fecha}
Establecimiento: Sucursal Digital Finanzas en Familia

DATOS DEL CLIENTE:
------------------------------------------------
Nombre: ${nombre}
Correo: ${email}

DETALLES DE LA OPERACIÓN:
------------------------------------------------
Operación: Retiro de Efectivo (Caja de Ahorro)
Monto Retirado: ${formatearMoneda(montoRetirado)} MXN
Saldo Anterior: ${formatearMoneda(saldoAnterior)} MXN
Saldo Restante: ${formatearMoneda(saldoRestante)} MXN

------------------------------------------------
¡Felicidades por mantener tus hábitos de ahorro!
      Gracias por confiar en Finanzas en Familia.
================================================`;

        // Crear Blob y descargar
        const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Recibo_Retiro_${txId}.txt`;
        document.body.appendChild(link);
        link.click();
        
        // Limpieza de memoria
        setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }, 100);
    }

    // Eventos de Pestañas
    if (btnWalletTabDeposit) {
        btnWalletTabDeposit.addEventListener('click', () => {
            const isVisible = formWalletDeposit.style.display === 'flex';
            ocultarWalletActionForms();
            if (!isVisible) {
                formWalletDeposit.style.display = 'flex';
                btnWalletTabDeposit.classList.add('active');
                if (walletDepositAmount) setTimeout(() => walletDepositAmount.focus(), 50);
            }
        });
    }

    if (btnWalletTabWithdraw) {
        btnWalletTabWithdraw.addEventListener('click', () => {
            const isVisible = formWalletWithdraw.style.display === 'flex';
            ocultarWalletActionForms();
            if (!isVisible) {
                formWalletWithdraw.style.display = 'flex';
                btnWalletTabWithdraw.classList.add('active');
                if (walletWithdrawAmount) setTimeout(() => walletWithdrawAmount.focus(), 50);
            }
        });
    }

    // Envío de Formulario: Depósito
    if (formWalletDeposit) {
        formWalletDeposit.addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = parseFloat(walletDepositAmount.value);
            if (isNaN(amount) || amount <= 0) return;

            const usuario = obtenerUsuarioActualDB();
            if (usuario) {
                const now = new Date();
                const fechaStr = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
                
                usuario.saldo = (usuario.saldo || 0) + amount;
                
                const nuevaTx = {
                    tipo: 'deposito',
                    monto: amount,
                    concepto: 'Depósito de ahorro',
                    fecha: fechaStr
                };
                
                if (!usuario.transacciones) usuario.transacciones = [];
                usuario.transacciones.push(nuevaTx);
                
                guardarUsuarioActualDB(usuario);
                sincronizarSimuladorConBilletera();
                
                // Actualizar interfaz
                if (walletBalanceVal) walletBalanceVal.textContent = formatearMoneda(usuario.saldo);
                renderWalletTransactions(usuario.transacciones);
                
                walletDepositAmount.value = '';
                ocultarWalletActionForms();
                
                mostrarToast(`Depósito de ${formatearMoneda(amount)} realizado con éxito.`, 'success');
            }
        });
    }

    // Envío de Formulario: Retiro
    if (formWalletWithdraw) {
        formWalletWithdraw.addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = parseFloat(walletWithdrawAmount.value);
            if (isNaN(amount) || amount <= 0) return;

            const usuario = obtenerUsuarioActualDB();
            if (usuario) {
                const saldoActual = usuario.saldo || 0;
                if (amount > saldoActual) {
                    mostrarToast('Fondos insuficientes para realizar este retiro.', 'error');
                    return;
                }

                const now = new Date();
                const fechaStr = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
                
                // Realizar retiro
                usuario.saldo = saldoActual - amount;
                
                const nuevaTx = {
                    tipo: 'retiro',
                    monto: amount,
                    concepto: 'Retiro de efectivo',
                    fecha: fechaStr
                };
                
                if (!usuario.transacciones) usuario.transacciones = [];
                usuario.transacciones.push(nuevaTx);
                
                guardarUsuarioActualDB(usuario);
                sincronizarSimuladorConBilletera();
                
                // Actualizar interfaz
                if (walletBalanceVal) walletBalanceVal.textContent = formatearMoneda(usuario.saldo);
                renderWalletTransactions(usuario.transacciones);
                
                walletWithdrawAmount.value = '';
                ocultarWalletActionForms();
                
                mostrarToast(`Retiro de ${formatearMoneda(amount)} exitoso. Generando vista previa de recibo...`, 'success');
                
                // Abrir modal de vista previa del recibo PDF en lugar de bajar texto directo
                abrirReceiptModal(usuario.nombre, usuario.email, amount, saldoActual, usuario.saldo, fechaStr);
            }
        });
    }

    // Vincular cierres del modal
    if (walletModalCloseBtn) walletModalCloseBtn.addEventListener('click', cerrarWalletModal);
    if (btnWalletVolver) btnWalletVolver.addEventListener('click', cerrarWalletModal);
    if (walletModal) {
        walletModal.addEventListener('click', (e) => {
            if (e.target === walletModal) cerrarWalletModal();
        });
    }

    // --- 9. CAJA DE AHORRO: VISTA PREVIA Y DESCARGA DE RECIBO EN PDF ---
    const receiptModal = document.getElementById('receiptModal');
    const receiptModalCloseBtn = document.getElementById('receiptModalCloseBtn');
    const btnReceiptClose = document.getElementById('btnReceiptClose');
    const btnReceiptDownloadPDF = document.getElementById('btnReceiptDownloadPDF');
    
    let currentReceiptData = null;

    function abrirReceiptModal(nombre, email, montoRetirado, saldoAnterior, saldoRestante, fecha) {
        const txId = 'AF-' + Math.floor(1000000 + Math.random() * 9000000);
        currentReceiptData = { txId, nombre, email, montoRetirado, saldoAnterior, saldoRestante, fecha };

        // Llenar datos en el HTML del recibo PDF
        const montoTexto = `-${formatearMoneda(montoRetirado)}`;
        const pdfAmount = document.getElementById('pdf-amount');
        pdfAmount.textContent = montoTexto;

        // Ajustar tamaño de fuente según longitud del monto para evitar desbordamiento
        const len = montoTexto.length;
        if (len <= 9) {
            pdfAmount.style.fontSize = '1.7rem';
        } else if (len <= 13) {
            pdfAmount.style.fontSize = '1.3rem';
        } else if (len <= 17) {
            pdfAmount.style.fontSize = '1rem';
        } else {
            pdfAmount.style.fontSize = '0.85rem';
        }

        document.getElementById('pdf-tx-id').textContent = `#${txId}`;
        document.getElementById('pdf-date').textContent = fecha;
        document.getElementById('pdf-client-name').textContent = nombre;
        document.getElementById('pdf-client-email').textContent = email;

        // Saldo Anterior con ajuste de fuente
        const prevBalanceEl = document.getElementById('pdf-prev-balance');
        const prevBalanceTexto = formatearMoneda(saldoAnterior);
        prevBalanceEl.textContent = prevBalanceTexto;
        prevBalanceEl.style.fontSize = prevBalanceTexto.length <= 10 ? '0.72rem' : prevBalanceTexto.length <= 15 ? '0.65rem' : '0.55rem';

        // Saldo Restante con ajuste de fuente
        const newBalanceEl = document.getElementById('pdf-new-balance');
        const newBalanceTexto = formatearMoneda(saldoRestante);
        newBalanceEl.textContent = newBalanceTexto;
        newBalanceEl.style.fontSize = newBalanceTexto.length <= 10 ? '0.78rem' : newBalanceTexto.length <= 15 ? '0.65rem' : '0.55rem';

        // Abrir modal de recibo
        if (receiptModal) {
            receiptModal.classList.add('active');
            // Asegurar que el scroll de fondo esté deshabilitado
            document.body.style.overflow = 'hidden';
        }
    }
    function cerrarReceiptModal() {
        if (receiptModal) {
            receiptModal.classList.remove('active');
            // Restaurar scroll si no está abierto el modal de la cartera tampoco
            if (!walletModal.classList.contains('active')) {
                document.body.style.overflow = '';
            }
        }
        currentReceiptData = null;
    }

    async function descargarPDFRecibo() {
        if (!currentReceiptData) return;

        if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
            mostrarToast('Librería PDF no disponible. Verifica tu conexión a internet.', 'error');
            return;
        }

        mostrarToast('Generando PDF...', 'success');

        const d = currentReceiptData;
        const { jsPDF } = window.jspdf || window;
        const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
        const W = doc.internal.pageSize.getWidth();

        const verde     = [16, 185, 129];
        const rojo      = [239, 68, 68];
        const oscuro    = [15, 23, 42];
        const gris      = [100, 116, 139];
        const grisClaro = [226, 232, 240];
        const fondoBg   = [248, 250, 252];

        let y = 10;

        // --- Logo ---
        let logoOk = false;
        try {
            await new Promise((resolve) => {
                const img = new Image();
                img.onload = function () {
                    try {
                        const c = document.createElement('canvas');
                        c.width = img.naturalWidth;
                        c.height = img.naturalHeight;
                        c.getContext('2d').drawImage(img, 0, 0);
                        doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', 10, y, 18, 18);
                        logoOk = true;
                    } catch (e) {}
                    resolve();
                };
                img.onerror = resolve;
                img.src = 'imagen.jpeg';
            });
        } catch (e) {}

        // --- Cabecera ---
        const txtX = logoOk ? 32 : 10;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(...oscuro);
        doc.text('FINANZAS EN FAMILIA', txtX, y + 7);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...gris);
        doc.text('COMPROBANTE DE RETIRO', txtX, y + 12);
        doc.setFillColor(...verde);
        doc.circle(W - 14, y + 9, 5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('\u2713', W - 16, y + 11.5);
        y += 24;

        // --- Linea verde ---
        doc.setDrawColor(...verde);
        doc.setLineWidth(0.7);
        doc.line(10, y, W - 10, y);
        y += 8;

        // --- Monto ---
        const montoTexto = '-' + formatearMoneda(d.montoRetirado);
        doc.setTextColor(...gris);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text('MONTO RETIRADO', W / 2, y, { align: 'center' });
        y += 6;

        const mLen = montoTexto.length;
        const mSize = mLen <= 9 ? 22 : mLen <= 14 ? 16 : mLen <= 19 ? 12 : 9;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(mSize);
        doc.setTextColor(...rojo);
        doc.text(montoTexto, W / 2, y + 4, { align: 'center', maxWidth: W - 20 });
        y += mSize <= 12 ? 10 : 13;

        // Tag debito
        doc.setFillColor(254, 242, 242);
        doc.roundedRect(W / 2 - 16, y - 1, 32, 5.5, 2, 2, 'F');
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...rojo);
        doc.text('DEBITO DE AHORRO', W / 2, y + 2.8, { align: 'center' });
        y += 9;

        // --- Separador punteado ---
        doc.setDrawColor(...grisClaro);
        doc.setLineWidth(0.3);
        doc.setLineDashPattern([1, 1.5], 0);
        doc.line(10, y, W - 10, y);
        y += 6;

        // --- Detalles ---
        const filas = [
            ['ID Transaccion:', '#' + d.txId],
            ['Fecha y Hora:', d.fecha],
            ['Titular:', d.nombre],
            ['Correo:', d.email],
            ['Concepto:', 'Retiro de Efectivo'],
        ];
        doc.setFontSize(8);
        for (const [lbl, val] of filas) {
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(...gris);
            doc.text(lbl, 12, y);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...oscuro);
            doc.text(doc.splitTextToSize(String(val), W - 65)[0], W - 12, y, { align: 'right' });
            y += 6;
        }
        y += 2;

        // Separador inferior
        doc.setLineDashPattern([1, 1.5], 0);
        doc.line(10, y, W - 10, y);
        doc.setLineDashPattern([], 0);
        y += 7;

        // --- Saldos ---
        doc.setFillColor(...fondoBg);
        doc.roundedRect(10, y - 3, W - 20, 21, 3, 3, 'F');

        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...gris);
        doc.text('Saldo Anterior:', 14, y + 4);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...oscuro);
        doc.text(doc.splitTextToSize(formatearMoneda(d.saldoAnterior), W - 65)[0], W - 14, y + 4, { align: 'right' });

        doc.setDrawColor(...grisClaro);
        doc.setLineWidth(0.25);
        doc.line(14, y + 8, W - 14, y + 8);

        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...oscuro);
        doc.text('Saldo Restante:', 14, y + 15);
        doc.setTextColor(...verde);
        doc.text(doc.splitTextToSize(formatearMoneda(d.saldoRestante), W - 65)[0], W - 14, y + 15, { align: 'right' });
        y += 27;

        // --- Pie ---
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...gris);
        doc.text('Felicidades por mantener tus habitos de ahorro!', W / 2, y + 2, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text('Finanzas en Familia Pay  |  Documento Oficial', W / 2, y + 7, { align: 'center' });

        // --- Descargar directo ---
        doc.save('Recibo_Retiro_' + d.txId + '.pdf');
        mostrarToast('PDF descargado con exito!', 'success');
        cerrarReceiptModal();
    }

    // Vincular Eventos de Recibo
    if (receiptModalCloseBtn) receiptModalCloseBtn.addEventListener('click', cerrarReceiptModal);
    if (btnReceiptClose) btnReceiptClose.addEventListener('click', cerrarReceiptModal);
    if (btnReceiptDownloadPDF) btnReceiptDownloadPDF.addEventListener('click', descargarPDFRecibo);
    if (receiptModal) {
        receiptModal.addEventListener('click', (e) => {
            if (e.target === receiptModal) cerrarReceiptModal();
        });
    }

    // Exponer la funcion globalmente
    window.abrirWalletModal = abrirWalletModal;


    // ==========================================================
    // --- 10. CONTROLADOR DE TEMA CLARO / OSCURO ---
    // ==========================================================
    function setTema(tema) {
        document.documentElement.setAttribute('data-theme', tema);
        localStorage.setItem('ahorrafuturo_theme', tema);
        
        const sunIcon = document.querySelector('.theme-toggle-btn .sun-icon');
        const moonIcon = document.querySelector('.theme-toggle-btn .moon-icon');
        if (sunIcon && moonIcon) {
            if (tema === 'dark') {
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'block';
            } else {
                sunIcon.style.display = 'block';
                moonIcon.style.display = 'none';
            }
        }
    }
    
    // Inicialización del tema al cargar
    const temaGuardado = localStorage.getItem('ahorrafuturo_theme') || 'light';
    setTema(temaGuardado);
    
    const btnToggleTheme = document.getElementById('themeToggleBtn');
    if (btnToggleTheme) {
        btnToggleTheme.addEventListener('click', () => {
            const temaActual = document.documentElement.getAttribute('data-theme');
            const nuevoTema = temaActual === 'dark' ? 'light' : 'dark';
            setTema(nuevoTema);
        });
    }


    // ==========================================================
    // --- 11. DIAGNÓSTICO INTERACTIVO DE SALUD FINANCIERA ---
    // ==========================================================
    const quizPreguntas = [
        {
            titulo: "¿Cuál es tu principal hábito al recibir tus ingresos mensuales para fomentar el ahorro?",
            opciones: [
                { texto: "Gasto primero y ahorro lo que sobra (si es que sobra algo)", puntos: 0, letra: "A" },
                { texto: "Intento separar un monto para ahorrar, pero suelo terminar gastándolo", puntos: 5, letra: "B" },
                { texto: "Separo de forma consistente entre el 10% y el 20% antes de comenzar a gastar", puntos: 12, letra: "C" },
                { texto: "Tengo un plan de ahorro automatizado y guardo más del 20% de inmediato", puntos: 20, letra: "D" }
            ]
        },
        {
            titulo: "¿Qué método utilizas activamente en casa para recortar gastos y aumentar tu capacidad de ahorro?",
            opciones: [
                { texto: "No controlo mis antojos ni salidas; gasto por impulso sin planificar", puntos: 0, letra: "A" },
                { texto: "Soy consciente de los gastos innecesarios, pero me cuesta mucho evitarlos", puntos: 5, letra: "B" },
                { texto: "Aplico reglas prácticas de ahorro, como esperar 72 horas antes de una compra", puntos: 12, letra: "C" },
                { texto: "Elaboro una lista de compras estricta, comparo precios y evito compras impulsivas", puntos: 20, letra: "D" }
            ]
        },
        {
            titulo: "¿Cómo proteges tus ahorros familiares frente a emergencias para no perder tu progreso?",
            opciones: [
                { texto: "No tengo protección; tendría que endeudarme o pedir un préstamo", puntos: 0, letra: "A" },
                { texto: "Tengo un guardadito para emergencias, pero no cubre ni un mes de gastos", puntos: 5, letra: "B" },
                { texto: "Cuento con un fondo de emergencia sólido que cubre entre 1 y 3 meses de gastos", puntos: 12, letra: "C" },
                { texto: "Tengo un fondo de reserva blindado equivalente a 3 a 6 meses de gastos totales", puntos: 20, letra: "D" }
            ]
        },
        {
            titulo: "¿Qué destino le das a los ahorros que logras acumular a mediano y largo plazo?",
            opciones: [
                { texto: "Los dejo en la cuenta corriente o bajo el colchón perdiendo valor ante la inflación", puntos: 0, letra: "A" },
                { texto: "Los guardo en una alcancía o tanda familiar sin generar ningún tipo de rendimiento", puntos: 5, letra: "B" },
                { texto: "Los coloco en instrumentos financieros de renta fija seguros (plazos fijos, pagarés)", puntos: 12, letra: "C" },
                { texto: "Los invierto de manera diversificada para que crezcan exponencialmente mediante interés compuesto", puntos: 20, letra: "D" }
            ]
        },
        {
            titulo: "¿Cómo coordinas y planificas las metas de ahorro con tu familia o pareja?",
            opciones: [
                { texto: "No lo platicamos; cada integrante de la familia gasta de manera independiente", puntos: 0, letra: "A" },
                { texto: "Lo mencionamos a veces, pero no definimos metas comunes ni plazos de ahorro", puntos: 5, letra: "B" },
                { texto: "Tenemos metas de ahorro claras en común, aunque a veces nos cuesta ser constantes", puntos: 12, letra: "C" },
                { texto: "Planificamos el presupuesto familiar juntos y revisamos el avance de las metas mensualmente", puntos: 20, letra: "D" }
            ]
        },
        {
            titulo: "¿Con qué constancia logras cumplir los objetivos de ahorro que te propones a ti mismo?",
            opciones: [
                { texto: "Casi nunca; siempre surge algún gasto imprevisto que me impide completar mi meta", puntos: 0, letra: "A" },
                { texto: "A veces completo alguna meta pequeña, pero suelo abandonar las de largo plazo", puntos: 5, letra: "B" },
                { texto: "La mayoría de las veces las cumplo, aunque me tome un poco más de tiempo del previsto", puntos: 12, letra: "C" },
                { texto: "Siempre cumplo mis metas gracias a mi disciplina y seguimiento del presupuesto", puntos: 20, letra: "D" }
            ]
        }
    ];

    let currentQuestionIndex = 0;
    let totalQuizPoints = 0;
    let scoreQuizGlobal = 0;
    let rankGlobal = '';
    let recommendationTextGlobal = '';

    const quizIntroView = document.getElementById('quiz-intro-view');
    const quizQuestionsView = document.getElementById('quiz-questions-view');
    const quizResultsView = document.getElementById('quiz-results-view');
    const btnStartQuiz = document.getElementById('btnStartQuiz');
    const quizQuestionCounter = document.getElementById('quiz-question-counter');
    const quizProgressPct = document.getElementById('quiz-progress-pct');
    const quizProgressBar = document.getElementById('quiz-progress-bar');
    const quizQuestionTitle = document.getElementById('quiz-question-title');
    const quizOptionsContainer = document.getElementById('quiz-options-container');
    const quizScoreVal = document.getElementById('quiz-score-val');
    const quizRankTitle = document.getElementById('quiz-rank-title');
    const quizRecommendationText = document.getElementById('quiz-recommendation-text');
    const btnDownloadQuizPDF = document.getElementById('btnDownloadQuizPDF');
    const btnRestartQuiz = document.getElementById('btnRestartQuiz');

    function mostrarPregunta() {
        if (currentQuestionIndex >= quizPreguntas.length) {
            mostrarResultados();
            return;
        }
        
        const q = quizPreguntas[currentQuestionIndex];
        if (quizQuestionTitle) quizQuestionTitle.textContent = q.titulo;
        if (quizQuestionCounter) quizQuestionCounter.textContent = `Pregunta ${currentQuestionIndex + 1} de ${quizPreguntas.length}`;
        
        const pct = Math.round((currentQuestionIndex / quizPreguntas.length) * 100);
        if (quizProgressPct) quizProgressPct.textContent = `${pct}%`;
        if (quizProgressBar) quizProgressBar.style.width = `${pct}%`;
        
        if (quizOptionsContainer) {
            quizOptionsContainer.innerHTML = '';
            q.opciones.forEach((opt) => {
                const optCard = document.createElement('div');
                optCard.className = 'quiz-option-card';
                optCard.innerHTML = `
                    <div class="quiz-option-letter">${opt.letra}</div>
                    <div class="quiz-option-text" style="flex: 1;">${opt.texto}</div>
                `;
                
                optCard.addEventListener('click', () => {
                    optCard.classList.add('selected');
                    setTimeout(() => {
                        totalQuizPoints += opt.puntos;
                        currentQuestionIndex++;
                        mostrarPregunta();
                    }, 250);
                });
                
                quizOptionsContainer.appendChild(optCard);
            });
        }
    }

    function mostrarResultados() {
        if (quizQuestionsView) quizQuestionsView.style.display = 'none';
        if (quizResultsView) quizResultsView.style.display = 'block';
        
        scoreQuizGlobal = Math.round((totalQuizPoints / 120) * 100);
        
        if (scoreQuizGlobal <= 35) {
            rankGlobal = "Alerta Financiera 🔴";
            recommendationTextGlobal = "Tus finanzas familiares se encuentran en una situación vulnerable. Tienes un nivel de ahorro muy bajo o nulo y un alto nivel de endeudamiento. Te recomendamos crear un registro obligatorio de gastos diarios, aplicar la regla 50/30/20 recortando deseos al mínimo, y enfocarte en pagar tus deudas con altas tasas de interés de inmediato.";
        } else if (scoreQuizGlobal <= 65) {
            rankGlobal = "Estabilidad Frágil 🟡";
            recommendationTextGlobal = "Vas por buen camino pero tus finanzas familiares aún corren peligro ante cualquier imprevisto. Tienes nociones de presupuesto pero te falta constancia en el ahorro y un fondo de emergencia sólido. Te sugerimos automatizar tu ahorro (al menos 10% mensual), auditar tus suscripciones fantasma y construir tu fondo de emergencia familiar.";
        } else if (scoreQuizGlobal <= 90) {
            rankGlobal = "Saludable y Controlado 🟢";
            recommendationTextGlobal = "¡Excelente! Tienes hábitos financieros responsables y el control de tus deudas. Logras ahorrar con constancia y cuentas con protección. Para alcanzar la excelencia, te sugerimos potenciar tu ahorro usando el Simulador Pro, plantearte metas ambiciosas y empezar a invertir una porción de tus ahorros en instrumentos que aprovechen el interés compuesto.";
        } else {
            rankGlobal = "Libertad y Riqueza Futura 🔵";
            recommendationTextGlobal = "¡Extraordinario! Tu salud financiera es impecable. Ahorras de forma disciplinada, no posees deudas nocivas, controlas tus gastos y pones a trabajar tu capital mediante inversiones inteligentes. Eres un ejemplo de finanzas saludables. Sigue manteniendo este nivel y enfócate en tus metas patrimoniales a largo plazo.";
        }
        
        if (quizScoreVal) quizScoreVal.textContent = scoreQuizGlobal;
        if (quizRankTitle) quizRankTitle.textContent = rankGlobal;
        if (quizRecommendationText) quizRecommendationText.textContent = recommendationTextGlobal;
        
        // Animación de la barra de progreso circular (gauge)
        const fillCirc = document.getElementById('quiz-gauge-fill');
        if (fillCirc) {
            const circum = 251.2;
            const offset = circum - (scoreQuizGlobal / 100) * circum;
            setTimeout(() => {
                fillCirc.style.strokeDashoffset = offset;
            }, 100);
        }
    }

    function reiniciarQuiz() {
        currentQuestionIndex = 0;
        totalQuizPoints = 0;
        scoreQuizGlobal = 0;
        if (quizResultsView) quizResultsView.style.display = 'none';
        if (quizQuestionsView) quizQuestionsView.style.display = 'none';
        if (quizIntroView) quizIntroView.style.display = 'block';
    }

    function obtenerAccionesPorScore(score) {
        if (score <= 35) {
            return [
                "Crear un registro diario de gastos en libreta o aplicación.",
                "Reducir las suscripciones mensuales (Netflix, Spotify, etc.) a solo una.",
                "Consolidar o renegociar deudas con altas tasas de interés.",
                "Aplicar el método de presupuesto 50/30/20 estrictamente, limitando antojos al 10%."
            ];
        } else if (score <= 65) {
            return [
                "Automatizar una transferencia del 10% del sueldo al fondo de ahorro nada más cobrar.",
                "Establecer la regla de esperar 72 horas antes de cualquier compra impulsiva.",
                "Construir un fondo de emergencia familiar que cubra al menos 3 meses de gastos.",
                "Evitar el uso de tarjetas de crédito si no se pueden pagar en su totalidad a fin de mes."
            ];
        } else if (score <= 90) {
            return [
                "Aumentar el ahorro mensual al 15% o 20% de los ingresos usando el Planificador.",
                "Colocar el fondo de emergencias en un instrumento de renta fija de bajo riesgo.",
                "Establecer metas claras de ahorro a corto, mediano y largo plazo con plazos fijos.",
                "Familiarizarse con el interés compuesto y realizar la primera inversión digital."
            ];
        } else {
            return [
                "Diversificar las inversiones familiares entre renta fija y renta variable a largo plazo.",
                "Revisar y ajustar el plan presupuestal anualmente o ante cambios de ingresos.",
                "Asignar capital para metas patrimoniales a largo plazo (vivienda, retiro, educación).",
                "Educar a los más pequeños del hogar en hábitos financieros saludables."
            ];
        }
    }

    function HoyString() {
        const now = new Date();
        return `${now.getFullYear()}_${(now.getMonth() + 1).toString().padStart(2, '0')}_${now.getDate().toString().padStart(2, '0')}`;
    }

    async function descargarReportePDF() {
        if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
            mostrarToast('Librería PDF no disponible. Verifica tu conexión a internet.', 'error');
            return;
        }

        mostrarToast('Generando Reporte PDF...', 'success');

        const { jsPDF } = window.jspdf || window;
        const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
        const W = doc.internal.pageSize.getWidth();
        const H = doc.internal.pageSize.getHeight();

        const azul = [59, 130, 246];
        const verde = [16, 185, 129];
        const naranja = [249, 115, 22];
        const rojo = [239, 68, 68];
        const oscuro = [15, 23, 42];
        const gris = [100, 116, 139];
        const fondoBg = [248, 250, 252];

        // Draw header
        doc.setFillColor(...oscuro);
        doc.rect(0, 0, W, 40, 'F');
        doc.setFillColor(...azul);
        doc.rect(0, 40, W, 2, 'F');

        // Header Title
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.text('FINANZAS EN FAMILIA', 15, 18);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Diagnóstico de Salud Financiera Familiar', 15, 25);

        // Date
        const hoy = new Date();
        const fechaStr = `${hoy.getDate().toString().padStart(2, '0')}/${(hoy.getMonth() + 1).toString().padStart(2, '0')}/${hoy.getFullYear()}`;
        doc.setFontSize(9);
        doc.setTextColor(200, 200, 200);
        doc.text(`Fecha de Emisión: ${fechaStr}`, W - 15, 18, { align: 'right' });
        doc.text('Reporte Oficial de Rendimiento', W - 15, 25, { align: 'right' });

        // Score Card Section
        let y = 55;
        doc.setFillColor(...fondoBg);
        doc.roundedRect(15, y, W - 30, 42, 4, 4, 'F');

        // Draw Gauge outline
        doc.setLineWidth(2.5);
        doc.setDrawColor(226, 232, 240);
        doc.circle(40, y + 21, 14, 'S');

        let colorScore = azul;
        if (scoreQuizGlobal <= 35) colorScore = rojo;
        else if (scoreQuizGlobal <= 65) colorScore = naranja;
        else if (scoreQuizGlobal <= 90) colorScore = verde;

        doc.setDrawColor(...colorScore);
        doc.circle(40, y + 21, 14, 'S');

        // Score Text
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(...oscuro);
        doc.text(`${scoreQuizGlobal}`, 40, y + 23, { align: 'center' });
        doc.setFontSize(6.5);
        doc.setTextColor(...gris);
        doc.text('PTS', 40, y + 27, { align: 'center' });

        // Score Category and details
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(...colorScore);
        doc.text(rankGlobal, 60, y + 15);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...oscuro);
        const subtext = `El hogar obtuvo una puntuación de ${scoreQuizGlobal} sobre 100 en la evaluación de hábitos.`;
        doc.text(subtext, 60, y + 22);

        // Recommendations Section
        y += 55;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...oscuro);
        doc.text('Diagnóstico y Recomendaciones Personalizadas', 15, y);

        doc.setDrawColor(...azul);
        doc.setLineWidth(0.5);
        doc.line(15, y + 2, W - 15, y + 2);

        y += 8;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(...oscuro);
        
        const textLines = doc.splitTextToSize(recommendationTextGlobal, W - 30);
        doc.text(textLines, 15, y);
        
        y += textLines.length * 5 + 8;

        // Action checklist
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(...oscuro);
        doc.text('Plan de Acción Recomendado para la Familia:', 15, y);
        y += 7;

        const acciones = obtenerAccionesPorScore(scoreQuizGlobal);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        acciones.forEach((accion, idx) => {
            doc.setDrawColor(...azul);
            doc.setLineWidth(0.4);
            doc.rect(16, y - 3, 3.5, 3.5);
            doc.setTextColor(...oscuro);
            doc.text(accion, 23, y);
            y += 7;
        });

        // University Signature Footer
        y = H - 35;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(15, y, W - 15, y);

        y += 8;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...gris);
        doc.text('Este reporte es generado de forma automatizada por la plataforma "Finanzas en Familia".', W / 2, y, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text('¡El ahorro de hoy es la tranquilidad de mañana!', W / 2, y + 4, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.text('Proyecto Académico de Finanzas y Educación Digital  |  Copyright 2026', W / 2, y + 8, { align: 'center' });

        doc.save(`Reporte_Salud_Financiera_${HoyString()}.pdf`);
        mostrarToast('¡PDF de Salud Financiera descargado con éxito!', 'success');
    }

    // --- Plan de Presupuesto PDF ---
    async function descargarPlanPresupuestoPDF() {
        if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
            mostrarToast('Librería PDF no disponible. Verifica tu conexión a internet.', 'error');
            return;
        }

        const usuario = obtenerUsuarioActualDB();
        const ingreso = parseFloat(inputIngreso.value) || 0;
        if (ingreso <= 0) {
            mostrarToast('Introduce un ingreso mensual en el Planificador para exportar su desglose.', 'error');
            return;
        }

        mostrarToast('Generando Plan de Presupuesto PDF...', 'success');

        const { jsPDF } = window.jspdf || window;
        const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
        const W = doc.internal.pageSize.getWidth();
        const H = doc.internal.pageSize.getHeight();

        const azul = [59, 130, 246];
        const verde = [16, 185, 129];
        const naranja = [249, 115, 22];
        const oscuro = [15, 23, 42];
        const gris = [100, 116, 139];
        const fondoBg = [248, 250, 252];

        // Draw header
        doc.setFillColor(...oscuro);
        doc.rect(0, 0, W, 40, 'F');
        doc.setFillColor(...verde);
        doc.rect(0, 40, W, 2, 'F');

        // Header Title
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.text('PLANIFICADOR 50 / 30 / 20', 15, 18);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Presupuesto Mensual de Ahorro para: ${usuario ? usuario.nombre : 'Usuario Familiar'}`, 15, 25);

        // Date
        const hoy = new Date();
        const fechaStr = `${hoy.getDate().toString().padStart(2, '0')}/${(hoy.getMonth() + 1).toString().padStart(2, '0')}/${hoy.getFullYear()}`;
        doc.setFontSize(9);
        doc.setTextColor(200, 200, 200);
        doc.text(`Fecha: ${fechaStr}`, W - 15, 18, { align: 'right' });

        let y = 60;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...oscuro);
        doc.text(`Resumen Financiero del Presupuesto (Ingreso: ${formatearMoneda(ingreso)} MXN)`, 15, y);
        y += 8;

        const nec = ingreso * 0.5;
        const des = ingreso * 0.3;
        const aho = ingreso * 0.2;

        const cards = [
            { titulo: 'Necesidades (50%)', monto: nec, desc: 'Alquiler, servicios, comida, transporte, seguros y deudas obligatorias.', color: azul },
            { titulo: 'Deseos (30%)', monto: des, desc: 'Entretenimiento, salidas a comer, compras no esenciales y pasatiempos.', color: naranja },
            { titulo: 'Ahorro e Inversión (20%)', monto: aho, desc: 'Fondo de emergencia, aportaciones a metas de ahorro e inversiones pro.', color: verde }
        ];

        cards.forEach((c) => {
            doc.setFillColor(...fondoBg);
            doc.roundedRect(15, y, W - 30, 24, 3, 3, 'F');
            
            doc.setFillColor(...c.color);
            doc.rect(15, y, 3, 24, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(...oscuro);
            doc.text(c.titulo, 22, y + 7);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(...gris);
            doc.text(c.desc, 22, y + 17, { maxWidth: W - 110 });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(...c.color);
            doc.text(formatearMoneda(c.monto), W - 20, y + 14, { align: 'right' });

            y += 29;
        });

        // Add goals section if logged in
        if (metas && metas.length > 0) {
            y += 4;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(13);
            doc.setTextColor(...oscuro);
            doc.text('Metas de Ahorro Vinculadas:', 15, y);
            y += 6;

            metas.forEach((meta) => {
                if (y > H - 40) {
                    doc.addPage();
                    y = 20;
                }
                const progresoPct = Math.min(100, Math.round((meta.actual / meta.objetivo) * 100));
                
                doc.setFillColor(...fondoBg);
                doc.roundedRect(15, y, W - 30, 15, 2, 2, 'F');
                
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9.5);
                doc.setTextColor(...oscuro);
                doc.text(meta.nombre, 18, y + 6);
                
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8);
                doc.setTextColor(...gris);
                doc.text(`Categoría: ${meta.categoria}  |  Progreso: ${progresoPct}% (${formatearMoneda(meta.actual)} / ${formatearMoneda(meta.objetivo)})`, 18, y + 11);

                doc.saveState();
                doc.setFillColor(226, 232, 240);
                doc.rect(W - 65, y + 6, 45, 3, 'F');
                doc.setFillColor(...verde);
                doc.rect(W - 65, y + 6, (45 * progresoPct) / 100, 3, 'F');
                doc.restoreState();

                y += 19;
            });
        }

        // Footer
        y = H - 30;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(15, y, W - 15, y);

        y += 7;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...gris);
        doc.text('Este reporte es generado de forma automatizada por la plataforma "Finanzas en Familia".', W / 2, y, { align: 'center' });
        doc.setFont('helvetica', 'bold');
        doc.text('Finanzas en Familia Pay  |  Planificador de Presupuesto Personalizado', W / 2, y + 4, { align: 'center' });

        doc.save(`Plan_Presupuestal_Familiar_${HoyString()}.pdf`);
        mostrarToast('¡PDF de Presupuesto descargado con éxito!', 'success');
    }

    // Vinculación de eventos de la encuesta (Quiz)
    if (btnStartQuiz) {
        btnStartQuiz.addEventListener('click', () => {
            if (quizIntroView) quizIntroView.style.display = 'none';
            if (quizQuestionsView) quizQuestionsView.style.display = 'block';
            mostrarPregunta();
        });
    }

    if (btnRestartQuiz) {
        btnRestartQuiz.addEventListener('click', reiniciarQuiz);
    }

    if (btnDownloadQuizPDF) {
        btnDownloadQuizPDF.addEventListener('click', descargarReportePDF);
    }

    const btnDownloadBudgetPDF = document.getElementById('btnDownloadBudgetPDF');
    if (btnDownloadBudgetPDF) {
        btnDownloadBudgetPDF.addEventListener('click', descargarPlanPresupuestoPDF);
    }


    // ==========================================================
    // --- 12. CHATBOT / ASISTENTE VIRTUAL "FINI" ---
    // ==========================================================
    const chatbotFab = document.getElementById('chatbotFab');
    const chatbotWindow = document.getElementById('chatbotWindow');
    const chatbotClose = document.getElementById('chatbotClose');
    const chatbotMessages = document.getElementById('chatbotMessages');
    const chatbotInput = document.getElementById('chatbotInput');
    const chatbotForm = document.getElementById('chatbotForm');
    const chatbotSuggestions = document.getElementById('chatbotSuggestions');
    const chatbotBadge = document.querySelector('.chatbot-badge');

    // Respuestas predefinidas
    const chatbotRespuestas = {
        "compuesto": "El **interés compuesto** es el interés que se calcula sobre el capital inicial más los intereses acumulados de períodos anteriores. En palabras sencillas: **tu dinero genera intereses, y esos intereses generan más intereses**.\n\n*Por ejemplo:* Si ahorras $1,000 con un rendimiento anual del 10%, el primer año ganas $100. El segundo año, el 10% se calcula sobre $1,100, ganando $110, y así sucesivamente. ¡Con el tiempo, tu dinero crece exponencialmente!",
        
        "presupuesto": "La **regla 50/30/20** es una de las estrategias de presupuesto más sencillas y eficientes para las familias. Divide tus ingresos mensuales netos en tres categorías:\n\n1. **50% para Necesidades:** Gastos indispensables como vivienda, comida, servicios, transporte y deudas obligatorias.\n2. **30% para Deseos:** Salidas a comer, entretenimiento, pasatiempos y compras personales.\n3. **20% para Ahorro e Inversión:** Crear tu fondo de emergencia, aportar a tus metas y poner a trabajar tu dinero.",
        
        "emergencia": "Un **fondo de emergencia** es un colchón de dinero separado que se usa únicamente para imprevistos (emergencias médicas, averías del hogar o pérdida de empleo).\n\n**¿Cuánto debes tener?** Lo ideal es acumular entre **3 y 6 meses de tus gastos mensuales básicos**. Esto te dará tranquilidad absoluta y evitará que caigas en deudas caras si surge algún problema.",
        
        "no-alcanza": "Si sientes que no te alcanza el dinero para ahorrar, te sugerimos seguir estos pasos prácticos:\n\n1. **Haz una auditoría de gastos:** Registra cada peso que gastas durante un mes. Te sorprenderás de los 'gastos hormiga' (café diario, antojos, propinas).\n2. **Cancela suscripciones fantasma:** Corta servicios de streaming o membresías que no hayas usado en los últimos 30 días.\n3. **Ahorra primero, gasta después:** Guarda aunque sea un 5% de tus ingresos antes de empezar a gastar el resto.\n4. **Aplica la regla de las 72 horas:** Antes de comprar algo no esencial, espera 3 días enteros para ver si el impulso desaparece.",
        
        "hola": "¡Hola! Qué gusto saludarte. Soy **Fini**, tu asistente financiero familiar. ¿En qué te puedo colaborar hoy?\n\nPuedes preguntarme sobre el interés compuesto, la regla 50/30/20, fondos de emergencia o cómo ahorrar.",
        
        "gracias": "¡Con muchísimo gusto! Estoy aquí para apoyarte a ti y a tu familia en su camino financiero. ¡El ahorro de hoy es la tranquilidad de mañana!",
        
        "por-defecto": "Esa es una excelente pregunta. Te recomiendo consultar nuestra sección de **Consejos Inteligentes** o realizar el **Test de Salud Financiera** en la página principal para recibir un diagnóstico personalizado. ¡Empezar a planificar hoy es el paso más importante para el futuro de tu familia!"
    };

    // Formatear texto a HTML sutil (negrita, cursiva, saltos de línea)
    function formatearTextoChat(texto) {
        let html = texto;
        // Reemplazar **negrita**
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Reemplazar *cursiva*
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Reemplazar saltos de línea
        html = html.replace(/\n/g, '<br>');
        return html;
    }

    // Agregar mensaje al contenedor
    function agregarMensajeChat(remitente, texto) {
        if (!chatbotMessages) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = `chatbot-msg ${remitente}`;
        msgDiv.innerHTML = formatearTextoChat(texto);
        
        chatbotMessages.appendChild(msgDiv);
        chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    }

    // Mostrar indicador de "escribiendo..."
    function mostrarIndicadorEscribiendo() {
        if (!chatbotMessages) return null;

        const typingDiv = document.createElement('div');
        typingDiv.className = 'chatbot-typing';
        typingDiv.innerHTML = '<span></span><span></span><span></span>';
        
        chatbotMessages.appendChild(typingDiv);
        chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
        return typingDiv;
    }

    // Procesar consulta y dar respuesta con delay simulado
    function responderAsistente(claveRespuesta) {
        const typingIndicator = mostrarIndicadorEscribiendo();

        setTimeout(() => {
            if (typingIndicator) typingIndicator.remove();
            
            const respuesta = chatbotRespuestas[claveRespuesta] || chatbotRespuestas["por-defecto"];
            agregarMensajeChat('assistant', respuesta);
        }, 1200);
    }

    // Analizar entrada del usuario buscando palabras clave
    function procesarMensajeUsuario(mensaje) {
        const msgNormal = mensaje.toLowerCase().trim();
        
        // Agregar mensaje de usuario
        agregarMensajeChat('user', mensaje);

        // Ocultar badge de notificación si el chat está activo
        if (chatbotBadge) chatbotBadge.style.display = 'none';

        // Determinar clave de respuesta basada en palabras clave
        let clave = "por-defecto";
        
        if (msgNormal.includes('compuesto') || msgNormal.includes('invertir') || msgNormal.includes('inversion') || msgNormal.includes('inversión') || msgNormal.includes('rendimiento') || msgNormal.includes('cetes') || msgNormal.includes('interes') || msgNormal.includes('interés')) {
            clave = "compuesto";
        } else if (msgNormal.includes('presupuesto') || msgNormal.includes('50/30/20') || msgNormal.includes('organizar') || msgNormal.includes('distribuir') || msgNormal.includes('regla')) {
            clave = "presupuesto";
        } else if (msgNormal.includes('emergencia') || msgNormal.includes('imprevisto') || msgNormal.includes('colchón') || msgNormal.includes('médico') || msgNormal.includes('medico') || msgNormal.includes('fondo')) {
            clave = "emergencia";
        } else if (msgNormal.includes('no alcanza') || msgNormal.includes('no me alcanza') || msgNormal.includes('ahorrar') || msgNormal.includes('empezar a ahorrar') || msgNormal.includes('gastos hormiga') || msgNormal.includes('limitar') || msgNormal.includes('ahorro')) {
            clave = "no-alcanza";
        } else if (msgNormal.includes('hola') || msgNormal.includes('buenos dias') || msgNormal.includes('buenas tardes') || msgNormal.includes('saludos') || msgNormal.includes('hey')) {
            clave = "hola";
        } else if (msgNormal.includes('gracias') || msgNormal.includes('excelente') || msgNormal.includes('perfecto') || msgNormal.includes('gracia') || msgNormal.includes('chido') || msgNormal.includes('bueno')) {
            clave = "gracias";
        }

        responderAsistente(clave);
    }

    // Vincular Eventos de Apertura y Cierre
    if (chatbotFab) {
        chatbotFab.addEventListener('click', () => {
            if (chatbotWindow) {
                chatbotWindow.classList.toggle('active');
                if (chatbotBadge) chatbotBadge.style.display = 'none';
                
                // Enfocar input si se abre
                if (chatbotWindow.classList.contains('active')) {
                    setTimeout(() => chatbotInput && chatbotInput.focus(), 300);
                }
            }
        });
    }

    if (chatbotClose) {
        chatbotClose.addEventListener('click', () => {
            if (chatbotWindow) chatbotWindow.classList.remove('active');
        });
    }

    // Sugerencias de botones
    if (chatbotSuggestions) {
        chatbotSuggestions.addEventListener('click', (e) => {
            const btn = e.target.closest('.chatbot-suggest-btn');
            if (!btn) return;
            
            const qKey = btn.getAttribute('data-question');
            const questionText = btn.textContent;
            
            // Agregar mensaje de usuario
            agregarMensajeChat('user', questionText);

            responderAsistente(qKey);
        });
    }

    // Formulario de envío
    if (chatbotForm) {
        chatbotForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!chatbotInput) return;
            
            const texto = chatbotInput.value.trim();
            if (!texto) return;
            
            procesarMensajeUsuario(texto);
            chatbotInput.value = '';
        });
    }

});
