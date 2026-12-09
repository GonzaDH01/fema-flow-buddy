
- Employee attendance (Parte diario) lives in `fema_asistencias` (one code per employee/day); the Liquidador pre-marks AJ/AI/EN/LL as faltas. Why: single source for days worked without touching `fema_horas_trabajadas` history.
- `fema_empleado_prestamos.descontable` (default true) gates salary discounts; non-descontable debts are collected outside payroll. Why: own-merchandise purchases must not be deducted from wages.
- Employee module: attendance (Parte diario) and Liquidador share one tab; per-employee cuenta corriente opens in a dialog. Why: single workflow requested by the owner.
- Adelantos de sueldo also create a `fema_empleado_prestamos` row (concepto "Adelanto de sueldo") that the next sueldo pre-fills as descuento. Why: the payment form shows haberes − adelantos = neto automatically.
- Linking employee payments to an ARCA invoice from cuenta corriente imputes each payment's own amount (`imputarPagoAFactura`), never the whole balance. Why: several payments must add up to one invoice.
