
- Employee attendance (Parte diario) lives in `fema_asistencias` (one code per employee/day); the Liquidador pre-marks AJ/AI/EN/LL as faltas. Why: single source for days worked without touching `fema_horas_trabajadas` history.
- `fema_empleado_prestamos.descontable` (default true) gates salary discounts; non-descontable debts are collected outside payroll. Why: own-merchandise purchases must not be deducted from wages.
- Employee module tabs: «Empleados» (list with saldo neto), «Asistencia» (only the weekly grid writing `fema_horas_trabajadas`; Parte diario and Liquidador UIs retired, data kept), «Cuenta Corriente» (employee buttons + unified ledger, saldo = haberes − pagos − cargos + devoluciones). Why: owner's chosen workflow.
- Adelantos de sueldo also create a `fema_empleado_prestamos` row (concepto "Adelanto de sueldo") that the next sueldo pre-fills as descuento. Why: the payment form shows haberes − adelantos = neto automatically.
- Linking employee payments to an ARCA invoice from cuenta corriente imputes each payment's own amount (`imputarPagoAFactura`), never the whole balance. Why: several payments must add up to one invoice.
