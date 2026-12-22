# Spec 002 — Historial completo de sesiones

Estado: implementada

## 1. Contexto y objetivo

El Diario de Estudio muestra hoy la lista completa de sesiones registradas en la sección
“Sesiones”: todas, una detrás de otra, de la más reciente a la más antigua. Con pocas
sesiones esa lista se lee bien, pero a medida que pasan las semanas crece sin límite y
empuja hacia abajo todo lo demás, obligando a recorrer una lista cada vez más larga para
llegar al final de la página. Al mismo tiempo, no hay ninguna forma de mirar el historial
por periodos: no se puede ver “qué hice en octubre” ni “cómo fue el año pasado” sin leer
la lista entera.

Esta funcionalidad reorganiza esa sección en dos vistas que ocupan el mismo lugar:

- **Vista principal**: las **últimas 5 sesiones**, para ver de un vistazo lo más reciente
  sin ruido.
- **Historial completo**: un apartado que se abre dentro de la misma página, con todas las
  sesiones agrupadas por año y mes (de enero a diciembre), para consultar el pasado por
  periodos.

El objetivo es que la página principal siga siendo corta y enfocada en la actividad
reciente, sin perder acceso al historial completo ni a ninguna de las funciones actuales.
Es un cambio de **presentación**: los datos guardados, el objetivo y los cálculos
existentes (racha, mejor racha, tira de 7 días, semana, mes, mapa de calor) no cambian.

## 2. Usuarios

- **Persona que estudia y registra sesiones a diario**: quiere ver lo último que ha hecho y
  no una lista interminable.
- **Persona que consulta su historial por periodos**: quiere revisar un mes o un año
  concreto sin leer sesión por sesión.
- **Persona que usa el móvil**: necesita que la sección no ocupe varias pantallas de
  desplazamiento para llegar al resto de la página.
- **Persona que usa teclado o lector de pantalla**: necesita abrir y cerrar el historial y
  recorrer sus grupos con la misma información disponible a la vista.

No hay usuarios administradores, cuentas ni datos compartidos.

## 3. Historias de usuario

- **HU-1.** Como persona que estudia, quiero ver solo mis últimas 5 sesiones en la vista
  principal para saber qué hice últimamente sin recorrer una lista larga.
- **HU-2.** Como persona que estudia, quiero un botón “Ver todas las sesiones” que abra el
  historial completo sin salir de la página, para no perder el contexto del diario.
- **HU-3.** Como persona que estudia, quiero el historial agrupado por años y por meses (de
  enero a diciembre), para revisar un periodo concreto de un vistazo.
- **HU-4.** Como persona que usa el móvil, quiero que el historial se abra y se cierre a
  voluntad y que la página principal siga siendo corta, para llegar rápido al resto.
- **HU-5.** Como persona que usa teclado o lector de pantalla, quiero abrir y cerrar el
  historial y recorrer sus años, meses y sesiones con el teclado, para acceder a la misma
  información que el resto.
- **HU-6.** Como persona que estudia, quiero poder seguir eliminando sesiones desde la
  vista principal y desde el historial, para corregir errores sin perder funciones.

## 4. Definiciones

- **Vista principal**: la sección “Sesiones” de la página tal como se ve al abrir el diario
  o al cerrar el historial. Muestra como máximo 5 sesiones.
- **Orden actual**: el orden de lista que ya usa la app para las sesiones con fecha válida:
  1. Por fecha, de la más reciente a la más antigua.
  2. A igual fecha, primero la sesión registrada más recientemente (orden de registro
     descendente).
  3. Si el orden de registro no permite comparar (falta en una o ambas sesiones, no es
     numérico o es el mismo en ambas), se conserva el orden en que las sesiones están
     guardadas: la que aparece antes en los datos guardados se muestra primero. Esta regla
     es el desempate final y garantiza un orden estable y determinista.
- **Últimas 5**: las cinco primeras sesiones de la vista principal según su orden:
  primero todas las sesiones con fecha válida en el **orden actual** y, detrás de ellas,
  las sesiones con **fecha inválida**, ordenadas entre sí de la registrada más recientemente
  a la más antigua (con el desempate 3 del orden actual). Si hay menos de 5, se muestran
  todas las que haya.
- **Historial completo**: apartado que ocupa el lugar de la lista de 5 mientras está
  abierto y contiene **todas** las sesiones guardadas con fecha válida, agrupadas por año y
  mes, más el grupo final de sesiones sin fecha válida. Incluye también las que se ven en la
  vista principal.
- **Historial abierto / cerrado**: estado del apartado dentro de la página. Mientras está
  abierto se ve solo el historial completo; mientras está cerrado se ve solo la lista de la
  vista principal. Nunca se ven las dos listas a la vez.
- **Mes**: mes natural en la fecha local de la persona (de enero a diciembre). Cada grupo
  del historial corresponde a la combinación **año + mes**; nunca se mezclan sesiones de
  meses o años distintos.
- **Año mostrado**: año que tiene al menos una sesión guardada con **fecha válida**,
  incluidas las sesiones con fecha válida **posterior a hoy**. Los años sin ninguna sesión
  no se muestran, aunque queden entre dos años que sí aparecen. Los años mostrados se
  ordenan del más reciente al más antiguo y cada uno muestra sus 12 meses de enero a
  diciembre.
- **Sesión con fecha válida**: sesión cuya fecha es exactamente un texto de 10 caracteres
  con el patrón `AAAA-MM-DD` (año de 4 dígitos, mes de 2 y día de 2, con guiones y sin
  hora) que además corresponde a un día real del calendario local, incluido el 29 de
  febrero de los años bisiestos. Se consideran **fechas inválidas**: las ausentes, las que
  no son texto, las que no tienen ese formato (con hora, con barras, con un dígito de mes o
  de día) y las imposibles como `2026-02-30`.
- **Fecha futura**: sesión con fecha válida posterior a hoy. La interfaz no permite
  crearlas, pero pueden existir en los datos guardados.
- **Sesión guardada**: elemento de los datos guardados que es un objeto no nulo y que no es
  una lista. Cualquier otro elemento (`null`, cadenas, números, booleanos) es un
  **elemento ignorado**: no se muestra, no cuenta para ningún total ni para el umbral de
  “más de 5 sesiones” y **no se borra** de los datos guardados.
- **Valores seguros**: textos con los que se muestra una sesión guardada a la que le falta
  o no es válido un dato. Tema ausente, que no es texto o formado solo por espacios →
  “Sin tema” (un tema de solo espacios cuenta como vacío). Fecha inválida → “Sin fecha
  válida”. Minutos ausentes, no numéricos (incluidos `NaN` e `Infinity`), menores o iguales
  que cero → “Sin minutos válidos”. Los minutos numéricos finitos y mayores que cero se
  muestran como “N min”. Estos criterios coinciden con los de la spec 001 para minutos y
  fechas válidos.
- **Apartado desplegable**: el historial completo, que se muestra y se oculta dentro de la
  misma página. No es una ventana emergente, ni un diálogo, ni una pestaña, ni otra página.
- **Estado vacío**: el mensaje que se muestra cuando no hay ninguna sesión que listar.

## 5. Requisitos funcionales

### RF-1 — Vista principal: solo las últimas 5 sesiones

La vista principal deja de mostrar la lista completa y muestra como máximo cinco
sesiones. Es el mismo contenido de hoy (tema, fecha y minutos de cada sesión), recortado.

**Criterios de aceptación**

- El sistema deberá mostrar en la vista principal como máximo 5 sesiones.
- El sistema deberá ordenar la vista principal así: primero las sesiones con fecha válida
  en el **orden actual** (fecha descendente; a igual fecha, la registrada más recientemente
  primero; desempate final por el orden en que están guardadas) y, después, las sesiones
  con fecha inválida, de la registrada más recientemente a la más antigua, con el mismo
  desempate final.
- Si hay 5 sesiones o menos, entonces el sistema deberá mostrarlas todas en la vista
  principal, en ese orden.
- Si hay más de 5 sesiones, entonces el sistema deberá mostrar solo las 5 primeras según
  ese orden y deberá ofrecer el botón descrito en RF-2.
- Si no hay ninguna sesión, entonces el sistema deberá mostrar el mensaje vacío actual y no
  deberá mostrar el botón del historial.
- El sistema deberá mostrar en cada sesión de la vista principal su tema, su fecha en
  español y sus minutos, con los valores seguros cuando falten o no sean válidos.
- SI una sesión tiene una fecha inválida, ENTONCES el sistema deberá mostrar “Sin fecha
  válida” en el lugar de la fecha, en la vista principal y en el historial.
- SI el tema de una sesión está ausente, no es texto o está formado solo por espacios,
  ENTONCES el sistema deberá mostrar “Sin tema”.
- SI los minutos de una sesión están ausentes, no son numéricos (incluidos `NaN` e
  `Infinity`) o son menores o iguales que cero, ENTONCES el sistema deberá mostrar “Sin
  minutos válidos”; si son numéricos, finitos y mayores que cero, deberá mostrar “N min”.
- Cada sesión de la vista principal deberá conservar su botón de eliminar, con la misma
  confirmación previa y el mismo resultado que hoy.
- El nombre accesible del botón de eliminar deberá ser “Eliminar sesión de {tema} del
  {fecha}” para las sesiones con fecha válida, “Eliminar sesión de {tema} sin fecha válida”
  para las sesiones con fecha inválida, “Eliminar sesión sin tema del {fecha}” cuando falte
  el tema y la fecha sea válida, y “Eliminar sesión sin tema ni fecha válida” cuando falten
  ambos.
- El sistema deberá mantener el encabezado “Sesiones” de la sección.
- El sistema no deberá mostrar en la vista principal el número total de sesiones guardadas
  ni ninguna otra indicación de cuántas hay en el historial.
- MIENTRAS el historial esté abierto, el sistema no deberá mostrar la lista de la vista
  principal (RF-2).
- El sistema no deberá excluir de la vista principal ninguna sesión guardada por tener
  datos inválidos: una fecha inválida, un tema vacío o unos minutos no válidos no alteran su
  participación en el orden ni en el recorte de las últimas 5.
- Solo el límite de 5 sesiones podrá dejar una sesión fuera de la vista principal; en ese
  caso seguirá apareciendo en el historial.

### RF-2 — Botón “Ver todas las sesiones” y apertura del historial

El historial se abre y se cierra desde un único botón que sustituye en su lugar a la lista
de 5 sesiones.

**Criterios de aceptación**

- El sistema deberá colocar el botón justo después del encabezado “Sesiones” y antes de la
  lista de sesiones o del estado vacío.
- El sistema deberá mostrar el botón con el texto “Ver todas las sesiones” cuando existan
  más de 5 sesiones guardadas, contando solo las sesiones guardadas y no los elementos
  ignorados.
- Si hay 5 sesiones guardadas o menos, entonces el sistema no deberá mostrar el botón ni
  permitir abrir el historial.
- Si no hay ninguna sesión guardada, entonces el sistema no deberá mostrar ni el botón ni
  el historial.
- El botón deberá ser un control operable con ratón, toque, `Enter` y barra espaciadora, y
  su nombre accesible deberá coincidir con su texto visible.
- CUANDO la persona active el botón “Ver todas las sesiones”, el sistema deberá ocultar la
  lista de 5 sesiones y mostrar el historial completo (RF-3) en el lugar de esa lista,
  dentro de la misma sección y de la misma página.
- El sistema no deberá abrir ventanas emergentes, diálogos, pestañas ni archivos nuevos, ni
  deberá recargar la página o navegar fuera de ella para mostrar el historial.
- MIENTRAS el historial esté abierto, el botón deberá mostrar el texto “Ocultar historial”
  como texto visible y como nombre accesible.
- CUANDO la persona active el botón “Ocultar historial”, el sistema deberá ocultar el
  historial, volver a mostrar la lista de 5 sesiones (las más recientes según RF-1) y
  devolver al botón el texto “Ver todas las sesiones”.
- MIENTRAS el historial esté abierto, el sistema deberá anunciar a las tecnologías de
  asistencia que el apartado está desplegado; mientras esté cerrado, que está contraído.
- CUANDO el historial se abra o se cierre, el sistema deberá mantener el foco en el botón
  que lo controla y no deberá moverlo al contenido ni a la lista.
- MIENTRAS el historial esté abierto y el foco esté dentro de la sección “Sesiones”,
  incluido el propio botón, el sistema deberá cerrar el historial al pulsar `Escape` y
  deberá devolver el foco al botón, que mostrará “Ver todas las sesiones”.
- El orden de lectura y del contenido de la sección deberá ser: encabezado “Sesiones”,
  botón del historial y, con el historial cerrado, cada sesión de la vista principal con su
  botón de eliminar; con el historial abierto, los encabezados de año y mes y las sesiones
  de cada grupo. Los encabezados no son paradas reales de `Tab` por sí mismos; se enumeran
  para fijar el orden de lectura.
- Con el historial abierto, la primera parada real de `Tab` dentro de la sección deberá
  seguir siendo el botón del historial, y después los botones de eliminar del historial en
  el mismo orden que las sesiones.
- El apartado no deberá atrapar el foco ni impedir salir de la sección con `Tab`.
- El sistema deberá mostrar el historial cerrado al cargar o recargar la página, sin
  recordar su estado entre visitas.
- SI el historial está abierto y, al eliminar sesiones, el total queda en 5 o menos,
  ENTONCES el sistema deberá cerrar el historial, volver a mostrar la lista de la vista
  principal, ocultar el botón y mover el foco al encabezado “Sesiones”, para no dejarlo en
  un elemento que ya no existe.
- SI el historial está abierto y el diario se queda sin sesiones, ENTONCES el sistema
  deberá mostrar el estado vacío de la vista principal y no deberá mostrar el botón ni el
  historial.
- El sistema no deberá mostrar el historial vacío: el historial solo puede estar abierto
  cuando hay más de 5 sesiones guardadas.

### RF-3 — Historial completo agrupado por año y mes

El historial contiene todas las sesiones guardadas con fecha válida, agrupadas por año y
por mes natural, más el grupo final de sesiones sin fecha válida. Se muestra en lugar de la
lista de 5 sesiones mientras está abierto.

**Criterios de aceptación**

- El sistema deberá incluir en el historial todas las sesiones guardadas con fecha válida,
  incluidas las que se muestran en la vista principal.
- El sistema deberá mostrar un grupo por cada año que tenga al menos una sesión guardada
  con fecha válida, incluidas las sesiones con fecha válida posterior a hoy.
- El sistema no deberá mostrar los años que no tengan ninguna sesión guardada con fecha
  válida, aunque queden entre dos años mostrados.
- El sistema no deberá crear un grupo de año por sesiones con fecha inválida.
- El sistema deberá ordenar los años mostrados del más reciente al más antiguo.
- Cada año deberá mostrar sus 12 meses en orden cronológico, de enero a diciembre, incluidos
  los meses sin sesiones.
- El sistema deberá agrupar las sesiones por combinación de año y mes según su fecha local,
  de modo que ninguna sesión aparezca en un grupo de otro mes u otro año.
- El sistema deberá agrupar en un mismo mes todas las sesiones de ese mes, aunque sean del
  mismo día.
- El sistema deberá ordenar las sesiones dentro de cada mes con el **orden actual**.
- El sistema deberá mostrar un encabezado de año con el texto “Año” seguido del año, por
  ejemplo “Año 2026”.
- El sistema deberá mostrar, en cada mes con sesiones, un encabezado con el nombre del mes
  con la inicial en mayúscula, el año y el número de sesiones con el formato “Diciembre
  2026 · 3 sesiones”; cuando el recuento sea 1, el formato será “Diciembre 2026 · 1
  sesión”.
- SI un mes no tiene sesiones, ENTONCES el sistema deberá mostrar su encabezado solo con el
  nombre del mes y el año, sin recuento (“Diciembre 2026”), y debajo el aviso “Sin sesiones
  este mes”, sin lista de sesiones.
- El sistema deberá estructurar los encabezados de forma jerárquica: el encabezado
  “Sesiones” de la sección, después el encabezado de año en el nivel inmediatamente
  inferior, y después los encabezados de mes en el nivel inmediatamente inferior al de año.
- Cada encabezado de año deberá estar asociado al conjunto de meses de ese año, y cada
  encabezado de mes deberá estar asociado a su lista de sesiones, de modo que un lector de
  pantalla anuncie el año y el mes al entrar en sus contenidos.
- El recuento de cada mes deberá contar todas las sesiones incluidas en ese mes, también
  las de fecha válida futura.
- El sistema deberá mostrar, después de todos los grupos de año, un grupo final con el
  encabezado “Sesiones sin fecha válida” en el mismo nivel jerárquico que los encabezados
  de año, solo si existe al menos una sesión con fecha inválida.
- El sistema no deberá mostrar recuento en el encabezado “Sesiones sin fecha válida”, de
  forma intencionada: no es un mes ni un año y esas sesiones no suman en ningún recuento.
- El encabezado “Sesiones sin fecha válida” deberá estar asociado a su lista, de modo que
  un lector de pantalla lo anuncie al entrar en ella.
- El sistema deberá ordenar las sesiones de “Sesiones sin fecha válida” de la registrada más
  recientemente a la más antigua, con el desempate final del orden actual.
- Cada sesión del historial deberá mostrar tema, fecha en español y minutos, con los valores
  seguros de RF-1 cuando falten o no sean válidos, y con el mismo formato que la vista
  principal.
- Cada sesión del historial deberá conservar su botón de eliminar, con el mismo nombre
  accesible, la misma confirmación previa y el mismo resultado que en la vista principal.
- El sistema no deberá mostrar en el historial filtros, búsquedas, selectores de año ni
  controles de ordenación.
- El sistema no deberá mostrar en el historial las sesiones con fecha inválida dentro de
  ningún mes.

### RF-4 — Actualización al registrar o eliminar sesiones

Las dos vistas deben reflejar los cambios sin recargar la página y sin perder el contexto
de la persona.

**Criterios de aceptación**

- CUANDO la persona registre una sesión, el sistema deberá añadirla a la vista principal si
  entra entre las 5 primeras según el orden de RF-1, y deberá desplazar fuera de la vista
  principal la que quede en sexto lugar.
- CUANDO la persona registre una sesión con el historial abierto, el sistema deberá
  añadirla a su grupo de mes y año, actualizar el recuento de ese mes, sin cerrar el
  historial.
- CUANDO la persona cierre el historial después de haber registrado sesiones con él
  abierto, el sistema deberá mostrar en la vista principal las 5 sesiones más recientes
  según RF-1, incluidas las registradas mientras el historial estaba abierto.
- SI al registrar una sesión se pasa de 5 sesiones o menos a más de 5, ENTONCES el sistema
  deberá mostrar el botón “Ver todas las sesiones”.
- CUANDO la persona elimine una sesión desde la vista principal o desde el historial, el
  sistema deberá quitarla de ambas vistas.
- CUANDO la persona elimine una sesión con fecha válida, el sistema deberá reducir en uno el
  recuento de su mes.
- CUANDO la persona elimine una sesión con fecha inválida, el sistema no deberá modificar
  el recuento de ningún mes.
- SI al eliminar una sesión el total queda en 5 o menos, ENTONCES el sistema deberá cerrar
  el historial, volver a mostrar la lista de la vista principal y ocultar el botón, según
  RF-2.
- SI al eliminar una sesión el diario se queda sin sesiones, ENTONCES el sistema deberá
  mostrar el estado vacío de la vista principal y no deberá mostrar el botón ni el
  historial.
- MIENTRAS el historial esté abierto, el sistema deberá conservar su estado desplegado y la
  posición de desplazamiento de la página al registrar o eliminar, salvo que el total baje a
  5 o menos (RF-2).
- SI la sesión que tenía el foco desaparece al eliminarla, ENTONCES el sistema deberá mover
  el foco así:
  - en la vista principal, al botón de eliminar de la sesión que ocupa su lugar o, si era la
    última de la lista, al de la sesión anterior; si la lista se queda vacía, al encabezado
    “Sesiones”;
  - en un mes del historial, al botón de eliminar de la sesión siguiente del mismo mes o, si
    no queda ninguna, al encabezado de ese mes, que sigue existiendo aunque el mes se quede
    sin sesiones;
  - en “Sesiones sin fecha válida”, al botón de eliminar de la sesión siguiente del grupo o,
    si no queda ninguna, al encabezado “Sesiones”, porque el grupo deja de mostrarse al
    quedarse vacío (RF-3);
  - si el diario se queda sin sesiones, al encabezado “Sesiones”;
  - si el historial se cierra porque quedan 5 sesiones o menos, al encabezado “Sesiones”.
- El sistema deberá mover el foco a un elemento que siga existiendo después de la
  actualización: nunca a un encabezado, a un botón o a una sesión que haya dejado de
  mostrarse.
- El sistema deberá mantener la confirmación previa antes de eliminar, igual que hoy.

### RF-5 — Datos inválidos o corruptos ya guardados

El historial y la vista principal deben seguir funcionando con datos que no cumplen el
formato esperado, sin modificar ni perder nada.

**Criterios de aceptación**

- SI los datos guardados no se pueden leer, no contienen una lista (por ejemplo, un objeto o
  un texto) o contienen JSON corrupto, ENTONCES el sistema deberá tratar el diario como si no
  tuviera sesiones, mostrar el estado vacío de la vista principal y no deberá borrar ni
  sobrescribir nada.
- SI los datos guardados sí contienen una lista pero con elementos que no son sesiones
  guardadas (`null`, cadenas, números, booleanos o listas), ENTONCES el sistema no deberá
  tratar el diario como vacío: deberá ignorar solo esos elementos en las dos vistas, no
  deberá contarlos para el umbral de “más de 5 sesiones” y no deberá borrarlos de los datos
  guardados.
- El sistema deberá mostrar las sesiones guardadas a las que les falten campos o tengan
  campos con valores inesperados usando los valores seguros, sin modificarlas y sin
  excluirlas de las vistas por ese motivo; en la vista principal solo el límite de 5
  sesiones puede dejarlas fuera (RF-1).
- SI una sesión tiene una fecha inválida según la definición, ENTONCES el sistema no deberá
  incluirla en ningún mes del historial ni usarla para crear un grupo de año.
- El sistema deberá agrupar las sesiones con fecha inválida en el grupo final “Sesiones sin
  fecha válida”, después de todos los grupos de año, para que se puedan revisar y eliminar.
- SI una sesión tiene una fecha válida posterior a hoy, ENTONCES el sistema deberá mostrarla
  en su mes correspondiente, contarla en el recuento de ese mes y usar su año como año
  mostrado, sin ocultarla ni modificarla.
- SI dos sesiones son indistinguibles a la vista (mismo tema, misma fecha y mismos minutos),
  ENTONCES el sistema deberá mostrarlas ambas y, al eliminar una, deberá borrar exactamente
  una sola sesión —la correspondiente al elemento confirmado, identificado por su posición
  en los datos guardados— y conservar la otra.
- El sistema no deberá eliminar más de una sesión por confirmación, ni siquiera cuando
  varias sesiones comparten los mismos valores.
- El sistema no deberá cambiar el formato de los datos guardados para distinguir sesiones
  parecidas.

### RF-6 — Integridad de datos y funciones existentes

Este cambio es de presentación: no altera lo que se guarda ni lo que se calcula.

**Criterios de aceptación**

- El sistema no deberá modificar el lugar ni el formato en que se guardan las sesiones.
- El sistema no deberá crear, migrar ni borrar datos para construir la vista principal o el
  historial: ambas son vistas derivadas que no se guardan.
- El sistema deberá seguir mostrando y calculando igual la racha actual, la mejor racha, la
  tira de 7 días, los minutos de la semana, los días del mes, el mapa de calor y su leyenda.
- El sistema deberá conservar el objetivo diario guardado y su funcionamiento, incluidos los
  avisos cuando no es válido o no se puede guardar.
- El sistema deberá conservar el registro de sesiones tal como funciona hoy: mismas
  validaciones, mismos mensajes de error, mismo orden y mismo reinicio del formulario.
- El sistema deberá conservar la eliminación tal como funciona hoy: misma confirmación,
  borrado de una sola sesión y actualización de todos los totales.
- El sistema no deberá alterar los datos si el historial se abre y se cierra sin eliminar
  nada.

### RF-7 — Historial en móvil y en pantallas estrechas

**Criterios de aceptación**

- El sistema deberá mostrar el historial en una sola columna, sin desbordamiento horizontal
  de la página, en un ancho de 375 px.
- El sistema deberá mantener en anchos menores de 320 px (comprobado a 280 px) el mismo
  comportamiento: una sola columna, sin desbordamiento horizontal de la página, encabezados
  de año y mes completos y sin recortes, y botones de eliminar de 38 × 38 px.
- El sistema deberá mantener el mismo comportamiento en 421 px y en escritorio; por encima
  del corte móvil actual (420 px), los botones de eliminar miden 34 × 34 px, y 38 × 38 px
  solo en móvil. “Mismo comportamiento” se refiere a la disposición en una columna, la
  ausencia de desbordamiento horizontal y los encabezados completos, no al tamaño del botón.
- El sistema deberá mantener los botones de eliminar con el tamaño actual como referencia
  verificable: 34 × 34 px en escritorio y 38 × 38 px en móvil. No se fija un mínimo nuevo.
- El sistema deberá mantener el texto legible al 200 % de zoom, sin desbordamiento
  horizontal y sin recortes en los encabezados.
- En modo de contraste forzado, los encabezados de año y mes, el aviso de mes sin sesiones,
  la separación entre sesiones y el estado desplegado o contraído del botón deberán seguir
  siendo distinguibles, y el foco deberá permanecer visible.

## 6. Requisitos no funcionales

- **Accesibilidad**: foco visible en el botón del historial, en cada botón de eliminar y en
  los encabezados que puedan recibir foco programático tras eliminar (encabezados de año,
  de mes y “Sesiones”); apertura y cierre operables con teclado; estado
  desplegado/contraído anunciado; jerarquía de encabezados coherente (sección, año, mes);
  encabezados de año, de mes y de “Sesiones sin fecha válida” asociados a sus contenidos;
  nombres accesibles que incluyan el tema y la fecha o su ausencia; sin depender del color
  para transmitir información; orden de lectura coherente con el visual.
- **Adaptabilidad**: funcionamiento correcto desde menos de 320 px hasta escritorio, con
  referencia en 375 px. Sin desbordamiento horizontal de la página en ninguna vista.
- **Funcionamiento local**: la funcionalidad debe seguir disponible sin conexión y al abrir el
  diario directamente en el navegador, sin depender de servicios externos.
- **Integridad de datos**: ninguna sesión existente debe perderse, modificarse ni
  duplicarse; los elementos ignorados no se borran; abrir o cerrar el historial no escribe
  nada; los fallos de lectura se tratan como diario vacío sin sobrescribir.
- **Rendimiento**: abrir el historial y actualizarlo al registrar o eliminar debe tardar
  menos de 200 ms con 500 sesiones repartidas en varios años.
- **Idioma**: todos los textos de interfaz y las fechas visibles deben estar en español.
- **Consistencia visual**: la vista principal, el botón del historial y los grupos de año y
  mes deben integrarse con la estética de cuaderno existente (papel, tipografía con serif en
  los títulos, acento mostaza) y con el tratamiento actual de la sección “Sesiones”, que es
  una lista de filas separadas por líneas, no tarjetas independientes. El historial no debe
  introducir un lenguaje visual distinto.
- **Privacidad**: no se deben enviar datos de estudio a ningún servicio externo.
- **Mantenibilidad**: el recorte a 5 sesiones, la ordenación, la validación de fechas y la
  agrupación por año y mes deben ser cálculos deterministas y verificables con pruebas
  automatizadas, sin depender de la fecha del sistema: reciben las sesiones y el día de hoy
  como datos.

## 6.1 — Separación de responsabilidades (lógica pura vs. lectura del almacenamiento)

La lógica de presentación (qué 5 sesiones se ven, el orden, la validez de la fecha, los
valores seguros, los grupos de año y mes y sus recuentos, y la visibilidad del botón del
historial según el umbral de más de 5 sesiones y su cierre al bajar a 5) es pura,
determinista, sin acceso al almacenamiento ni a la fecha del sistema, y recibe
`(sesiones, hoy)` como parámetros.

Los fallos de lectura o escritura del almacenamiento (JSON corrupto, un valor que no es una
lista, excepción al leer o al escribir) pertenecen exclusivamente a la capa de persistencia
y a la interfaz: se traducen a un diario vacío o a un aviso, sin alterar el resultado de la
lógica pura ni los datos guardados.

La interfaz solo pinta el resultado de la lógica y traduce los fallos a mensajes; no
calcula recortes, órdenes, fechas ni recuentos.

## 7. Casos límite

- Ninguna sesión guardada: estado vacío de la vista principal, sin botón ni historial.
- Una sesión: se muestra en la vista principal, sin botón.
- Exactamente 5 sesiones: se muestran las 5, sin botón.
- Exactamente 6 sesiones: se muestran las 5 más recientes y aparece el botón; la sexta solo
  se ve en el historial.
- 6 sesiones con la misma fecha: el desempate por orden de registro decide cuál queda fuera
  de la vista principal; si el orden de registro coincide o falta, decide el orden en que
  están guardadas.
- Sesiones con la misma fecha y el mismo orden de registro (duplicados exactos): ambas se
  muestran, en el orden en que están guardadas, y eliminar una borra solo una.
- Sesiones con fecha inválida mezcladas con válidas: van detrás de las válidas en la vista
  principal; con 6 sesiones, si las 5 últimas son válidas, las inválidas no aparecen en la
  vista principal pero sí en el historial.
- Varias sesiones con fecha inválida: en la vista principal y en “Sesiones sin fecha válida”
  van de la registrada más recientemente a la más antigua, con el desempate por orden en que
  están guardadas.
- Solo existen sesiones con fecha inválida, y son más de 5: el botón aparece igualmente; el
  historial muestra únicamente el grupo “Sesiones sin fecha válida”, sin grupos de año.
- Sesiones solo en un mes de un año: el año muestra sus 12 meses y los otros 11 con el aviso
  “Sin sesiones este mes”.
- Sesiones en los 12 meses de un año: 12 meses con encabezado y recuento.
- Datos de dos años distintos (por ejemplo, 2025 y 2026): primero “Año 2026” con sus 12
  meses y después “Año 2025” con sus 12 meses, sin mezclar sesiones.
- Datos de 2024 y 2026 sin sesiones en 2025: se muestran “Año 2026” y “Año 2024”; 2025 no
  aparece.
- Año con un solo mes: el resto de meses del año aparecen vacíos con su aviso.
- Año bisiesto con una sesión el 29 de febrero.
- Sesión registrada a las 00:30 y sesión registrada a las 23:30 en los días de cambio de
  hora: como la fecha guardada es un texto sin hora, deben quedar en el día, mes y año
  locales en que se registraron, sin desplazarse al día anterior ni al siguiente.
- Sesión con fecha inválida (ausente, con hora, con barras, 30 de febrero, con un solo
  dígito de mes o día, no texto): no entra en ningún mes ni genera año; aparece en “Sesiones
  sin fecha válida” al final.
- Sesión con fecha válida futura guardada manualmente: su año y su mes aparecen en el
  historial y la sesión cuenta en ese mes; si hay sesiones futuras en un año sin sesiones
  hasta hoy, ese año se muestra igualmente.
- Meses posteriores al mes actual del año en curso: aparecen con su aviso “Sin sesiones este
  mes”, salvo que contengan sesiones con fecha válida futura.
- Sesión sin tema: se muestra “Sin tema” y el botón de eliminar se anuncia “Eliminar sesión
  sin tema del {fecha}” o “Eliminar sesión sin tema ni fecha válida”.
- Sesión con minutos ausentes, no numéricos, negativos o cero: se muestra “Sin minutos
  válidos”.
- Datos guardados con elementos que no son sesiones (`null`, cadenas, números): se ignoran
  en las dos vistas y no cuentan para el umbral de 5; por ejemplo, 4 sesiones guardadas y 10
  elementos ignorados no muestran el botón.
- Datos corruptos, ilegibles o que no contienen una lista (JSON inválido, objeto, texto):
  diario vacío, sin botón, sin borrar datos.
- Historial abierto y se registra una sesión: el historial sigue abierto y la sesión aparece
  en su mes con el recuento actualizado; al cerrar, la vista principal muestra las 5 más
  recientes.
- Historial abierto y se elimina una sesión que deja el total en 5: el historial se cierra,
  vuelve la lista de 5 sesiones, el botón desaparece y el foco pasa al encabezado
  “Sesiones”.
- Se elimina la última sesión de un mes: el foco pasa al encabezado de ese mes y el mes
  muestra el aviso “Sin sesiones este mes”.
- Se elimina la última sesión de “Sesiones sin fecha válida”: el grupo deja de mostrarse y
  el foco pasa al encabezado “Sesiones”, que siempre sigue existiendo; si con eso el diario
  se queda con 5 sesiones o menos, además se cierra el historial (RF-2).
- Se elimina la última sesión del diario: estado vacío de la vista principal, foco en el
  encabezado “Sesiones”, sin botón ni historial.
- `Escape` con el foco dentro del historial o en el botón: se cierra el historial y el foco
  vuelve al botón, que ahora dice “Ver todas las sesiones”.
- Se recarga la página con el historial abierto: aparece cerrado.
- Pantalla de 280 px, 320 px, 375 px, 421 px y escritorio amplio; zoom al 200 %; modo de
  contraste forzado.
- Cientos de sesiones repartidas en varios años: el historial se abre y se actualiza en
  menos de 200 ms con 500 sesiones.

## 8. Fuera de alcance

- Cambiar la clave, el formato o el contenido de los datos guardados, incluida cualquier
  migración de datos antiguos o corruptos.
- Editar sesiones (solo se pueden eliminar, como hoy).
- Buscar, filtrar, ordenar o paginar el historial.
- Selector de año, selector de mes o navegación entre periodos.
- Totales o estadísticas nuevas por mes en el historial (minutos del mes, días estudiados del
  mes, gráficos).
- Ocultar los meses sin sesiones o mostrar solo los meses con actividad.
- Mostrar el historial en otra página, ventana, pestaña o diálogo.
- Ver a la vez la lista de 5 sesiones y el historial.
- Recordar entre visitas si el historial estaba abierto.
- Exportar el historial.
- Cambiar la racha, la mejor racha, la tira de 7 días, la semana, el mes, el mapa de calor o
  el objetivo.
- Cambiar el comportamiento actual cuando falla la lectura de los datos guardados y después
  se registra una sesión: esta spec no altera esa situación, que se mantiene como hoy y
  queda fuera de su alcance.
- Sincronización entre pestañas abiertas.
- Animaciones de apertura o cierre.
- Notificaciones o recordatorios.

## 9. Criterios de finalización

- Todos los requisitos funcionales y no funcionales de esta spec están implementados y
  verificados.
- La vista principal muestra como máximo 5 sesiones con el orden definido (válidas primero,
  inválidas después) y el botón aparece solo cuando hay más de 5 sesiones guardadas.
- El historial se abre y se cierra dentro de la misma página, sin ventanas, diálogos, pestañas
  ni archivos nuevos, sustituyendo a la lista de 5 mientras está abierto; el botón alterna
  entre “Ver todas las sesiones” y “Ocultar historial” y el estado se anuncia a las
  tecnologías de asistencia.
- El historial contiene todas las sesiones con fecha válida, con años del más reciente al
  más antiguo (sin años intermedios vacíos) y, en cada año, los 12 meses de enero a diciembre
  con encabezados “Diciembre 2026 · 3 sesiones”, aviso “Sin sesiones este mes” en los meses
  vacíos y el grupo final “Sesiones sin fecha válida”.
- Registrar y eliminar actualizan las dos vistas sin recargar y sin perder el contexto, con
  los recuentos correctos y el foco en un lugar válido; eliminar hasta quedar 5 sesiones o
  menos cierra el historial y oculta el botón.
- Las funcionalidades existentes siguen funcionando igual: registrar, eliminar, racha, mejor
  racha, tira de 7 días, minutos de la semana, días del mes, mapa de calor y objetivo.
- Se ha comprobado que las sesiones guardadas no se modifican al abrir o cerrar el historial
  y que los elementos ignorados siguen en los datos.
- La sección se comporta correctamente en 375 px, en anchos menores de 320 px, en 421 px y en
  escritorio, sin desbordamiento horizontal de la página, con botones de eliminar de
  34 × 34 px por encima de 420 px y 38 × 38 px en móvil, y es operable con teclado, ratón y
  pantalla táctil.
- Al 200 % de zoom la sección sigue siendo legible, sin desbordamiento horizontal ni recortes
  en los encabezados; en modo de contraste forzado los encabezados, el aviso de mes sin
  sesiones, la separación entre sesiones, el estado del botón y el foco siguen siendo
  distinguibles.
- Abrir y actualizar el historial tarda menos de 200 ms con 500 sesiones repartidas en
  varios años.
- No hay errores ni advertencias en la consola del navegador.
- Las pruebas automatizadas pasan con `node --test` y no queda ninguna en rojo. Deben cubrir,
  como mínimo:
  - recorte a 5 sesiones con 0, 1, 5, 6 y muchas sesiones;
  - orden de la vista principal: fecha descendente, desempate por orden de registro y
    desempate final por orden guardado, con orden de registro ausente, repetido y no
    numérico;
  - sesiones con fecha inválida: no generan mes ni año, van al grupo final, se ordenan por
    registro y compiten detrás de las válidas en la vista principal;
  - validación de fechas: formato exacto de 10 caracteres, con hora, con barras, 30 de
    febrero, 29 de febrero de año bisiesto y fecha futura válida;
  - agrupación por año y mes, años del más reciente al más antiguo, años intermedios sin
    sesiones, meses vacíos y recuentos con singular y plural;
  - valores seguros: tema vacío, minutos ausentes, no numéricos, cero y negativos;
  - datos corruptos: JSON inválido, valor que no es lista, elementos que no son sesiones
    mezclados con sesiones, y umbral de 5 ignorando esos elementos;
  - estado del botón y del historial: aparece con más de 5, desaparece con 5 o menos, no se
    abre vacío y se cierra al bajar a 5;
  - grupo “Sesiones sin fecha válida”: ausente si no hay sesiones con fecha inválida,
    presente si las hay y ausente cuando se quedan sin ninguna, de modo que tras eliminarlo
    entero no queda ningún grupo vacío;
  - eliminación de una sola sesión cuando dos sesiones son indistinguibles.
- No queda ninguna duda abierta antes de implementar.

## 10. Dudas abiertas

Ninguna. Las dudas de las revisiones anteriores quedan resueltas:

- Los meses sin sesiones muestran solo nombre y año (“Diciembre 2026”) y debajo “Sin
  sesiones este mes”.
- Solo se muestran los años con al menos una sesión con fecha válida; los años intermedios
  sin sesiones no aparecen.
- Las sesiones con fecha inválida compiten en el recorte de las últimas 5, van detrás de las
  válidas y se ordenan entre ellas por registro, con desempate estable por el orden guardado.
  Se muestran con “Sin fecha válida” y un nombre accesible coherente en el botón de eliminar.
- Los botones de eliminar mantienen su tamaño actual como referencia: 34 × 34 px en
  escritorio y 38 × 38 px en móvil; no se fija un mínimo nuevo.
- Abrir el historial oculta la lista de 5 sesiones y el botón pasa a “Ocultar historial”;
  cerrarlo restaura la lista de 5 y el texto “Ver todas las sesiones”.
- El botón solo aparece con más de 5 sesiones; si con el historial abierto se eliminan
  sesiones hasta quedar 5 o menos, el historial se cierra, vuelve la vista principal, el
  botón se oculta y el foco pasa al encabezado “Sesiones”.
