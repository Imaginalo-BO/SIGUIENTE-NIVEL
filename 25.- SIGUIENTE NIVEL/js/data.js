/* ============================================================
   SIGUIENTE NIVEL — datos de la tienda
   Edita aquí el contacto, categorías y productos.
   Los precios están en bolivianos (Bs.).
   ============================================================ */
window.SIGUIENTE_NIVEL = {
  store: {
    name: 'SIGUIENTE NIVEL',
    tagline: 'Tu rendimiento, un nivel más',
    category: 'Suplementos & Accesorios',
    currency: 'Bs.',
    phone: '59168171312',
    phoneDisplay: '+591 681 71312',
    email: '',
    address: 'La Paz y El Alto, Bolivia',
    hours: 'Lun a Sáb · 09:00–20:00',
    shipping: 'Entrega en La Paz y El Alto · gratis desde Bs. 500',
    payment: 'Efectivo y QR',
    instagram: '',
    tiktok: '',
    facebook: '',
    whatsappMessage: 'Hola SIGUIENTE NIVEL, quiero hacer un pedido.'
  },

  categories: [
    { id: 'suplementos', name: 'Suplementos', desc: 'Proteína, creatina, pre-entreno y más.', accent: '#A855F7' },
    { id: 'vitaminas', name: 'Vitaminas', desc: 'Defensas, energía y bienestar diario.', accent: '#93C5FD' },
    { id: 'accesorios', name: 'Accesorios', desc: 'Shakers, straps, guantes y equipo.', accent: '#C084FC' },
    { id: 'ofertas', name: 'Ofertas', desc: 'Precios especiales por tiempo limitado.', accent: '#F5F5F7' }
  ],

  products: [
    {
      id: 1, sku: 'SN-SUP-001', name: 'Whey Protein Isolate 2 lb', short: 'WHEY',
      cat: 'suplementos', price: 380, oldPrice: 440, badge: 'Más vendido', featured: true, stock: 14, rating: 4.9, reviews: 87,
      desc: 'Proteína de suero aislada de rápida absorción para recuperación y masa muscular magra.',
      specs: ['Contenido: 2 lb (907 g)', 'Proteína por porción: 25 g', 'Sabores: chocolate, vainilla, cookies', 'Uso: post-entreno o entre comidas']
    },
    {
      id: 2, sku: 'SN-SUP-002', name: 'Creatina Monohidratada 300 g', short: 'CREATINA',
      cat: 'suplementos', price: 180, badge: 'Top ventas', featured: true, stock: 22, rating: 4.9, reviews: 132,
      desc: 'Creatina micronizada pura para fuerza, potencia y volumen muscular.',
      specs: ['Contenido: 300 g', 'Porción: 5 g', 'Monohidratada micronizada', 'Uso: diario, con o sin entrenamiento']
    },
    {
      id: 3, sku: 'SN-SUP-003', name: 'Pre-Entreno Explosive 300 g', short: 'PRE',
      cat: 'suplementos', price: 210, stock: 9, rating: 4.7, reviews: 54,
      desc: 'Fórmula con cafeína y beta-alanina para entrenar con más energía y foco.',
      specs: ['Contenido: 300 g', 'Cafeína: 200 mg por porción', 'Sabores: frutos rojos, blue raspberry', 'Uso: 20 a 30 min antes de entrenar']
    },
    {
      id: 4, sku: 'SN-SUP-004', name: 'BCAA 2:1:1 250 g', short: 'BCAA',
      cat: 'suplementos', price: 160, stock: 12, rating: 4.6, reviews: 41,
      desc: 'Aminoácidos ramificados para reducir el catabolismo y acelerar la recuperación.',
      specs: ['Contenido: 250 g', 'Proporción: 2:1:1', 'Sabores: sandía, uva', 'Uso: intra-entreno o post-entreno']
    },
    {
      id: 5, sku: 'SN-SUP-005', name: 'Glutamina 250 g', short: 'GLUTA',
      cat: 'suplementos', price: 140, stock: 8, rating: 4.5, reviews: 28,
      desc: 'L-glutamina para recuperación muscular y soporte del sistema inmune.',
      specs: ['Contenido: 250 g', 'Porción: 5 g', 'Sabor neutro', 'Uso: post-entreno o antes de dormir']
    },
    {
      id: 6, sku: 'SN-SUP-006', name: 'Mass Gainer 5 lb', short: 'GAINER',
      cat: 'suplementos', price: 420, oldPrice: 480, badge: 'Oferta', featured: true, stock: 6, rating: 4.7, reviews: 63,
      desc: 'Ganador de peso con proteína y carbohidratos para etapas de volumen.',
      specs: ['Contenido: 5 lb (2,27 kg)', 'Calorías: 1.250 por porción', 'Sabores: chocolate, vainilla', 'Uso: entre comidas o post-entreno']
    },
    {
      id: 7, sku: 'SN-SUP-007', name: 'Beta-Alanina 300 g', short: 'BETA',
      cat: 'suplementos', price: 130, stock: 10, rating: 4.5, reviews: 19,
      desc: 'Mejora la resistencia muscular en series largas y entrenamientos intensos.',
      specs: ['Contenido: 300 g', 'Porción: 3 a 5 g', 'Sabor neutro', 'Uso: 30 min antes de entrenar']
    },
    {
      id: 8, sku: 'SN-VIT-001', name: 'Multivitamínico 60 caps', short: 'MULTI',
      cat: 'vitaminas', price: 120, featured: true, stock: 25, rating: 4.8, reviews: 74,
      desc: 'Complejo completo de vitaminas y minerales para el día a día.',
      specs: ['Contenido: 60 cápsulas', 'Dosis: 1 cápsula diaria', 'Con vitaminas A, C, D y E', 'Apto para adultos']
    },
    {
      id: 9, sku: 'SN-VIT-002', name: 'Vitamina C 1000 mg 60 caps', short: 'VIT C',
      cat: 'vitaminas', price: 75, stock: 30, rating: 4.7, reviews: 48,
      desc: 'Refuerza las defensas y apoya la producción de colágeno.',
      specs: ['Contenido: 60 cápsulas', 'Vitamina C: 1000 mg', 'Dosis: 1 cápsula diaria', 'Uso: con alimentos']
    },
    {
      id: 10, sku: 'SN-VIT-003', name: 'Vitamina D3 2000 UI 60 caps', short: 'D3',
      cat: 'vitaminas', price: 85, stock: 18, rating: 4.7, reviews: 36,
      desc: 'Esencial para huesos, músculos y el sistema inmunológico.',
      specs: ['Contenido: 60 cápsulas', 'Vitamina D3: 2000 UI', 'Dosis: 1 cápsula diaria', 'Uso: con una comida grasa']
    },
    {
      id: 11, sku: 'SN-VIT-004', name: 'Omega 3 1000 mg 90 caps', short: 'OMEGA',
      cat: 'vitaminas', price: 130, featured: true, stock: 16, rating: 4.8, reviews: 52,
      desc: 'Ácidos grasos EPA y DHA para corazón, cerebro y articulaciones.',
      specs: ['Contenido: 90 cápsulas', 'Omega 3: 1000 mg', 'EPA + DHA: 600 mg', 'Dosis: 1 a 2 cápsulas diarias']
    },
    {
      id: 12, sku: 'SN-VIT-005', name: 'Zinc 50 mg 60 caps', short: 'ZINC',
      cat: 'vitaminas', price: 60, stock: 24, rating: 4.6, reviews: 22,
      desc: 'Mineral clave para la inmunidad, la piel y la testosterona.',
      specs: ['Contenido: 60 cápsulas', 'Zinc: 50 mg', 'Dosis: 1 cápsula diaria', 'Uso: con alimentos']
    },
    {
      id: 13, sku: 'SN-VIT-006', name: 'Magnesio 400 mg 60 caps', short: 'MAGNESIO',
      cat: 'vitaminas', price: 90, stock: 20, rating: 4.7, reviews: 33,
      desc: 'Apoya la función muscular, el descanso y la recuperación.',
      specs: ['Contenido: 60 cápsulas', 'Magnesio: 400 mg', 'Dosis: 1 cápsula diaria', 'Uso: preferentemente de noche']
    },
    {
      id: 14, sku: 'SN-VIT-007', name: 'Complejo B 60 caps', short: 'COMPLEJO B',
      cat: 'vitaminas', price: 95, stock: 15, rating: 4.6, reviews: 17,
      desc: 'Vitaminas del grupo B para energía y el sistema nervioso.',
      specs: ['Contenido: 60 cápsulas', 'Incluye B1, B2, B6 y B12', 'Dosis: 1 cápsula diaria', 'Uso: con el desayuno']
    },
    {
      id: 15, sku: 'SN-ACC-001', name: 'Shaker / Tomatodo 700 ml', short: 'SHAKER',
      cat: 'accesorios', price: 65, badge: 'Más vendido', featured: true, stock: 40, rating: 4.8, reviews: 95,
      desc: 'Tomatodo antiderrame con rejilla mezcladora y tapa de seguridad.',
      specs: ['Capacidad: 700 ml', 'Material: libre de BPA', 'Incluye: rejilla mezcladora', 'Colores: morado, negro, plata']
    },
    {
      id: 16, sku: 'SN-ACC-002', name: 'Tomatodo térmico 750 ml', short: 'TERMO',
      cat: 'accesorios', price: 110, stock: 18, rating: 4.7, reviews: 39,
      desc: 'Acero inoxidable de doble pared: mantiene frío o caliente por horas.',
      specs: ['Capacidad: 750 ml', 'Material: acero inoxidable', 'Aislamiento: doble pared', 'Tapa: hermética con asa']
    },
    {
      id: 17, sku: 'SN-ACC-003', name: 'Straps de levantamiento', short: 'STRAPS',
      cat: 'accesorios', price: 55, stock: 26, rating: 4.6, reviews: 24,
      desc: 'Mejora el agarre en peso muerto, remo y jalones pesados.',
      specs: ['Material: algodón reforzado', 'Ajuste: universal', 'Uso: peso muerto y espalda', 'Incluye: par']
    },
    {
      id: 18, sku: 'SN-ACC-004', name: 'Guantes de entrenamiento', short: 'GUANTES',
      cat: 'accesorios', price: 70, stock: 21, rating: 4.5, reviews: 31,
      desc: 'Protección y agarre para pesas, barras y máquinas.',
      specs: ['Material: neopreno y microfibra', 'Talles: S, M, L, XL', 'Cierre: velcro', 'Incluye: par']
    },
    {
      id: 19, sku: 'SN-ACC-005', name: 'Cinturón de fuerza', short: 'CINTURÓN',
      cat: 'accesorios', price: 190, stock: 7, rating: 4.8, reviews: 27,
      desc: 'Soporte lumbar y abdominal para levantamientos de alta carga.',
      specs: ['Material: cuero reforzado', 'Ancho: 10 cm', 'Cierre: hebilla metálica', 'Talles: M, L, XL']
    },
    {
      id: 20, sku: 'SN-ACC-006', name: 'Bandas elásticas set 5', short: 'BANDAS',
      cat: 'accesorios', price: 85, featured: true, stock: 30, rating: 4.7, reviews: 58,
      desc: 'Set de 5 resistencias para movilidad, activación y entrenamiento en casa.',
      specs: ['Piezas: 5 bandas', 'Resistencias: de ligera a extra fuerte', 'Material: látex natural', 'Incluye: bolsa de transporte']
    },
    {
      id: 21, sku: 'SN-ACC-007', name: 'Botella con compartimentos 500 ml', short: 'BOTELLA',
      cat: 'accesorios', price: 95, stock: 12, rating: 4.6, reviews: 23,
      desc: 'Botella organizadora con espacios para cápsulas y polvos.',
      specs: ['Capacidad: 500 ml', 'Compartimentos: 3', 'Material: libre de BPA', 'Uso: gym, viaje y oficina']
    }
  ]
};
