-- Datos de ejemplo para este borrador.
-- Sentencias INSERT planas: la estructura de las tablas ya existe cuando se aplica.
-- Todos los uuid son fijos y se usa ON CONFLICT DO NOTHING para que la semilla
-- se pueda volver a aplicar sin duplicar ni fallar.

-- ---------------------------------------------------------------------------
-- Cedentes
-- ---------------------------------------------------------------------------
insert into public.cedentes (id, razon_social, rif, codigo_cliente, tipo, representante_legal, cargo, cedula, nombre_comercial, activo)
values
  ('00000000-0000-0000-0000-000000000001', 'CORPORACIÓN FBK, C.A.', 'J-501934070', 'CLI-0001', 'juridica', 'MARÍA A. PÉREZ G.', 'PRESIDENTE', 'V-10234567', 'FBK', true),
  ('00000000-0000-0000-0000-000000000002', 'GRUPO GALERIA, C.A.', 'J-400123456', 'CLI-0002', 'juridica', 'JOSE R. RODRIGUEZ', 'DIRECTOR', 'V-12345678', 'GALERIA', true),
  ('00000000-0000-0000-0000-000000000003', 'REDVITAL COMERCIALIZADORA, C.A.', 'J-500328800', 'CLI-0003', 'juridica', 'ANA J. GARCIA', 'GERENTE GENERAL', 'V-13456789', 'REDVITAL', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Financistas
-- ---------------------------------------------------------------------------
insert into public.financistas (id, razon_social, rif, codigo_cliente, tipo, representante_legal, cargo, cedula, correo, celular, activo)
values
  ('00000000-0000-0000-0000-00000000000a', 'GRUPO CASHEA VE, C.A.', 'J-409876543', 'CLI-9001', 'juridica', 'CRISTIAN MORALES', 'PRESIDENTE', 'V-14567890', 'cmorales@gbv.com.ve', '+582125551000', true),
  ('00000000-0000-0000-0000-00000000000b', 'CAURA CAPITAL, C.A.', 'J-512345678', 'CLI-9002', 'juridica', 'ERODRIGUEZ', 'GERENTE DE INVERSIONES', 'V-15678901', 'erodriguez@gbv.com.ve', '+582125552000', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Emisiones
--
--   C5990A-2  -> 90 días   -> derecho de registro 0.1%   -> tasa decimal 0.001
--   C6146A-1  -> 14 días   -> derecho de registro 0.078% -> tasa decimal 0.00078
--   C6146A-2  -> 30 días   -> derecho de registro 0.1%   -> tasa decimal 0.001
--
-- monto_efectivo_usd = valor_nominal_usd * precio
-- valor_efectivo_bs  = monto_efectivo_usd * tasa_cambio_bs_usd
-- ---------------------------------------------------------------------------
insert into public.emisiones
  (id, simbolo_cfb, programa_id, cedente_id, financista_id, valor_nominal_usd, cantidad_ordenes_compra,
   descuento, precio, dias_colocados, fecha_emision, fecha_vencimiento, rendimiento_anualizado,
   tasa_cambio_bs_usd, monto_efectivo_usd, valor_efectivo_bs, estado)
values
  (
    '00000000-0000-0000-0000-00000000e001',
    'C5990A-2', null,
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-00000000000a',
    3669.36, 1,
    0.04000, 0.960000, 90, date '2026-10-19', date '2027-01-17', 0.10330,
    36.5000, 3522.59, 128574.54, 'activa'
  ),
  (
    '00000000-0000-0000-0000-00000000e002',
    'C6146A-1', null,
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-00000000000b',
    19298948.83, 1,
    0.07000, 0.930000, 14, date '2026-12-01', date '2026-12-15', 0.11250,
    36.5000, 17948022.41, 655102817.97, 'activa'
  ),
  (
    '00000000-0000-0000-0000-00000000e003',
    'C6146A-2', null,
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-00000000000a',
    100000.00, 1,
    0.02000, 0.980000, 30, date '2026-12-04', date '2027-01-03', 0.09500,
    36.5000, 98000.00, 3577000.00, 'activa'
  )
on conflict (id) do nothing;
