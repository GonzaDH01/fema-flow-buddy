
- Employee attendance (Parte diario) lives in `fema_asistencias` (one code per employee/day); the Liquidador pre-marks AJ/AI/EN/LL as faltas. Why: single source for days worked without touching `fema_horas_trabajadas` history.
- `fema_empleado_prestamos.descontable` (default true) gates salary discounts; non-descontable debts are collected outside payroll. Why: own-merchandise purchases must not be deducted from wages.
- Employee module tabs: «Empleados» (list with saldo neto), «Asistencia» (only the weekly grid writing `fema_horas_trabajadas`; Parte diario and Liquidador UIs retired, data kept), «Cuenta Corriente» (employee buttons + unified ledger, saldo = haberes − pagos − cargos + devoluciones). Why: owner's chosen workflow.
- New employee orders use tipo_pago="pago", debit only, and never create mirror loans; legacy salary records and mirror advances remain supported. Why: all new deliveries are direct payments.
- Employee summaries and detail use empleados-saldo.ts, adding attendance outside legacy salary periods. Why: earned work must update both tabs without double-counting old salaries.
- Employee hectare rates are editable in the payment tab; pastures uses half the maize rate. Why: one base tariff prevents independent rates drifting apart.
- Invoice hectare earnings use immutable fema_liquidacion_ha snapshots posted by deferred invoice/link triggers; group creation uses fema_ha_guardar_factura and association uses fema_ha_asociar_planillas atomically. Why: partial links and retries must not duplicate earnings.
- Invoice hectares and crop are authoritative; allocate by planilla meters over the linked group, assigning rounding remainder to the last planilla. Legacy manual hectare fields are deprecated but preserved. Why: avoid double entry and conserve invoice totals.
- Both employee balance tabs read linked hectare snapshots through empleados-saldo.ts, without creating payments or cash entries. Why: earning hectares and delivering money are separate operations; legacy unlinked rows remain accounted through their original payments.
- Employee-positive balances use text-empleado-favor and negative balances text-destructive. Why: green means FEMA owes, including dark theme.
- Linking employee payments to an ARCA invoice from cuenta corriente imputes each payment's own amount (`imputarPagoAFactura`), never the whole balance. Why: several payments must add up to one invoice.
- OCR identity rules live in ocr-identidad.ts and catalog reads in ocr-terceros.ts; both OCR and Planilla Bolsero use them. Why: checksum validation, CUIT-first identity and unambiguous name matching must agree across entry paths.
- OCR never overwrites an existing official name; conflicting CUITs and ambiguous matches stop saving. The invoker-rights fema_ocr_resolver_tercero RPC serializes OCR creation and repeats matching; normalized CUIT unique indexes also protect other writers. Why: spelling corrections must not merge different fiscal identities.

- Invoice posting credits distinct FEMA participants per planilla (bolsero, selected picador, own-equipment drivers), using individual employee rates and excluding third parties. Why: actual participation determines earnings.
- Own-equipment employee selectors persist driver IDs; unidentified legacy names must be linked before invoicing. Why: ambiguous names must not credit the wrong employee.
- Planilla identity and display formatting live in planilla-identidad.ts and apply to manual and OCR saves; persist catalog IDs without changing official catalog names. Why: short display names must never replace fiscal identities or invent employee matches.
- Budget duplication uses presupuesto-duplicar.ts for client/lifecycle replacement and item identity stripping; duplicate mode always inserts a new budget, never updates the source. Why: reuse commercial terms without changing the original or its invoice.
- Budget PDF downloads dynamically load html2pdf.js in event handlers and render sanitized print HTML in an isolated iframe. Why: retain the document design without SSR browser imports or leaking print styles into the app.

- Attendance earnings use immutable importe_jornada snapshots and server-selected salary history by Argentine effective date; paid salary amounts/dates cannot be edited. Why: raises must never rewrite earned or paid history.
- Salary changes require a fresh motivo_cambio_tarifa and append-only fema_empleado_tarifas_historial entries with old/new rates and authenticated actor; effective dates are server-owned. Why: traceability cannot depend on browser input.
