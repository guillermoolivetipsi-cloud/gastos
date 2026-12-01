# Gastos

App personal para anotar gastos e ingresos y ver cómo viene el mes. Reemplaza a la app de gastos anterior y se integra con Finanzas (`../Finanzas`, otra app, no tocar) exportando un Excel. React + TypeScript + Vite, datos locales en el teléfono con Dexie (IndexedDB), textos y nombres de código en español. Totales en USD.

Es una **app de Android**, empaquetada con Capacitor (proyecto en `android/`), igual que `../Habitos`. Antes fue una PWA en GitHub Pages: se dio de baja en octubre de 2026 y ya no existe. El navegador (`npm run dev`) queda solo para probar cambios: ahí no hay avisos, ni Abrir/Compartir, ni actualizaciones.

## Reglas que no se negocian

- Antes de cambiar algo que se ve, mostrar una maqueta y esperar el OK.
- No pisar datos: cambios de la base con `db.version(n).upgrade`, con prueba en `migracion.test.ts`.
- Una compra con tarjeta cuenta en el mes de la compra; se paga con el resumen del mes siguiente.
- El Excel a Finanzas va siempre por meses enteros y en el mismo orden (Finanzas numera los duplicados).

## Reglas visuales (definidas por Guillermo; respetarlas en todo lo nuevo)

Se van sumando a medida que él decide. Antes de cambiar algo que se ve, igual mostrar la maqueta.

- **Tamaños de texto** (`src/estilos.css`; subidos un punto en «Pulir», octubre 2026): texto general 16 px y título de pantalla 20 px. Textos grises de aclaración: `.mini` 14 px, `.chico` 15 px; vistas 15 px; títulos de sección 14 px. Etiquetas de color (`.etiq`: fijo, variable, seguro…) 12 px. **Nada de contenido nuevo por debajo de 13 px**, salvo los números de los gráficos.
- **El gris** de las aclaraciones (`--tenue`) es `#A3A0B8`, un poco más claro que el de antes (`#8E8BA3`), para leerlo mejor. En los gráficos, el mismo token (nada de grises sueltos).
- **Decimales** (Pulir, octubre 2026): con centavos solo en Movimientos (y las listas que son movimientos: el detalle de una categoría, los consumos de una tarjeta, los pagos de un recurrente), el detalle de un gasto y al cargar. Redondos en todo lo demás: cajas, tortas, listas por categoría, Plan, Proyecciones, Recurrentes y Lo que viene. `<Montos>` y `textoOriginal` redondean salvo `centavos`.
- **Categorías:** las grillas para elegir (al cargar un gasto, un recurrente o una proyección) van de a **5 por fila** (`.cats.cinco`): círculo de 46 px, ícono de 24 px (`<Punto grande />`), nombre de 13 px cortado con "…"; se ven 9 y "Todas". En las listas el círculo sigue de 28 px (`chico`). El selector de íconos queda en 6 por fila, de 48 px.
- **Se probaron y no se cambian** (octubre 2026): los íconos de las listas, los botones dentro de las filas, los montos, la barra de abajo y los números de los gráficos.
- **Barras con objetivo:** la marca blanca va fija al 80% del objetivo; la barra es del color de la categoría, amarilla desde el 80% y roja al pasarse. Lo previsto (recurrentes sin cargar) va como tramo rayado y cuenta para el color.
- **Números que todavía no pasaron:** con "~" y en gris, con la palabra "previsto" o "estimado". Nunca mezclar lo real con lo previsto sin marcarlo.
- **Comparaciones de un mes en curso:** siempre contra los meses anteriores hasta el mismo día, y el texto lo dice ("a esta altura").
- **Proyecciones:** "seguro" y "opcional" (nunca "capricho"); en la torta, lo seguro en tono claro y lo opcional rayado.
- **Listas** (decididas sobre Lo que viene, octubre 2026; valen para toda la app):
  - **Fecha:** en las listas con fecha, el día grande a la izquierda con el mes abajo (`<Dia />`); en rojo si venció. En Recurrentes, el día de cobro con "c/mes", "c/sem" o el mes. Movimientos no lo lleva porque ya agrupa por día.
  - **Montos:** un solo número a la derecha, en dólares y sin "USD" (`<Montos />`); la moneda original va al final de la línea gris («Revolut · 55 EUR», con `textoOriginal`). Sin cotización, el monto en su moneda.
  - **Acciones:** una sola por fila ("Cargar", o "Cobrar" en los ingresos). Lo demás ("Fue 0", saltear, elegir un gasto ya cargado) va en la pantalla que se abre tocando la fila.
  - **Estado:** como texto de color en la línea gris (· vencido en rojo, · parcial en amarillo), sin píldoras.
  - **Resumen de arriba:** tres números uno al lado del otro (en Lo que viene: Por pagar · Pagado · A cobrar; en Tarjetas: A pagar · Se junta · Cuotas después).
  - **Orden:** por secciones, como estaba (de tus cuentas, a la tarjeta, a cobrar, ya pagados).
- **Formularios de carga** (decididos sobre "Nuevo gasto", octubre 2026; valen para cargar recurrentes, proyecciones y lo que venga):
  - **Orden:** el monto, después la categoría, después con qué pagaste (y cuotas), después etiquetas. Lo que se elige siempre va arriba.
  - **Moneda:** un botón chico al lado del número ("EUR ▾"); un toque pasa a la siguiente. Arranca en la que más usás.
  - **Fecha:** en el título ("Nuevo gasto · hoy ▾"); un toque abre hoy / ayer / anteayer / otro día.
  - **Comentario:** en "Más detalles", como estaba.
  - **Guardar:** un botón grande fijo abajo, como estaba.
  - **"Repetir con un toque":** debajo de las categorías.
  - **Piezas compartidas** en `src/ui/formulario.tsx`: `MontoConMoneda`, `GrillaCategorias` y `FechaEnTitulo`. Las usan "Nuevo gasto", el recurrente ("· desde hoy ▾") y la proyección ("· oct ▾"); cualquier formulario nuevo las usa también.
- **Resumen y pantallas de números** (decididas en octubre 2026; valen también para Proyecciones y la tarjeta):
  - **Período:** dos filas: vistas (Día · Semana · Mes · Año, siempre a la vista, nunca en un desplegable; «Período» a medida se sacó en octubre 2026 porque no se usaba) y «‹ Octubre 2026 ›». Gastos, Ingresos y Proyecciones ya no son solapas de arriba: son pestañas de abajo. Se probó el desplegable «Mes ▾» y se volvió a la fila (octubre 2026): el mes tiene que estar a un toque.
  - **Al abrir:** Resumen arranca en Mes (antes en Semana).
  - **Vista Día** (Pulir, octubre 2026): sin torta. El total grande y una línea «un jueves típico: 64 · +23 · 4 gastos» (el promedio del mismo día de la semana en las 8 semanas anteriores, contando los días sin nada); debajo «Lo que gastaste» (o «Lo que entró»), todo lo del día como en Movimientos. Sin lista por categoría ni «Últimos movimientos».
  - **Números de arriba:** las cajas **Recurrentes** y **No recurrentes** (antes Fijos y Variables; cambiadas en octubre 2026 porque mezclaban la luz con el super) con su barra y «te quedan X para N días». Los dos números grandes suman lo gastado en el mes (el total de la torta): Recurrentes muestra lo pagado de tus recurrentes, fijos y variables («1.250 / 2.580», lo que falta rayado y «faltan 1.330»); No recurrentes, todo lo que no se repite («1.533»), con la barra y «llevás 669 de 1.071 en objetivos». **El objetivo de No recurrentes** es lo que queda del objetivo de cada categoría después de lo que se llevan sus recurrentes ese mes (Casa 1.200 con alquiler y expensas por 1.220 no aporta nada; Suscripciones 100 con Spotify y Netflix por 29 aporta 71): son cosas distintas. En Más → Categorías el objetivo sigue siendo el de toda la categoría. La pantalla de No recurrentes muestra arriba «Objetivos» con cada categoría («Casa · de 1.200, sin lo recurrente · 40 / 100»).
  - **Qué hay en cada caja** (octubre 2026): las dos cajas se tocan y abren una pantalla completa con «←» (`src/pantallas/Cajas.tsx`). **Recurrentes:** el total («912 / 972») y cada recurrente del mes, lo más caro arriba, con el puntito, «el 12 · pagado · Visa» (o «falta» en amarillo y «Cargar»). **No recurrentes:** arriba **«¿Se repite?»** (caja punteada) con los gastos que nombran a un recurrente («¿es Spotify?») o que se repitieron todos los meses (`pareceRecurrente`), y después el resto por día, como Movimientos. **Tocar algo abre una hoja**: en un gasto no recurrente, «Es el pago de… ▾» (el que se parece, primero), «Crear un recurrente con este gasto» (mensual, el día del gasto, fijo), «Cambiar la categoría ▾» y «Abrir el gasto»; en un recurrente con pago, primero «Abrir el gasto» (con la fecha, lo que fue, el monto y la cuenta, para ver qué gasto es), después «No es de X» (pasa a no recurrentes), «Es de otro recurrente ▾» y «Ver el recurrente del mes»; sin pago, «Cargar el pago», «¿Ya lo cargaste? Elegilo» y «Fue 0 este mes». Todo con «Deshacer» en el aviso de abajo.
  - **La tarjeta** (octubre 2026): lo que llevás en el **resumen que se está juntando** (de cierre a cierre, no del mes; `resumenQueSeJunta`). En la línea de arriba, «◷ Lo que viene: 1.100 por pagar · tarjeta 642 ›» (antes decía lo que se paga del resumen cerrado), y debajo de las cajas «▭ Con tarjeta: 642 · Visa cierra 28 oct ›», que abre una hoja con cada tarjeta (lo que lleva, cierre, vencimiento, consumos y lo que va en cuotas); tocar una abre su detalle.
  - **Gráfico del mes:** la torta chica (120 px) con el total grande al lado (30 px), y debajo del total lo previsto y lo proyectado. Nunca una torta grande centrada.
  - **Lista por categoría:** como estaba, con el porcentaje.
  - **Aire entre bloques** (octubre 2026; distinto del espacio entre filas, que no se cambia): 12 px entre el mes y la caja de líneas, 16 antes de Fijos y Variables, 10 antes de «Te quedan…», 24 antes de la torta y 28 antes de «Por categoría».
  - **Una sola línea arriba** (simplificar, octubre 2026), en su caja (`.lineas-arriba`): en Gastos «Lo que viene»; en Ingresos el Plan. «Cómo venís» se sacó: la tarjeta está en Lo que viene, el mes que viene en Proyecciones y las suscripciones en Recurrentes (`src/lib/insights.ts` quedó sin pantalla).
  - **Botones de arriba:** la lupa (abre Movimientos buscando), la nube (Mandar a Finanzas) y la bandeja (Para revisar).
- **Movimientos** (decididas en octubre 2026; valen para cualquier lista de movimientos, como el detalle de una categoría):
  - **Buscar y filtrar:** como estaba, tres filas (buscador · Todos/Gastos/Ingresos · medio de pago y categoría).
  - **Encabezado de cada día:** fecha corta y el total del día ("8 oct · jue … −86,60").
  - **Cada fila:** arriba lo que fue (el comentario o las etiquetas; si no hay, la categoría); abajo la categoría y la cuenta.
  - **Cuotas y recurrentes:** íconos chicos junto al monto: "3×" en azul para cuotas y ↻ en violeta para el pago de un recurrente.
  - **Borrar:** deslizando a la izquierda, con "Deshacer".
  - **Totales:** siempre una línea arriba; sin filtros, el mes en curso ("Octubre: −1.761 gastos · +3.000 ingresos USD"); con filtros, lo filtrado.
- **Para revisar** (decididas en octubre 2026; valen para cualquier pregunta que haga la app):
  - **Agrupadas por tipo:** un encabezado por tipo con la cantidad, que se abre y se cierra; arranca abierto el primero.
  - **Orden:** lo urgente primero (lo que tiene fecha: tareas del mes, pagos de recurrentes, cierres de tarjeta), después las sugerencias (cambios de precio, recurrentes encontrados, fijas o variables).
  - **Cada pregunta:** corta, con un solo dato abajo en gris ("¿Es el pago de Expensas?" · "5 oct · 179.100 ARS").
  - **Botones:** "Sí" (o la acción principal), "No" (o "Fue una vez", "Ya lo hice") y "⋯", que abre "Otra cosa…" y "Ahora no".
  - **"Ahora no":** la esconde 30 días, como estaba.
  - **Acceso:** la bandeja con número en Resumen, como estaba.
- **Orden** (decidido en octubre 2026, después de probar letra más grande y más aire, que no se cambian; vale para toda la app):
  - **Una sola fila de controles arriba:** en Movimientos la lupa va en el título y los filtros en una fila de desplegables (Gastos e ingresos · Todas las cuentas · Categoría); en Resumen no (las vistas van en su fila, ver Período); en Lo que viene, el mes con flechas, igual que en Resumen.
  - **Un solo monto por fila** (ver Montos, en Listas).
  - **Grupos que se ven:** cada día o sección tiene su título (`.grupo-t`: 14 px, en blanco, con el total a la derecha) y su propia caja; hay más espacio entre grupos que entre filas.
  - **Columnas alineadas:** nada de columnas sueltas en el medio (el % va debajo del nombre); el objetivo al lado del monto y lo previsto debajo; la torta con su texto pegado a la izquierda y «Con proyecciones» debajo del total; en las listas con el día a la izquierda, la categoría es un puntito de color (`<Puntito />`), no el círculo.
  - **Se probaron y no se cambian:** los colores (salvo el gris, ver arriba), los bordes de las cajas y el espacio entre filas (9 px; se volvió a probar 12 en «Pulir» y quedó 9).
- **Recurrentes** (decididas en octubre 2026, sobre Más → Recurrentes):
  - **Arriba:** tres números, sin párrafo de explicación: Gastos/mes · Ingresos/mes · A la tarjeta (USD por mes).
  - **Gastos e ingresos:** dos solapas, GASTOS · INGRESOS, como en Resumen.
  - **Orden:** por monto, lo más caro arriba.
  - **Fijo o variable:** sin etiqueta; los variables llevan «~» en el monto.
  - **Lo semanal y lo anual:** pasado a dólares por mes («97/mes»), como estaba.
  - **En partes y terminados:** «Lo que debés en partes» arriba de la lista; «Terminados» plegado al final.
- **Recurrente del mes** (decididas en octubre 2026, la pantalla que se abre al tocar una fila de Lo que viene):
  - **Título:** «Alquiler · octubre» y debajo, en gris, cada cuánto y con qué cuenta («todos los meses, el 25 · Wise»).
  - **El monto:** un número grande y una línea («1.100 EUR · vence el 25 oct · falta todo»); la barra solo si está pagado en parte.
  - **Si ya cargaste algo parecido:** se pregunta arriba («¿Es este el pago?» con Sí y No), como en Para revisar.
  - **Los meses anteriores:** barritas de los últimos 6 meses, con el monto cuando cambia.
  - **Acciones:** una sola grande abajo («Cargar el pago», «Cargar lo que falta», «+ Agregar otro pago»), con «¿Ya lo cargaste? Elegilo» como enlace arriba.
  - **«⋯» arriba:** Editar el recurrente · Fue 0 este mes · Dejar de pedirlo · Saltear solo este mes · Eliminarlo del todo. Sin tacho ni botones sueltos abajo.
- **Tarjetas** (decididas en octubre 2026, la solapa TARJETAS de Lo que viene y el detalle de una tarjeta):
  - **Cada tarjeta en la solapa:** caja corta: el total grande y una línea («vence ~5 nov · 12 consumos ›», que abre el detalle), los recurrentes del resumen como estaban, y un solo botón, «Subir resumen».
  - **Arriba del detalle:** un número y una línea («cierra 28 oct ▾ (estimado) · vence ~5 nov»); la fecha de cierre se toca para cambiarla. «Subir el resumen» grande y fijo abajo.
  - **Consumos del resumen:** como en Movimientos: arriba lo que fue, abajo la categoría; «3×» en azul para las cuotas y ↻ para un recurrente.
  - **Cuotas que siguen:** la lista al final, como estaba.
  - **Aclaraciones** («Se junta…», «Pagar la tarjeta no es un gasto nuevo…»): detrás de un «?» (`<GrupoT ayuda>`).
- **Subir el resumen** (decididas en octubre 2026, la pantalla que compara el PDF con lo cargado):
  - **Arriba:** la tarjeta en el título («Resumen · Visa ▾», se cambia ahí), el total grande, «N consumos · ✓ cuadra con el banco» y «cierra 28 oct ▾ · vence 5 nov ▾» (se tocan para corregir).
  - **Orden:** primero lo que hay que decidir (lo nuevo, devoluciones, moneda equivocada, otra cuenta), después lo cargado que el resumen no trae, y «✓ N ya cargados, coinciden» plegado al final.
  - **Categoría de lo nuevo:** la lista desplegable «¿Qué categoría es?», como estaba.
  - **Qué se aplica:** sin casillas: cada fila dice a la derecha qué va a pasar («se agrega», «se corrige») y se toca para pasarla a «no».
  - **Cambios de moneda o de cuenta:** «55 USD → 55 EUR» (o «Revolut → Visa») a la derecha, alineado con los montos; abajo en gris qué cambia.
- **Fechas de cierre** (diciembre 2026): los resúmenes de Galicia traen las fechas en una fila sin rótulos («29-Oct-26 11-Nov-26 26-Nov-26 04-Dic-26 30-Dic-26 08-Ene-27»: cierre y vencimiento anteriores, actuales y próximos). Al subir el resumen se guardan como reales el cierre actual y **el próximo** (así lo que compres hasta ese día cae en el resumen correcto), y los **vencimientos exactos** del banco, el actual y el próximo (`vencimientos`; si no hay, cierre + los días de siempre), y el rango «cierra entre el … y el …» de la tarjeta se corre para incluirlos (`conCierres`). Una compra después del cierre va al resumen siguiente.
- **Impuestos y cargos de la tarjeta** (diciembre 2026): al subir el resumen, los impuestos y cargos que se pagan de verdad (IVA de servicios digitales RG 4240, ingresos brutos, percepción IVA, intereses y su IVA, sellos, cargos del banco) entran como **un solo gasto por resumen**: «Impuestos y cargos · …» en pesos, con la tarjeta, la fecha del cierre y la categoría **«Impuestos»** (se crea si no existe). En la pantalla es un grupo con una fila («se agrega», se toca para «no»; «✓ ya cargado» si ya estaba: no se duplica). Quedan afuera la percepción del 30% (RG 5617 / RG 4815, te la devuelven porque pagás los dólares con dólares), su devolución, el saldo anterior o pendiente y los pagos; eso se explica detrás del «?» (`cargos` en `leerResumen`, `yaTieneCargos`).
- **Categorías** (decididas en octubre 2026, Más → Categorías y objetivos):
  - **Lista:** filas como en el resto de la app (círculo, nombre y lo gastado este mes a la derecha), no una grilla. La grilla de 5 queda solo para elegir al cargar.
  - **Objetivos:** se ponen acá, no en una pantalla aparte. Una sola lista de gastos (las categorías no son fijas ni variables); cada fila con objetivo muestra «gastado / objetivo» y la barra con la marca del 80% (como en Resumen). Sin objetivo, el botón «usar X de objetivo (promedio Y)».
  - **Archivadas:** plegadas al final, «Archivadas (N) ›».
  - **Editor:** arriba el círculo y el nombre, después el objetivo como monto grande; el ícono y el color al final. Sin fijo o variable.
  - **Sugerencias:** como estaban, el texto violeta («Sugerido: 405 · tu promedio es 450, 10% menos») y «No te frena…» a la vista.
  - **Archivar o eliminar:** en «⋯» arriba, no un botón abajo.
- **Más y Ajustes** (decididas en octubre 2026):
  - **Más, grupos** (siete ítems desde la simplificación de octubre 2026): Para revisar arriba en su caja, después «Ordenar» (Categorías y objetivos, Plan, Etiquetas, Recurrentes, Cuentas y tarjetas), «Archivos» (Copia de seguridad e importar, que adentro tiene el Excel para Finanzas) y «La app» (Ajustes). Subir el resumen se hace desde cada tarjeta (Lo que viene); actualizar, tocando la versión al pie (si hay una nueva, aparece arriba).
  - **Más, estado:** cada ítem con una línea gris de cómo está («última copia: hace 12 días», en amarillo si pasaron más de 30 o nunca; «último envío: 8 oct»; «13 activos»; «9 cuentas · 2 tarjetas»; el resumen que falta subir, en amarillo).
  - **Más, pie:** la versión y «buscar actualización» («Gastos 1.0.52 · app de Android · buscar actualización»).
  - **Ajustes, avisos:** una fila con el interruptor y el estado en gris («activados · probar un aviso», «bloqueados…» en rojo, «apagados»).
  - **Ajustes, recordatorios:** una lista de tres filas; el cuándo («desde las 21:00 ▾», «desde el día 5 ▾») se toca para cambiarlo. Las explicaciones, detrás del «?».
- **Ingresos** (decididas en octubre 2026, la solapa INGRESOS de Resumen en la vista Mes):
  - **Arriba:** Entró (con «~X falta cobrar») y Gastaste (con «+ ~X previsto»), y debajo «Te quedó» (lo que entró menos lo que gastaste, verde o rojo) con tu promedio de ingresos en gris. Las mismas vistas que Gastos.
  - **Gráfico:** en lugar de la torta, barras de los últimos 6 meses; en el mes, lo que falta cobrar rayado arriba de lo que entró, y el promedio como línea punteada.
  - **Contra el mes anterior:** una línea debajo («a esta altura de septiembre: 930 · +131»; si el mes terminó, «en septiembre: …»).
  - **Falta cobrar:** un grupo arriba de la lista, con el día, el puntito, el nombre, el monto estimado y «Cobrar» (como en Lo que viene).
  - **Lista por categoría:** en las que tienen un recurrente, «lo que entró / lo esperado», abajo «~X falta» o «cobrado», y una barra con lo que falta rayado.
- **Cuentas y tarjetas** (decididas en octubre 2026):
  - **Cada cuenta:** el nombre, abajo en gris la moneda (y el dólar, si es en pesos) y cuántos movimientos tuvo este mes; a la derecha lo que salió este mes en USD.
  - **Cada tarjeta:** abajo «cierra ~28 oct · vence ~5 nov» del resumen que se está juntando, y a la derecha lo que lleva; se toca para ver el detalle.
  - **Archivadas:** plegadas al final.
  - **Editor:** arriba «Cuenta · Tarjeta de crédito», el nombre grande con la moneda al lado («EUR ▾», un toque pasa a la siguiente); en las tarjetas, una caja «cierra entre el 5 ▾ y el 10 ▾ · vence 10 días ▾ después del cierre». Archivar o eliminar en «⋯».
- **Detalle de una categoría** (decididas en octubre 2026, lo que se abre al tocar una categoría en Resumen):
  - **Pantalla completa** con «←» (no una hoja de abajo), con el período a la derecha del título.
  - **Arriba:** el total grande con el objetivo («1.142 / 1.400»), la barra con lo previsto rayado y la marca del 80%, y una línea («+ ~1.230 previsto · te pasarías por 972» o «te quedan 258»; sin objetivo, tu promedio).
  - **Falta pagar:** los recurrentes de la categoría que todavía no se cargaron este mes, con el día, el monto estimado y «Cargar».
  - **Los últimos 6 meses:** barritas con el objetivo (o el promedio) punteado y lo previsto rayado en el mes.
  - **La lista:** como Movimientos: agrupada por día con su total, un solo monto, ↻ y «3×».
  - **Sin botón de cargar** abajo (ya está el «+» de Resumen).
- **Vista Año** (decidida en octubre 2026, en Gastos e Ingresos; se probó una versión con muchos números y barras y era difícil de leer: una idea por bloque):
  - **Arriba:** el total grande y una sola línea gris, «2.402 por mes en promedio».
  - **Gráfico:** dos líneas, gastos (violeta) y lo que entró (verde), sin números encima, con dos guías de fondo. Se toca un mes y abajo aparece una línea «julio · gastaste 3.100 · entró 2.850 · −250 ›», que abre ese mes.
  - **Lista por categoría:** el total del año y, en gris, «961 por mes»; sin barras. Si tiene objetivo y algún mes te pasaste, «te pasaste 6 meses» en amarillo.
  - **Afuera, a propósito:** la comparación con el año anterior, fijo/variable y las barras contra el objetivo. Se suman de a uno solo si se piden.
- **Vista Semana** (decidida en octubre 2026): el total en una fila y las barras por día con su número y el promedio, como estaban; la lista por categoría como en el Mes («31% de la semana» debajo del nombre, sin barras).
- **Pestañas** (decididas en octubre 2026):
  - **Abajo:** Gastos · Ingresos · Proyecciones · Más (antes: Resumen · Movimientos · Lo que viene · Más). Lo que más se usa, a un toque.
  - **Movimientos:** ya no es pestaña. En Gastos e Ingresos, abajo de las categorías, «Últimos movimientos» (los 5 últimos del período) y «Ver todos ›», que abre la lista con «←», ya filtrada; la lupa de arriba la abre buscando.
  - **Lo que viene:** ya no es pestaña ni va en Más. La línea de arriba de Gastos («◷ Lo que viene: 1.100 por pagar · tarjetas ~980 ›»), que abre la pantalla de siempre.
- **Plan** (decidido en octubre 2026): cómo se reparte lo que entra. Arranca en Vivir 40% (de Vivir: recurrentes 50 · no recurrentes 40 · libre de culpa 5 · eventuales 5; en el ajuste `plan` siguen con las claves `fijos` y `variables`) · Liquidez 15% · Inversión 40% · Deuda 5% (`src/lib/plan.ts`, `PLAN`).
  - **Configurar:** Más → Ordenar → «Plan» (con el reparto en gris). Los % se escriben; Guardar queda apagado hasta que las cuatro partes sumen 100 y las de Vivir también («suman 95%: faltan 5» en amarillo). Se guarda en el ajuste `plan`.
  - **Acceso:** una línea «◎ Plan: vivir 49% de 40 · inversión 41% de 40 ›» en la caja de arriba de **Ingresos** (antes en Gastos). Abre `src/pantallas/Plan.tsx`.
  - **La pantalla** (simplificada en octubre 2026; antes era todo abierto con una tabla y confundía): el mes con flechas; «4.865 USD entraron ›», que se toca para ver de dónde vino (la clínica, cada recurrente de ingreso por su nombre, «Otros ingresos»). Debajo, **el reparto en una sola barra** con los cuatro colores y las marcas blancas del plan (40 · 15 · 40 · 5), con la leyenda en %. Después **cuatro filas cerradas** (puntito, nombre, «41% · plan 40» en amarillo o rojo si no cuadra, el monto y «›»). **Tocar una parte la abre ahí mismo**: Vivir, sus cuatro con su barra (Recurrentes y No recurrentes se tocan y abren su caja, con los gastos, como en Gastos) y «Lo que más pesa» (las 4 categorías más grandes); Liquidez, la cuenta (entró − vivir − inversión − deuda = lo que quedó); Inversión y Deuda, lo que mandó Finanzas. Al final de cada una, **sus últimos 6 meses** en barritas con la línea del plan; tocar un mes va a ese mes. Sin tabla de «Mes a mes».
  - **Cómo se cuenta:** Vivir son los gastos de la app, salvo la categoría «Deuda» (cuenta en Deuda). recurrentes y no recurrentes como en toda la app (ver «Recurrente, fijo y variable»); libre de culpa, la categoría «Sin culpa»; eventuales, los gastos cargados desde una proyección (`eventual: true`). Lo que entró: los ingresos de la app más los de Psicología que manda Finanzas. Inversión (Nexo, Invertir Online y lo que Finanzas llama inversión) y deuda (préstamos, sin el pago de la tarjeta): lo que manda Finanzas (sin eso, «—»; la deuda cae a la categoría «Deuda»). **Liquidez: lo que quedó** (entró − Vivir − Inversión − Deuda), no la variación de saldos, que se corre un mes con la tarjeta; cuando haya una cuenta aparte para la liquidez, Finanzas manda lo transferido y lo que sobra se muestra como «quedó en las cuentas».
  - **Quién carga qué:** Psicología (PsicoTracker) solo en Finanzas; el resto de los ingresos, solo en la app. Los préstamos, solo en Finanzas (la categoría «Deuda» de la app se archiva).
  - **La etapa de la cascada** (octubre 2026): la que manda Finanzas (`etapaFinanzas`), **abajo de todo en una línea chica** («◆ Etapa: fondo de liquidez · 0,0 de 2 meses de vida ›») que se toca para ver su caja: «Etapa de la cascada», el nombre, «0,6 de 2 meses de vida» a la derecha y una barrita por mes (azul, como Liquidez); debajo «Lo que guardás llena primero este balde.» Sin meses, el texto de Finanzas. Si no la manda, no se muestra. La línea del Plan en Ingresos no la lleva.
  - **Cambio de etapa:** cuando Finanzas manda otra etapa (llenaste un balde), al abrir la app un aviso abajo, una sola vez: «Llenaste: fondo de liquidez · ahora: libertad» (`etapaCambio`, `tomarCambioDeEtapa`).
  - **Cobros de Psicología cargados en la app** (octubre 2026): la clínica la manda PsicoTracker a Finanzas y Finanzas a la app, como totales por mes y moneda. Si igual cargás en la app un ingreso de Psicología en un mes y moneda que Finanzas ya trajo, Para revisar pregunta solo si ya está ahí: «¿Ya está en Finanzas?» · «¿El cobro de Psicología del 14 oct ya está en el total de la clínica?» · «50.000 ARS · Galicia · Finanzas trajo octubre: 2.950.000 ARS»; «Sí, sacarlo» lo borra (con Deshacer), «No, es otra cosa» deja de preguntar (`yaTraidos` en `src/lib/revisar.ts`). Al cargar un ingreso con Psicología, una línea amarilla lo avisa y deja guardar igual.
  - La proyección de la clínica no va en el Plan: va en Proyecciones (abajo).
- **Gráfico de Proyecciones** (Pulir, octubre 2026): sin escala a la izquierda (se pisaba con los números); el número de cada mes arriba del punto, con un borde del color de la caja para que la línea no lo tape; la escala ajustada del mes más bajo al más alto; el promedio de los meses que vienen como línea punteada, con su número en la leyenda («┈ promedio 2.790»).
- **Etiquetas:** se revisó y queda como está (octubre 2026).
- **Proyección de ingresos** (decidida en octubre 2026, en Proyecciones → Ingresos):
  - **La línea normal:** la clínica con la proyección que manda Finanzas para cada mes (`estimadosFinanzas`); si un mes no vino, la última que mandó (o el último mes cerrado), **nunca el promedio** (la clínica crece y el promedio la achica). El resto de los ingresos, con los **recurrentes de ingreso**: lo de una vez (ventas, devoluciones) no se repite y, si va a pasar, se carga como proyección. El mes en curso nunca muestra menos de lo que ya entró.
  - **Fuente de la clínica:** dice de dónde sale, según el `texto` de Finanzas: «(agenda)» si es la agenda de PsicoTracker, «(proyección)» si es un cálculo.
  - **Mes a mes:** debajo del gráfico, un grupo «Mes a mes · se espera»: cada mes con el total «~X» en verde y abajo en gris de dónde sale («clínica ~3.784 (agenda) · Alquiler Lomas ~480 · Alquiler Barcelona ~1.240»: cada recurrente de ingreso y cada proyección por su nombre; si en el mes en curso ya entró más que eso, «otros ingresos 1.106 (ya entraron)»); el mes actual dice «en curso». Sin cotización, la proyección en su moneda.
  - **Varios meses:** una proyección puede durar varios meses (`hasta`). En el formulario, «Nueva proyección · dic ▾ – mar ▾» («un mes» si no se elige). En la lista, «dic – mar · 4 meses» y el monto «/mes».
  - **Mes por mes:** al terminar cada mes pregunta «¿Entró Alquiler Barcelona de diciembre?» (en los gastos, «¿Pasó…?») con No y «Sí, cargarlo». Las dos siguen con el mes que viene; en el último mes, la proyección se borra. «Deshacer» la vuelve atrás.
- **Recurrente, fijo y variable** (decidido en octubre 2026):
  - **Recurrente o no:** lo que parte los gastos en toda la app (las cajas de Gastos y Vivir en el Plan). Un gasto es recurrente si es el pago de un recurrente (`esRecurrente`); todo lo demás es no recurrente.
  - **Fijo o variable:** solo dice si el monto de un recurrente se paga siempre igual (alquiler) o cambia (luz); los variables llevan «~». **La categoría no decide**: ni el editor de categorías ni Para revisar preguntan fijo o variable (el campo `clase` de las categorías viejas queda sin uso).
- **Archivar o eliminar** (en toda la app): en el «⋯» de arriba, nunca un botón abajo.
- **Avisos y acciones de un toque:** el resultado va en el aviso de abajo, sin cambiar de pantalla (como la nube de Mandar a Finanzas).

## Estructura

- `src/tipos.ts`: modelo. `src/db.ts`: base (Dexie) y carga inicial de cuentas y categorías. `src/datos.ts`: los datos leídos una vez y compartidos.
- `src/lib/analisis.ts`, `recurrentes.ts`, `tarjeta.ts`, `insights.ts`, `proyecciones.ts`: cálculos, funciones puras con pruebas.
- `src/lib/resumen-tarjeta.ts` + `pdf.ts` + `conciliar.ts` + `aplicarResumen.ts`: leer el PDF del resumen, compararlo con lo cargado y guardarlo.
- `src/lib/archivos.ts`: exportar a Finanzas, importar el Excel de la app anterior, copia de seguridad, restaurar y "paquetes" que suman sin borrar.
- `src/lib/guardar.ts`: guarda archivos. En Android: Documentos/Gastos y "Compartir"; en el navegador, descarga.
- `src/lib/recordatorios.ts`: qué está pendiente en un momento dado (puro). `src/lib/avisos.ts`: `planificar` arma los avisos de los próximos 14 días. `src/lib/notificaciones.ts`: los programa.
- `src/lib/finanzas.ts` + `src/pantallas/Finanzas.tsx`: «Mandar a Finanzas» por el buzón, según `../Finanzas/CONTRATO-GASTOS.md`. La app sube el envío (los últimos 6 meses, completos, en su moneda, con el id de la app y el medio de pago en `cuenta`) a `envios/<fecha>.json` del repo privado `guillermoolivetipsi-cloud/gastos-buzon`, con un token de GitHub de grano fino (Contents lectura y escritura, solo ese repo) guardado en el ajuste `buzonToken`. Finanzas deja `respuestas/<mismo nombre>.json`; la app las busca al abrirse y al volver (`buscarRespuestas`), avisa arriba y marca esos meses como exportados. Los envíos quedan en el ajuste `buzonEnvios`. **La vuelta** (`CONTRATO-FINANZAS-A-GASTOS.md`): Finanzas deja `hacia-gastos/<fecha>.json` con los cobros de Psicología y, por mes, lo que fue a liquidez, inversión y deuda; la app lo lee al abrirse (`recibirDeFinanzas`), aplica el más nuevo (reemplaza esos meses) y lo borra. Esos ingresos quedan con `origen: "finanzas"`: no se editan ni se borran en el celular, ni vuelven a Finanzas (tampoco en el Excel); los destinos van al ajuste `destinosFinanzas`. Cada carpeta del buzón tiene un solo dueño que escribe (`envios/` la app; `respuestas/` y `hacia-gastos/` Finanzas). Desde el contrato 1.1 el envío lleva además `compromisos`: **todas las proyecciones «seguro»**, de uno o de varios meses (una de un mes va con `desde` = `hasta`), con id `compromiso:<id>`; Finanzas las proyecta y da de baja la que deja de venir. Desde el **1.2**, también `opcionales`: las proyecciones «opcional» (id `proyeccion:<id>`, `hasta: null` si es de un mes), que Finanzas no proyecta y guarda en su pantalla de Gustos. Las dos listas van completas en cada envío. **La vuelta trae los gustos cargados en Finanzas** (`opcionales`, id `finanzas:gusto:<n>`, uno por mes, con `usd`): quedan como proyecciones «opcional» con `origen: "finanzas"` («opcional · de Finanzas · diciembre»), no se editan en el celular («Viene de Finanzas: se cambia allá»), no preguntan «¿Pasó?» y no vuelven; si la sección no viene, no se tocan. **Recurrentes y cuotas** (noviembre 2026, dentro del 1.2, porque Finanzas ignora lo que no conoce): el envío lleva `recurrentes` (los activos, sin los de una vez: id `recurrente:<id>`, concepto, monto —el habitual si es variable—, moneda, `cuenta` con la que se cobra, frecuencia, día, `fijo`, `desde`, `hasta`), completos en cada envío. En las compras con tarjeta, **`monto` es siempre el total de la compra** (cada resumen lleva monto / cuotas) y `cuotaActual` es la cuota que entra en el resumen que se está juntando ese día (si ya se facturaron todas, `cuotas`). No viajan los cobros de Psicología (entran por PsicoTracker) ni lo de la cuenta «App anterior» (lo traído del Excel de la app vieja, que ya está en Finanzas); el punto de la nube tampoco los cuenta. Todavía no: borrados.
- `src/lib/actualizacion.ts`: busca en GitHub Releases una versión más nueva y ofrece descargarla (aviso arriba al abrir, y en Más: "Actualizar la app" o "Buscar actualización", con la versión instalada al pie).
- `src/App.tsx`: pestañas de abajo (Gastos · Ingresos · Proyecciones · Más), pila de pantallas (Movimientos y Lo que viene se abren encima), botón atrás de Android, atajos del ícono (`gastos://gasto`, `gastos://resumen`), tocar un aviso, aviso de versión nueva.
- `src/pantallas/`: una por pantalla.
- `android/`: proyecto de Capacitor. Ícono adaptable (fondo violeta + la dona), ícono de notificación, atajos en `res/xml/shortcuts.xml`, permisos en `AndroidManifest.xml`, firma y número de versión en `app/build.gradle`.

## Comandos

- `npm run dev`: servidor de desarrollo, para probar en el navegador.
- `npm test`: pruebas (Vitest).
- `npm run build`: chequeo de tipos y compilación.
- `npm run android`: `build` + `npx cap sync android`.
- `npm run apk`: además arma un APK de prueba (requiere JDK/Android Studio; en esta Mac no hay, se compila en GitHub).

## Publicar

Cada push a `main` corre `.github/workflows/apk.yml`: prueba, compila, firma y publica el APK como Release `v1.0.<número>` (`gastos.apk`). La app avisa sola que hay versión nueva.

Firma: `firma/gastos.p12` y `firma/contrasena.txt`, fuera de git. En GitHub están en los secretos `FIRMA_P12` (el .p12 en base64) y `FIRMA_CONTRASENA`. No cambiar la clave: si cambia, el teléfono no deja actualizar sin desinstalar, y desinstalar borra los datos.

## Pasar los datos a otro celular

1. En el celular viejo: Más → Copia de seguridad e importar → **Hacer copia ahora** → Compartir (Drive o mail).
2. En el nuevo: bajar `gastos.apk` de la última Release del repo e instalarlo.
3. Más → Copia de seguridad e importar → **Restaurar o sumar desde archivo** → elegir el .json. Reemplaza todo por lo de la copia.
4. Ajustes → activar "Avisarme lo pendiente".
