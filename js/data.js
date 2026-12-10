/* Nestout — datos de ejemplo.
   Todo lo que está aquí es de DEMOSTRACIÓN. Cuando conectes una base de datos
   (Supabase, Firebase, etc.) estos arreglos se reemplazan por datos reales. */
window.NESTOUT_DATA = {
  escuelas: [
    'UNAM FES Cuautitlán', 'UNAM FES Acatlán', 'UNAM Ciudad Universitaria',
    'IPN Zacatenco', 'UAEMéx', 'TESCI Cuautitlán Izcalli', 'UTTEC Tecámac',
    'UVM', 'UNITEC', 'CCH Naucalpan', 'CCH Azcapotzalco', 'CONALEP',
    'Preparatoria Oficial (EPO)', 'Otra'
  ],

  cuartos: [
    { id: 'c1', titulo: 'Cuarto amueblado con baño compartido', zona: 'Cuautitlán Izcalli', escuela: 'UNAM FES Cuautitlán', minutos: 10, precio: 3200, tipo: 'privado', amueblado: true, sinAval: true, servicios: ['Internet', 'Agua', 'Luz'], verificado: true, reglas: 'Sin fiestas entre semana. Visitas hasta las 10 pm.', hue: 225,
      resenas: [{ autor: 'Estudiante de Ingeniería', escuela: 'UNAM FES Cuautitlán', estrellas: 5, texto: 'El casero sí regresa el depósito y hay agua todo el día.' }] },
    { id: 'c2', titulo: 'Cuarto en casa de estudiantes', zona: 'Cuautitlán', escuela: 'UNAM FES Cuautitlán', minutos: 15, precio: 2600, tipo: 'compartido', amueblado: true, sinAval: true, servicios: ['Internet', 'Agua', 'Gas'], verificado: true, reglas: 'Cocina compartida, limpieza por turnos.', hue: 45,
      resenas: [{ autor: 'Estudiante de Contaduría', escuela: 'UNAM FES Cuautitlán', estrellas: 4, texto: 'Buen ambiente, solo el internet se alenta en la noche.' }] },
    { id: 'c3', titulo: 'Departamento pequeño para 2', zona: 'Naucalpan', escuela: 'UNAM FES Acatlán', minutos: 12, precio: 5400, tipo: 'depa', amueblado: false, sinAval: false, servicios: ['Agua'], verificado: true, reglas: 'Contrato de 6 meses mínimo.', hue: 160, resenas: [] },
    { id: 'c4', titulo: 'Cuarto con entrada independiente', zona: 'Tecámac', escuela: 'UTTEC Tecámac', minutos: 8, precio: 2300, tipo: 'privado', amueblado: false, sinAval: true, servicios: ['Agua', 'Luz'], verificado: false, reglas: 'Ideal para una persona.', hue: 15,
      resenas: [{ autor: 'Estudiante de TSU', escuela: 'UTTEC Tecámac', estrellas: 4, texto: 'Tranquilo y cerca. Hay que llevar tus muebles.' }] },
    { id: 'c5', titulo: 'Cuarto amueblado solo mujeres', zona: 'Lindavista', escuela: 'IPN Zacatenco', minutos: 18, precio: 3900, tipo: 'privado', amueblado: true, sinAval: true, servicios: ['Internet', 'Agua', 'Luz', 'Gas'], verificado: true, reglas: 'Solo mujeres. Sin mascotas.', hue: 300,
      resenas: [{ autor: 'Estudiante de Medicina', escuela: 'IPN Zacatenco', estrellas: 5, texto: 'Muy segura la zona y la dueña es muy atenta.' }] },
    { id: 'c6', titulo: 'Cuarto compartido económico', zona: 'Izcalli centro', escuela: 'TESCI Cuautitlán Izcalli', minutos: 7, precio: 1900, tipo: 'compartido', amueblado: true, sinAval: true, servicios: ['Agua', 'Luz'], verificado: true, reglas: 'Se comparte con otra persona.', hue: 95, resenas: [] },
    { id: 'c7', titulo: 'Estudio con cocineta', zona: 'Coyoacán', escuela: 'UNAM Ciudad Universitaria', minutos: 20, precio: 6800, tipo: 'depa', amueblado: true, sinAval: false, servicios: ['Internet', 'Agua', 'Luz', 'Gas'], verificado: true, reglas: 'Se pide póliza jurídica o aval.', hue: 260,
      resenas: [{ autor: 'Recién egresado de Arquitectura', escuela: 'UNAM Ciudad Universitaria', estrellas: 4, texto: 'Caro pero todo funciona. Pide revisar el boiler antes de firmar.' }] },
    { id: 'c8', titulo: 'Cuarto cerca de Acatlán con patio', zona: 'Naucalpan', escuela: 'UNAM FES Acatlán', minutos: 9, precio: 2900, tipo: 'privado', amueblado: false, sinAval: true, servicios: ['Internet', 'Agua'], verificado: true, reglas: 'Se permite una mascota pequeña.', hue: 190, resenas: [] }
  ],

  roomies: [
    { id: 'r1', nombre: 'Andrea', edad: 20, escuela: 'UNAM FES Cuautitlán', carrera: 'Química', presupuesto: 2800, horario: 'mañana', limpieza: 3, fiestas: 0, mascotas: 'me gustan', fuma: false, busca: 'Roomie para buscar depa juntas', bio: 'Madrugo, cocino mucho y me gusta el orden.' },
    { id: 'r2', nombre: 'Luis', edad: 21, escuela: 'UNAM FES Acatlán', carrera: 'Comunicación', presupuesto: 3200, horario: 'noche', limpieza: 2, fiestas: 1, mascotas: 'tengo', fuma: false, busca: 'Tengo depa, busco a una persona', bio: 'Tengo un gato tranquilo. Trabajo de medio tiempo por las tardes.' },
    { id: 'r3', nombre: 'Fer', edad: 19, escuela: 'TESCI Cuautitlán Izcalli', carrera: 'Sistemas', presupuesto: 2200, horario: 'tarde', limpieza: 2, fiestas: 1, mascotas: 'no', fuma: false, busca: 'Busco cuarto compartido', bio: 'Gamer, tranquilo, uso audífonos siempre.' },
    { id: 'r4', nombre: 'Diego', edad: 22, escuela: 'IPN Zacatenco', carrera: 'Ingeniería Eléctrica', presupuesto: 3800, horario: 'mañana', limpieza: 3, fiestas: 0, mascotas: 'no', fuma: false, busca: 'Roomie para depa de 2', bio: 'Voy al gym temprano, casi no paro en casa.' },
    { id: 'r5', nombre: 'Majo', edad: 20, escuela: 'UNAM FES Cuautitlán', carrera: 'Veterinaria', presupuesto: 3000, horario: 'tarde', limpieza: 2, fiestas: 2, mascotas: 'tengo', fuma: false, busca: 'Busco depa pet friendly', bio: 'Tengo una perrita y me encanta organizar reuniones chicas.' },
    { id: 'r6', nombre: 'Iván', edad: 23, escuela: 'UTTEC Tecámac', carrera: 'Mecatrónica', presupuesto: 2400, horario: 'noche', limpieza: 1, fiestas: 2, mascotas: 'me gustan', fuma: true, busca: 'Busco cuarto cerca de la UTTEC', bio: 'Relajado, trabajo los fines de semana.' }
  ],

  muebles: [
    { id: 'm1', titulo: 'Escritorio de madera', precio: 650, estado: 'Buen estado', categoria: 'Estudio', vendedor: 'Estudiante · FES Cuautitlán', tipoVendedor: 'estudiante' },
    { id: 'm2', titulo: 'Colchón individual nuevo', precio: 2400, estado: 'Nuevo', categoria: 'Recámara', vendedor: 'Tienda aliada', tipoVendedor: 'aliado' },
    { id: 'm3', titulo: 'Silla de escritorio', precio: 450, estado: 'Como nuevo', categoria: 'Estudio', vendedor: 'Estudiante · FES Acatlán', tipoVendedor: 'estudiante' },
    { id: 'm4', titulo: 'Librero de 4 niveles', precio: 380, estado: 'Buen estado', categoria: 'Estudio', vendedor: 'Recién egresada · UVM', tipoVendedor: 'estudiante' },
    { id: 'm5', titulo: 'Microondas', precio: 700, estado: 'Buen estado', categoria: 'Cocina', vendedor: 'Estudiante · IPN Zacatenco', tipoVendedor: 'estudiante' },
    { id: 'm6', titulo: 'Base de cama individual', precio: 900, estado: 'Buen estado', categoria: 'Recámara', vendedor: 'Estudiante · TESCI', tipoVendedor: 'estudiante' },
    { id: 'm7', titulo: 'Kit básico de cocina (ollas, sartén, cubiertos)', precio: 850, estado: 'Nuevo', categoria: 'Cocina', vendedor: 'Tienda aliada', tipoVendedor: 'aliado' },
    { id: 'm8', titulo: 'Lámpara de escritorio LED', precio: 180, estado: 'Como nuevo', categoria: 'Estudio', vendedor: 'Estudiante · UTTEC', tipoVendedor: 'estudiante' }
  ],

  posts: [
    { id: 'p1', autor: 'Majo R.', escuela: 'UNAM FES Cuautitlán', tag: 'Presupuesto', titulo: 'Mi primer mes viviendo sola: en qué se me fue el dinero', texto: 'Lo que más me sorprendió fue el gas y la comida. Les recomiendo hacer súper una vez por semana y cocinar para 3 días. Y aparten algo para el depósito, casi siempre piden un mes extra.', likes: 24, comentarios: [{ autor: 'Fer G.', texto: 'Lo del depósito nadie te lo dice, gracias.' }] },
    { id: 'p2', autor: 'Luis P.', escuela: 'UNAM FES Acatlán', tag: 'Roomies', titulo: 'Las 5 reglas que pusimos antes de mudarnos juntos', texto: '1) Quién paga qué servicio. 2) Turnos de limpieza. 3) Visitas y horarios. 4) Qué se comparte de la comida. 5) Qué pasa si alguien se va antes. Escríbanlo y fírmenlo, aunque sean amigos.', likes: 31, comentarios: [] },
    { id: 'p3', autor: 'Diego S.', escuela: 'IPN Zacatenco', tag: 'Muebles', titulo: 'Cómo amueblé mi cuarto casi gratis', texto: 'En diciembre y julio muchos se gradúan y venden todo barato. Escritorio, silla y librero me salieron en menos de mil pesos.', likes: 18, comentarios: [{ autor: 'Andrea M.', texto: '¿Cómo le hiciste con el flete?' }] },
    { id: 'p4', autor: 'Andrea M.', escuela: 'UNAM FES Cuautitlán', tag: 'Caseros', titulo: 'Qué revisar antes de firmar un contrato', texto: 'Presión del agua, que el boiler funcione, señal de celular dentro del cuarto, y pregunta cuánto se paga de luz en promedio. Toma fotos de todo el primer día.', likes: 42, comentarios: [] },
    { id: 'p5', autor: 'Fer G.', escuela: 'TESCI Cuautitlán Izcalli', tag: 'Admisión', titulo: 'Cómo me preparé para el examen de admisión', texto: 'Hice una guía por semana y un examen de práctica cada domingo. Lo que más me ayudó fue repasar los temas que fallaba, no los que ya sabía.', likes: 15, comentarios: [] }
  ],

  checklist: [
    { grupo: 'Antes de buscar', items: [
      { id: 'k1', t: 'Calcular cuánto puedo pagar de renta al mes' },
      { id: 'k2', t: 'Ahorrar para depósito y primer mes (casi siempre son 2 rentas)' },
      { id: 'k3', t: 'Decidir si voy solo o con roomie' },
      { id: 'k4', t: 'Tener a la mano INE o credencial, comprobante de estudios y de ingresos' }
    ]},
    { grupo: 'Al visitar el cuarto', items: [
      { id: 'k5', t: 'Revisar presión del agua, boiler y luz' },
      { id: 'k6', t: 'Checar señal de celular e internet' },
      { id: 'k7', t: 'Hacer el recorrido de la casa a la escuela en hora pico' },
      { id: 'k8', t: 'Leer las reseñas de otros estudiantes' }
    ]},
    { grupo: 'Al firmar', items: [
      { id: 'k9', t: 'Leer el contrato completo y pedir copia' },
      { id: 'k10', t: 'Acordar por escrito cómo se regresa el depósito' },
      { id: 'k11', t: 'Tomar fotos de todo el primer día' },
      { id: 'k12', t: 'Si piden aval y no tienes, preguntar por póliza jurídica' }
    ]},
    { grupo: 'Primer mes', items: [
      { id: 'k13', t: 'Poner reglas de convivencia con los roomies' },
      { id: 'k14', t: 'Apuntar todos los gastos del mes' },
      { id: 'k15', t: 'Conseguir los muebles básicos: cama, escritorio, silla' }
    ]}
  ]
};
