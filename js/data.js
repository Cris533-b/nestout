/* Nestout — listas fijas del sitio (escuelas y checklist).
   Cuartos, roomies, muebles y publicaciones viven en Supabase. */
window.NESTOUT_DATA = {
  escuelas: [
    'UNAM FES Cuautitlán', 'UNAM FES Acatlán', 'UNAM Ciudad Universitaria',
    'IPN Zacatenco', 'UAEMéx', 'TESCI Cuautitlán Izcalli', 'UTTEC Tecámac',
    'UVM', 'UNITEC', 'CCH Naucalpan', 'CCH Azcapotzalco', 'CONALEP',
    'Preparatoria Oficial (EPO)', 'Otra'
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
