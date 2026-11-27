-- ============================================================
-- RESTAURAR Supabase a su estado original
-- ============================================================

-- Eliminar el módulo 4 viejo
DELETE FROM modulos WHERE id = 'mod_4';

-- Insertar el módulo 4 ORIGINAL con 4 apartados y 4 preguntas
INSERT INTO modulos (id, numero, titulo, descripcion, icono, color, pantallas, preguntas)
VALUES (
  'mod_4',
  4,
  'La seguridad es responsabilidad de todos',
  'Reconoce el papel de cada actor en el SG-SST: gerencia, SST, líderes y colaboradores.',
  '👷',
  '#E65100',
  '[
    {"titulo": "Gerencia", "contenido": "La gerencia es responsable de <strong>garantizar la implementación, los recursos y la mejora continua</strong> del SG-SST. Sus compromisos incluyen: definir la política, asignar presupuesto, designar el responsable SST y participar activamente en la revisión del sistema.", "icono": "🏛️"},
    {"titulo": "Profesional SST", "contenido": "El profesional de SST <strong>planea, ejecuta, evalúa y mejora</strong> el sistema. Es responsable de coordinar la capacitación, liderar la identificación de peligros, investigar eventos y asegurar el cumplimiento normativo.", "icono": "🔬"},
    {"titulo": "Líderes de área", "contenido": "Los líderes de área deben: <ul class=\"screen-list\"><li>Velar por el cumplimiento de las normas de seguridad</li><li>Promover el uso adecuado de EPP en su equipo</li><li>Reportar oportunamente las condiciones inseguras</li><li>Facilitar la participación de su equipo en SST</li></ul>", "icono": "👔"},
    {"titulo": "Colaboradores y participación", "contenido": "Todos los colaboradores deben: <ul class=\"screen-list\"><li>Cumplir las normas y procedimientos de seguridad</li><li>Usar correctamente los EPP asignados</li><li>Reportar accidentes, incidentes y condiciones inseguras</li><li>Participar en la identificación de peligros</li><li>Proponer mejoras para el SG-SST</li></ul>", "icono": "👥"}
  ]',
  '[
    {"id": "p4_1", "texto": "Si usted identifica una condición insegura en su área, ¿qué debe hacer?", "opciones": ["Esperar a que solo la gerencia la resuelva", "Reportarla por el canal definido a quien corresponde", "Comunicársela únicamente a la ARL", "No hacer nada si no le parece grave"], "correcta": 1, "retroalimentacion": "El reporte oportuno por el canal correcto es parte fundamental de la prevención."},
    {"id": "p4_2", "texto": "¿La identificación de peligros corresponde únicamente al área de SST?", "opciones": ["Sí, solo SST tiene esa responsabilidad", "No, requiere la participación de todos los trabajadores", "Solo le corresponde a los visitantes externos", "Solo al COPASST en sus reuniones mensuales"], "correcta": 1, "retroalimentacion": "La participación de los trabajadores es esencial para una identificación de peligros completa y oportuna."},
    {"id": "p4_3", "texto": "¿Cuál es la responsabilidad principal de los líderes de área en SST?", "opciones": ["Realizar exámenes médicos al personal", "Velar por el cumplimiento de normas y promover el uso de EPP", "Diseñar la política institucional de SST", "Investigar los accidentes de otras áreas"], "correcta": 1, "retroalimentacion": "Los líderes velan por las normas de su equipo, promueven EPP y reportan condiciones inseguras."},
    {"id": "p4_4", "texto": "¿Qué debe hacer el profesional SST ante un evento de accidente?", "opciones": ["Esperar el informe de la ARL antes de actuar", "Liderar la investigación e implementar acciones correctivas", "Despedir al trabajador accidentado", "Ocultar el evento para no afectar las estadísticas"], "correcta": 1, "retroalimentacion": "El profesional SST coordina la investigación del evento y propone acciones para evitar su recurrencia."}
  ]'
);

-- Resultado esperado: 1 row affected

-- Verificar que quedó bien
SELECT id, numero, titulo, json_array_length(pantallas) as apartados, json_array_length(preguntas) as preguntas
FROM modulos
WHERE id = 'mod_4';
