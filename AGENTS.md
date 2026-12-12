
- Employee attendance (Parte diario) lives in `fema_asistencias` (one code per employee/day); the Liquidador pre-marks AJ/AI/EN/LL as faltas. Why: single source for days worked without touching `fema_horas_trabajadas` history.
- `fema_empleado_prestamos.descontable` (default true) gates salary discounts; non-descontable debts are collected outside payroll. Why: own-merchandise purchases must not be deducted from wages.
- Employee module tabs: «Empleados» (list with saldo neto), «Asistencia» (only the weekly grid writing `fema_horas_trabajadas`; Parte diario and Liquidador UIs retired, data kept), «Cuenta Corriente» (employee buttons + unified ledger, saldo = haberes − pagos − cargos + devoluciones). Why: owner's chosen workflow.
- New employee orders use tipo_pago="pago", debit only, and never create mirror loans; legacy salary records and mirror advances remain supported. Why: all new deliveries are direct payments.
- Employee summaries and detail use empleados-saldo.ts, adding attendance outside legacy salary periods. Why: earned work must update both tabs without double-counting old salaries.
- Employee-positive balances use text-empleado-favor and negative balances text-destructive. Why: green means FEMA owes, including dark theme.
- Linking employee payments to an ARCA invoice from cuenta corriente imputes each payment's own amount (`imputarPagoAFactura`), never the whole balance. Why: several payments must add up to one invoice.
