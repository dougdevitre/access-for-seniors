/**
 * Spanish text for needs, contacts and programs, keyed by id.
 * Phone numbers, URLs and official program names are NOT translated: they come
 * from contacts.ts and programs.ts, so the fact ledger still covers them.
 * data-integrity.test.ts checks that every id has a translation with the same
 * number of steps and items as the English.
 *
 * SPANISH_REVIEWED stays false until a qualified translator reviews this file
 * and src/i18n/strings.ts. While false, Spanish pages show a notice saying so.
 */

import type { NeedId } from "./needs";

export const SPANISH_REVIEWED = false;

export const NEEDS_ES: Record<NeedId, { label: string; hint: string }> = {
  food: { label: "Comida", hint: "Comidas en casa, comidas en grupo o ayuda para comprar alimentos" },
  rides: { label: "Transporte", hint: "Ir a citas médicas, a la tienda o a hacer mandados" },
  medicare: { label: "Preguntas sobre Medicare", hint: "Inscribirse, elegir un plan o entender una factura" },
  medicine: { label: "Pagar las medicinas", hint: "Ayuda con el costo de los medicamentos recetados" },
  home: { label: "Ayuda en casa", hint: "Vivir en casa de forma segura e independiente, o cuidado a largo plazo" },
  caregiver: { label: "Apoyo para un cuidador familiar", hint: "Un descanso, capacitación o alguien con quien hablar" },
  bills: { label: "Servicios públicos o vivienda", hint: "Facturas de calefacción y aire, reparaciones en casa o vivienda asequible" },
  safety: { label: "Abuso, descuido o estafas", hint: "Le preocupa que alguien sufra daño, abusen de su confianza o lo estafen" },
  "care-facility": { label: "Problemas con el cuidado en un centro", hint: "Un problema en un centro de enfermería o una residencia asistida" },
  connection: { label: "Compañía y actividades", hint: "Actividades, clases y tiempo con otras personas" },
  planning: { label: "Planificar el futuro", hint: "Elegir quién decide por usted, directivas anticipadas y preguntas legales" },
};

export interface ContactText {
  label: string;
  hours?: string;
  note?: string;
}

/** Keys are Contact.id values from contacts.ts. */
export const CONTACTS_ES: Record<string, ContactText> = {
  "emergency-911": { label: "Llame al 911", note: "Si alguien está en peligro, herido o tiene una emergencia médica." },
  "crisis-988-call": {
    label: "Llame o envíe un texto al 988 (Línea 988 de Prevención del Suicidio y Crisis)",
    hours: "las 24 horas, los 7 días de la semana",
    note: "Gratis y confidencial. Para español, llame al 988 y marque 2.",
  },
  "crisis-988-spanish-text": { label: "En español: envíe AYUDA al 988", note: "Envíe la palabra AYUDA al 988 para recibir apoyo en crisis en español." },
  "crisis-988-web": { label: "Sitio web de la Línea 988" },
  "eldercare-locator-phone": {
    label: "Llame al Eldercare Locator",
    hours: "lunes a viernes, 8am–9pm ET (hora del Este)",
    note: "Un servicio nacional gratuito que le conecta con ayuda local para personas mayores.",
  },
  "advance-care-planning-web": { label: "La misma guía en inglés" },
  "advance-care-planning-web-es": { label: "Guía de planificación anticipada de la atención médica del Instituto Nacional sobre el Envejecimiento (en español)" },
  "eldercare-locator-web": { label: "Sitio web del Eldercare Locator" },
  "mo-senior-resource-line": {
    label: "Llame a la Línea de Recursos para Personas Mayores de Missouri",
    note: "Cuando se lo pidan, marque el código postal donde se necesita la ayuda. La llamada pasa a la Agencia del Área sobre el Envejecimiento (Area Agency on Aging) de esa zona.",
  },
  "elder-fraud-hotline": {
    label: "Llame a la Línea Nacional contra el Fraude a Personas Mayores (National Elder Fraud Hotline)",
    hours: "lunes a viernes, 10am–6pm ET (hora del Este)",
    note: "Gratis, del Departamento de Justicia de EE. UU., para fraudes contra personas de 60 años o más. Un encargado de casos le ayuda a denunciarlo y a encontrar ayuda.",
  },
  "domestic-violence-hotline": {
    label: "Llame a la Línea Nacional contra la Violencia Doméstica",
    note: "O envíe START por texto al 88788. También ayudan en español.",
  },
  "report-fraud-ftc": { label: "Denuncie una estafa ante la Comisión Federal de Comercio (FTC)" },
  "report-fraud-ic3": { label: "Denuncie una estafa por internet ante el FBI" },
  "medicare-savings-web": { label: "Programas de Ahorros de Medicare en Medicare.gov" },
  "energy-assistance-referral": {
    label: "Llame a la línea nacional de referencias para ayuda con la energía (National Energy Assistance Referral)",
    hours: "lunes a viernes, 9am–7pm ET (hora del Este)",
    note: "Una línea gratuita que le dice dónde y cómo solicitar ayuda con la energía.",
  },
  "dial-211": { label: "Marque 211 (para la zona desde donde llama)", note: "Ayuda gratuita con comida, vivienda, luz y más." },
  "senior-medicare-patrol": { label: "Llame a la Senior Medicare Patrol (SMP)", note: "Ayuda gratuita con fraude, errores y estafas de Medicare." },
  "ship-web": { label: "Encuentre el Programa Estatal de Asistencia sobre Seguros de Salud (SHIP)" },
  "meals-on-wheels-web": { label: "Meals on Wheels America" },
  "medicaid-web": { label: "Busque la oficina de Medicaid del estado" },
  "medicare-web": { label: "Medicare.gov" },
  "arch-respite-web": { label: "ARCH National Respite Network (red nacional de relevo)" },
  "family-caregiver-alliance-web": { label: "Family Caregiver Alliance (alianza de cuidadores familiares)" },
  "mo-adult-abuse-hotline": {
    label: "Línea de Missouri para denunciar abuso y descuido de adultos",
    hours: "todos los días, 7am–8pm CT (hora del Centro)",
    note: "En una emergencia, llame al 911.",
  },
  "mo-adult-abuse-online": { label: "Denuncie en línea (Missouri)", note: "Abierto día y noche, pero el personal lee las denuncias solo de 7am a 8pm CT." },
  "mo-ship-phone": { label: "Llame a Missouri SHIP", note: "Asesoría gratuita sobre Medicare en Missouri." },
  "mo-ship-web": { label: "Sitio web de Missouri SHIP" },
  "mo-dhss-web": { label: "División de Servicios para Personas Mayores y con Discapacidad de Missouri" },
  "mo-rx-web": { label: "Preguntas y respuestas sobre MoRx" },
};

export interface ProgramText {
  name: string;
  summary: string;
  whoItsFor: string;
  howToStart: string[];
  haveReady?: string[];
  sourceLabel?: string;
}

const BASIC = ["El código postal o la ciudad donde se necesita la ayuda", "Una descripción corta de la ayuda que se necesita"];
const INCOME = [
  "Comprobante de ingresos (carta del Seguro Social, estado de cuenta de pensión)",
  "Estados de cuenta bancarios recientes",
  "Identificación con foto y número de Seguro Social",
];
const IN_DANGER = "Si hay peligro ahora mismo, llame al 911.";

/** Keys are Program.id values from programs.ts. */
export const PROGRAMS_ES: Record<string, ProgramText> = {
  "eldercare-locator": {
    name: "Encuentre la Agencia del Área sobre el Envejecimiento",
    summary:
      "Cada zona del país tiene una Agencia del Área sobre el Envejecimiento (en inglés, Area Agency on Aging). Es el centro local para comidas, transporte, ayuda en casa, apoyo para cuidadores y asesoría sobre beneficios. El Eldercare Locator, que es gratuito, le conecta con la que corresponde.",
    whoItsFor: "Personas mayores, sus familias y cuidadores. La mayoría de los servicios son para personas de 60 años o más.",
    howToStart: [
      "Llame al Eldercare Locator, o busque en su sitio web (en inglés) la ciudad y el estado donde se necesita la ayuda.",
      "Pida la Agencia del Área sobre el Envejecimiento que atiende esa dirección.",
      "Explique qué ayuda se necesita. Pueden revisar varios programas a la vez.",
    ],
    haveReady: BASIC,
  },
  "home-delivered-meals": {
    name: "Comidas entregadas en casa",
    summary: "Comidas saludables llevadas hasta la puerta, muchas veces con una visita amable de la persona que las entrega.",
    whoItsFor: "Normalmente para personas de 60 años o más a quienes les cuesta salir de casa o cocinar.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pregunte por comidas en casa.",
      "O busque un programa local en el sitio web de Meals on Wheels America.",
      "Pregunte por una visita a domicilio o una evaluación por teléfono para empezar.",
    ],
    haveReady: [...BASIC, "Cualquier dieta especial (por ejemplo, baja en sal o para diabetes)"],
  },
  "congregate-meals": {
    name: "Comidas gratis o de bajo costo en grupo",
    summary: "Comidas que se sirven en centros para personas mayores y otros lugares de la comunidad. Una buena forma de comer bien y ver a otras personas.",
    whoItsFor: "Normalmente para personas de 60 años o más. Muchos lugares piden una donación voluntaria en vez de un pago.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pregunte por los lugares de comida.",
      "Pregunte si hay que reservar.",
    ],
    haveReady: BASIC,
  },
  snap: {
    name: "Ayuda para comprar alimentos",
    summary: "Dinero mensual en una tarjeta para comprar alimentos. Algunos estados tienen una solicitud más sencilla para personas mayores.",
    whoItsFor:
      "Personas con ingresos limitados. Si alguien en el hogar tiene 60 años o más, se permiten más ahorros. Algunos gastos médicos que paga también pueden bajar el ingreso que se cuenta. Las reglas cambian según el estado.",
    howToStart: [
      "Llame al Eldercare Locator o marque 211, y pregunte cómo solicitar SNAP.",
      "Pregunte si hay una solicitud más sencilla para personas mayores.",
    ],
    haveReady: [...INCOME, "Recibos de los gastos médicos de la persona mayor que el seguro no paga"],
  },
  csfp: {
    name: "Caja mensual de alimentos",
    summary: "Un paquete mensual gratuito de alimentos saludables, normalmente para personas de 60 años o más con ingresos limitados.",
    whoItsFor: "Normalmente para personas de 60 años o más con ingresos limitados.",
    howToStart: ["Llame al Eldercare Locator o marque 211, y pregunte dónde se ofrece el CSFP."],
    haveReady: INCOME,
  },
  "farmers-market": {
    name: "Cupones para mercados de agricultores",
    summary: "Cupones para comprar frutas y verduras frescas en mercados de agricultores locales.",
    whoItsFor: "Personas mayores con ingresos limitados, donde se ofrece el programa.",
    howToStart: ["Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pregunte si el programa funciona esta temporada."],
    haveReady: INCOME,
  },
  "oaa-transportation": {
    name: "Transporte de los servicios locales para personas mayores",
    summary:
      "Muchas Agencias del Área sobre el Envejecimiento organizan viajes a citas médicas, lugares de comida y mandados, a veces con conductores voluntarios.",
    whoItsFor: "Normalmente para personas de 60 años o más. Lo que se ofrece cambia según la zona.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pregunte por transporte.",
      "Pregunte con cuánta anticipación hay que reservar y si puede ir un acompañante.",
    ],
    haveReady: [...BASIC, "Fechas y direcciones de las próximas citas", "Si hace falta espacio para una silla de ruedas o andadera"],
  },
  "medicaid-nemt": {
    name: "Transporte de Medicaid a citas médicas",
    summary: "Medicaid puede cubrir el transporte a citas médicas cubiertas cuando la persona no tiene otra forma de llegar.",
    whoItsFor: "Personas que tienen Medicaid.",
    howToStart: [
      "Llame al número que aparece en la tarjeta de Medicaid o del plan de salud.",
      "Pregunte cómo programar un viaje y con cuánta anticipación llamar.",
    ],
    haveReady: ["Tarjeta de Medicaid", "Fecha, hora y dirección de la cita"],
  },
  ship: {
    name: "Asesoría gratuita e imparcial sobre Medicare",
    summary: "Consejeros capacitados ayudan sin costo con opciones de Medicare, facturas y planes de medicamentos. No venden seguros.",
    whoItsFor: "Cualquier persona que tenga Medicare o esté por tenerlo, y sus familias.",
    howToStart: ["En shiphelp.org, busque el SHIP del estado donde se necesita la ayuda.", "Pida una cita por teléfono o en persona."],
    haveReady: ["Tarjeta de Medicare", "Lista de medicinas actuales y sus dosis", "Cartas del plan o facturas sobre las que tenga preguntas"],
  },
  "medicare-basics": {
    name: "Fechas para inscribirse en Medicare y lo básico",
    summary:
      "Medicare tiene fechas fijas para inscribirse o cambiar de plan. Si se pasa la fecha, puede haber una multa por inscripción tardía. El Período de Inscripción Inicial dura 7 meses, alrededor de cuando cumple 65 años. La Inscripción Abierta, del 15 de octubre al 7 de diciembre, es para cambiar de plan Medicare Advantage o de la Parte D. Del 1 de enero al 31 de marzo es la Inscripción General. En esas fechas, quien tiene un plan Medicare Advantage también puede hacer un cambio.",
    whoItsFor: "Personas de 65 años o más, y algunas personas más jóvenes con discapacidades.",
    howToStart: [
      "Revise las fechas y los costos de este año en medicare.gov.",
      "Hable con un consejero gratuito de SHIP antes de hacer cambios.",
    ],
    haveReady: ["Fecha de nacimiento", "Información de su seguro actual (incluido el del trabajo)"],
  },
  "extra-help": {
    name: "Pague menos por sus medicinas con Medicare",
    summary: "Ayuda a pagar las primas, los deducibles y los copagos del plan de medicamentos de Medicare. En español se llama Ayuda Adicional.",
    whoItsFor: "Personas con Medicare que tienen ingresos y ahorros limitados.",
    howToStart: [
      "Pida a un consejero gratuito de SHIP que revise si podría calificar y que le ayude a solicitarlo.",
      "Las personas que tienen Medicare y Medicaid a menudo reciben Ayuda Adicional automáticamente.",
    ],
    haveReady: [...INCOME, "Tarjeta de Medicare"],
  },
  "rx-assistance": {
    name: "Ayuda del estado y de los fabricantes con el costo de las medicinas",
    summary:
      "Algunos estados tienen sus propios programas para el costo de los medicamentos, y muchos fabricantes ofrecen medicinas gratis o a bajo costo a quienes califican.",
    whoItsFor: "Las reglas cambian según el estado y el fabricante. Muchos programas son para personas con ingresos limitados.",
    howToStart: [
      "Pregunte a un consejero de SHIP qué programas tiene el estado.",
      "Pregunte al médico o al farmacéutico por el programa de ayuda del fabricante del medicamento.",
    ],
    haveReady: ["Lista de medicinas actuales y sus dosis", ...INCOME],
  },
  "in-home-services": {
    name: "Ayuda en casa de los servicios locales para personas mayores",
    summary:
      "Las Agencias del Área sobre el Envejecimiento pueden organizar ayuda en casa, como cuidado personal, tareas del hogar, programas de día para adultos y ayuda legal.",
    whoItsFor: "Normalmente para personas de 60 años o más. Los servicios y las listas de espera cambian según la zona.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pida una evaluación para servicios en casa.",
      "Pregunte por las listas de espera y otras opciones mientras espera.",
    ],
    haveReady: [...BASIC, "Qué tareas diarias son difíciles (bañarse, comidas, limpieza, medicinas)"],
  },
  "medicaid-hcbs": {
    name: "Cuidado a largo plazo en casa con Medicaid",
    summary: "Medicaid puede pagar cuidado en casa o en la comunidad en vez de en un centro de enfermería. Cada estado tiene sus propios programas.",
    whoItsFor:
      "Personas con Medicaid, o que podrían calificar, que necesitan ayuda con el cuidado diario. Las reglas de ingresos y bienes cambian según el estado.",
    howToStart: [
      "Comuníquese con la agencia de Medicaid o la oficina de servicios sociales de la zona donde se necesita la ayuda.",
      "Pregunte por los servicios en el hogar y la comunidad (HCBS) y cómo obtener una evaluación.",
    ],
    haveReady: [...INCOME, "Una lista de problemas de salud y necesidades de cuidado diario"],
  },
  adrc: {
    name: "Un solo lugar para preguntar por servicios para personas mayores y con discapacidad",
    summary: "Una oficina de «puerta abierta» que puede revisar muchos programas para personas mayores y con discapacidad a la vez.",
    whoItsFor: "Personas mayores y personas con discapacidad de cualquier edad, y sus familias.",
    howToStart: ["Llame al Eldercare Locator o marque 211, y pida el ADRC."],
    haveReady: BASIC,
  },
  "caregiver-support": {
    name: "Apoyo para cuidadores familiares",
    summary: "Relevo (un descanso corto), consejería, capacitación y grupos de apoyo para quienes cuidan a un familiar.",
    whoItsFor: "Familiares y amigos que cuidan a una persona mayor. Las reglas cambian según la zona.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y diga que usted cuida a un familiar.",
      "Pregunte por relevo, grupos de apoyo y capacitación para cuidadores.",
    ],
    haveReady: [...BASIC, "Cuántas horas a la semana dedica al cuidado, y qué tareas hace"],
  },
  "arch-respite": {
    name: "Encuentre cuidado de relevo",
    summary: "Un directorio nacional para ayudar a los cuidadores a encontrar proveedores de cuidado de relevo por poco tiempo.",
    whoItsFor: "Cuidadores familiares que necesitan un descanso.",
    howToStart: ["Busque en el localizador de relevo del sitio web de ARCH (en inglés)."],
  },
  "family-caregiver-alliance": {
    name: "Guías para cuidadores y recursos por estado",
    summary: "Guías gratuitas en internet y un directorio de programas para cuidadores en cada estado.",
    whoItsFor: "Cuidadores familiares.",
    howToStart: ["Visite caregiver.org y busque el estado donde se necesita la ayuda."],
  },
  "advance-care-planning": {
    name: "Planifique su atención médica futura",
    summary:
      "Escriba la atención que querría recibir y elija a alguien que hable por usted si usted no puede. Muchos estados ofrecen los formularios gratis.",
    whoItsFor: "Cualquier persona, a cualquier edad. No es solo para personas muy mayores o enfermas. No necesita un abogado para hacerlo.",
    howToStart: [
      "Piense en lo que más le importa y hable con las personas cercanas a usted.",
      "Hable con su médico. Medicare cubre esta conversación como parte de su visita anual de bienestar.",
      "Elija a alguien de confianza para tomar decisiones de salud por usted si usted no puede, y cuéntele sus deseos.",
      "Llene los formularios del estado en que vive y lea las instrucciones con cuidado. Algunos formularios necesitan un testigo o un notario.",
      "Dé copias a esa persona, a sus médicos y a su familia. Revise los formularios cada año, y después de cambios importantes, como mudarse a otro estado.",
    ],
  },
  "planning-legal-help": {
    name: "Ayuda para planificar y con preguntas legales",
    summary:
      "La Agencia del Área sobre el Envejecimiento puede ayudarle a planificar. El colegio de abogados local puede ayudarle a encontrar ayuda legal gratuita. Esta aplicación da información general, no asesoría legal.",
    whoItsFor: "Personas mayores y familias que quieren ayuda con documentos como un poder notarial, o para poner sus papeles en orden.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y diga que quiere ayuda para planificar.",
      "Pregunte a una oficina estatal de ayuda legal o al colegio de abogados qué ayuda legal gratuita ofrece el estado.",
      "Si contrata a un abogado, pregunte cuánto cobra antes de hacer una cita.",
    ],
  },
  liheap: {
    name: "Ayuda con las facturas de calefacción y aire acondicionado",
    summary:
      "Ayuda para pagar las facturas de servicios públicos, y a veces ayuda de emergencia si están por cortarle el servicio. LIHEAP nunca cobra una tarifa. Si alguien le pide dinero para recibirla, es una estafa.",
    whoItsFor:
      "Hogares con ingresos limitados. El programa da atención especial a los hogares con una persona mayor. La forma de solicitar la ayuda depende de la zona.",
    howToStart: [
      "Llame a la línea nacional de referencias para ayuda con la energía o marque 211 para saber cómo solicitarla. Diga si tiene un aviso de corte.",
    ],
    haveReady: [...INCOME, "Una factura reciente de servicios públicos", "Cualquier aviso de corte"],
  },
  weatherization: {
    name: "Reparaciones para ahorrar energía en casa",
    summary: "Reparaciones gratuitas que ayudan a que la casa gaste menos energía, como aislamiento o sellar corrientes de aire.",
    whoItsFor: "Hogares con ingresos limitados. Las personas mayores a menudo tienen prioridad. Es común que haya lista de espera.",
    howToStart: ["Llame al Eldercare Locator o marque 211, y pida el programa local de climatización (weatherization)."],
    haveReady: [...INCOME, "Comprobante de que es dueño de la casa, o permiso del propietario"],
  },
  "hud-202": {
    name: "Vivienda asequible para personas mayores",
    summary: "Apartamentos con renta más baja para personas mayores, muchas veces con servicios en el mismo edificio.",
    whoItsFor: "Normalmente para personas de 62 años o más con ingresos muy bajos. Es común que haya lista de espera.",
    howToStart: [
      "Llame al Eldercare Locator o marque 211, y pregunte por los edificios de la Sección 202.",
      "Pida que le pongan en más de una lista de espera.",
    ],
    haveReady: INCOME,
  },
  aps: {
    name: "Denuncie abuso, descuido o explotación en el hogar",
    summary:
      "Cada estado tiene una oficina de Servicios de Protección para Adultos (APS) que investiga denuncias de abuso, descuido o explotación financiera.",
    whoItsFor: "Cualquier persona preocupada por una persona mayor o un adulto con discapacidad. No necesita pruebas para hacer una denuncia.",
    howToStart: [
      IN_DANGER,
      "Si no hay peligro ahora, llame al Eldercare Locator y pida la línea de APS del estado donde se necesita la ayuda.",
      "¿Está cerrado ahora? En eldercare.acl.gov (en inglés), busque la ciudad y el estado donde se necesita la ayuda. Baje hasta «Filter By Service Type» y elija «Elder Abuse Prevention». ¿Hay varias oficinas? Busque «Protective» o «Abuse» en el nombre. Presione «Expand» para ver a quién atienden. Llame a cualquier hora. ¿No contestan, o no aparece ninguna oficina? Marque 211 desde esa zona, o llame al Eldercare Locator cuando abra.",
    ],
    haveReady: ["Lo que vio o escuchó, y cuándo", "La dirección de la persona, si la sabe"],
  },
  smp: {
    name: "Ayuda con fraude y estafas de Medicare",
    summary: "Ayuda gratuita para reconocer, denunciar y prevenir fraude, errores y estafas de Medicare.",
    whoItsFor: "Personas con Medicare, sus familias y cuidadores.",
    howToStart: ["Llame a SMP y describa la llamada, la carta o el cobro que le preocupó."],
    haveReady: ["Resúmenes de Medicare (Medicare Summary Notices) o facturas", "Notas sobre llamadas o cartas sospechosas"],
  },
  msp: {
    name: "Ayuda para pagar los costos de Medicare",
    summary:
      "El estado puede pagar su prima de la Parte B de Medicare y, a veces, sus deducibles y copagos. Si califica, también recibe Extra Help (Ayuda Adicional) para el costo de sus medicamentos.",
    whoItsFor:
      "Personas con Medicare que tienen ingresos y ahorros limitados. Los límites suben cada año, y algunos estados permiten más. Aunque crea que no califica, debería presentar la solicitud.",
    howToStart: [
      "Un consejero gratuito de SHIP puede revisar si podría calificar y ayudarle a presentar la solicitud.",
      "Presente la solicitud en la oficina de Medicaid del estado. El estado decide qué programa le corresponde.",
    ],
    haveReady: [...INCOME, "Tarjeta de Medicare"],
  },
  "report-scam": {
    name: "Denuncie una estafa o un fraude",
    summary:
      "Si alguien perdió dinero o compartió datos personales por una estafa, denunciarlo puede ayudar. La línea nacional es para fraudes contra cualquier persona de 60 años o más. Un encargado de casos ayuda a quien llama a hacer la denuncia y a encontrar ayuda.",
    whoItsFor: "Cualquier persona que crea que ella u otra persona sufrió una estafa. Las estafas le pueden pasar a cualquiera.",
    howToStart: [
      "Si se envió dinero o se dieron datos de cuentas, comuníquese enseguida con el banco. Haga lo mismo con la compañía de la tarjeta de crédito, tarjeta de regalo, tarjeta prepagada o aplicación de pagos, según el caso. Si el pago fue por transferencia o en criptomonedas, comuníquese con la compañía que se usó para enviarlo. Use un número de teléfono o sitio web que sabe que es real.",
      "Luego llame a la línea nacional o haga una denuncia en internet.",
    ],
    haveReady: ["Lo que pasó, y cuándo", "Cómo se pagó el dinero, y cuánto", "Números de teléfono, correos o sitios web que se usaron"],
    sourceLabel: "Oficina para Víctimas del Delito (ojp.gov)",
  },
  ombudsman: {
    name: "Defensor para personas en centros de enfermería y residencias asistidas",
    summary: "Un defensor gratuito y confidencial que ayuda a los residentes con problemas de cuidado, de derechos o si les piden que se vayan.",
    whoItsFor: "Personas que viven en centros de enfermería, residencias asistidas y lugares parecidos, y sus familias.",
    howToStart: [
      IN_DANGER,
      "Llame al Eldercare Locator y pida el Ombudsman de Cuidado a Largo Plazo para ese centro.",
    ],
    haveReady: ["Nombre y dirección del centro", "Qué pasó y cuándo", "Con quién ya habló en el centro"],
  },
  "senior-centers": {
    name: "Centros para personas mayores, clases y actividades",
    summary:
      "Los centros locales para personas mayores ofrecen comidas, tiempo social y clases, incluidos programas comprobados para mantenerse activo y prevenir caídas.",
    whoItsFor: "Normalmente para personas de 60 años o más. La mayoría de los programas son gratis o de bajo costo.",
    howToStart: [
      "Llame al Eldercare Locator, pida la Agencia del Área sobre el Envejecimiento y pregunte por los centros y las clases.",
      "Pregunte si hay transporte al centro.",
    ],
    haveReady: BASIC,
  },
  "988": {
    name: "Alguien con quien hablar, a cualquier hora",
    summary:
      "Apoyo gratuito y confidencial por teléfono o texto, las 24 horas, para cualquier persona que esté pasando por un momento difícil, no solo en una crisis.",
    whoItsFor: "Cualquier persona, de cualquier edad, y quienes se preocupan por otra persona.",
    howToStart: ["Llame o envíe un texto al 988.", "Para español, llame al 988 y marque 2, o envíe AYUDA al 988."],
  },
  "mo-ship": {
    name: "Asesoría gratuita sobre Medicare en Missouri",
    summary: "El programa gratuito e imparcial de asesoría sobre Medicare de Missouri.",
    whoItsFor: "Personas de Missouri que tienen Medicare o están por tenerlo, y sus familias.",
    howToStart: ["Llame a Missouri SHIP o visite su sitio web para programar una sesión de asesoría."],
    haveReady: ["Tarjeta de Medicare", "Lista de medicinas actuales y sus dosis"],
  },
  "mo-rx": {
    name: "Ayuda de Missouri con el costo de los medicamentos",
    summary: "Ayuda con el costo de los medicamentos de la Parte D de Medicare para personas que tienen Medicare y MO HealthNet (el Medicaid de Missouri).",
    whoItsFor: "Personas de Missouri con Medicare y MO HealthNet. Quienes califican quedan inscritos automáticamente.",
    howToStart: ["Lea la página de preguntas y respuestas sobre MoRx.", "Pregunte a Missouri SHIP si no está seguro de estar inscrito."],
  },
  "mo-abuse-hotline": {
    name: "Línea de Missouri para denunciar abuso y descuido de adultos",
    summary: "Denuncie abuso, descuido o explotación financiera de una persona mayor o de un adulto con discapacidad en Missouri.",
    whoItsFor: "Cualquier persona preocupada por un adulto en Missouri. No necesita pruebas para hacer una denuncia.",
    howToStart: [IN_DANGER, "Si no hay peligro ahora, llame a la línea (todos los días, de 7am a 8pm CT) o haga la denuncia en línea."],
    haveReady: ["Lo que vio o escuchó, y cuándo", "La dirección de la persona, si la sabe"],
  },
  "mo-dsds": {
    name: "Servicios para personas mayores y con discapacidad de Missouri",
    summary: "La oficina estatal de Missouri para ayuda en casa. Su sitio web tiene un mapa de las Agencias del Área sobre el Envejecimiento (en inglés, AAA).",
    whoItsFor: "Personas mayores y adultos con una discapacidad que viven en Missouri, y sus familias.",
    howToStart: ["Visite health.mo.gov y busque Senior & Disability Services y el mapa de las AAA."],
    haveReady: BASIC,
  },
};
