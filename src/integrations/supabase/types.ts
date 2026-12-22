export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      clientes_proveedores: {
        Row: {
          condicion_iva: Database["public"]["Enums"]["condicion_iva"]
          created_at: string
          created_by: string
          cuit: string | null
          direccion: string | null
          email: string | null
          id: string
          notas: string | null
          razon_social: string
          telefono: string | null
          tipo: Database["public"]["Enums"]["tipo_persona"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          condicion_iva?: Database["public"]["Enums"]["condicion_iva"]
          created_at?: string
          created_by?: string
          cuit?: string | null
          direccion?: string | null
          email?: string | null
          id?: string
          notas?: string | null
          razon_social: string
          telefono?: string | null
          tipo?: Database["public"]["Enums"]["tipo_persona"]
          updated_at?: string
        }
        Update: {
          condicion_iva?: Database["public"]["Enums"]["condicion_iva"]
          created_at?: string
          created_by?: string
          cuit?: string | null
          direccion?: string | null
          email?: string | null
          id?: string
          notas?: string | null
          razon_social?: string
          telefono?: string | null
          tipo?: Database["public"]["Enums"]["tipo_persona"]
          updated_at?: string
        }
        Relationships: []
      }
      empleados: {
        Row: {
          activo: boolean
          apellido: string
          cargo: string | null
          created_at: string
          created_by: string
          cuil: string | null
          email: string | null
          fecha_ingreso: string
          id: string
          legajo: string
          nombre: string
          notas: string | null
          sueldo_basico: number
          telefono: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          apellido: string
          cargo?: string | null
          created_at?: string
          created_by?: string
          cuil?: string | null
          email?: string | null
          fecha_ingreso?: string
          id?: string
          legajo: string
          nombre: string
          notas?: string | null
          sueldo_basico?: number
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          apellido?: string
          cargo?: string | null
          created_at?: string
          created_by?: string
          cuil?: string | null
          email?: string | null
          fecha_ingreso?: string
          id?: string
          legajo?: string
          nombre?: string
          notas?: string | null
          sueldo_basico?: number
          telefono?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      factura_items: {
        Row: {
          alicuota_iva: number
          cantidad: number
          created_at: string
          created_by: string
          descripcion: string
          factura_id: string
          id: string
          precio_unitario: number
          producto_id: string | null
          subtotal_neto: number
        }
        ComputedFields: never
        Insert: {
          alicuota_iva?: number
          cantidad?: number
          created_at?: string
          created_by?: string
          descripcion: string
          factura_id: string
          id?: string
          precio_unitario?: number
          producto_id?: string | null
          subtotal_neto?: number
        }
        Update: {
          alicuota_iva?: number
          cantidad?: number
          created_at?: string
          created_by?: string
          descripcion?: string
          factura_id?: string
          id?: string
          precio_unitario?: number
          producto_id?: string | null
          subtotal_neto?: number
        }
        Relationships: [
          {
            foreignKeyName: "factura_items_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "factura_items_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      facturas: {
        Row: {
          cliente_proveedor_id: string | null
          concepto: string | null
          created_at: string
          created_by: string
          estado: Database["public"]["Enums"]["estado_factura"]
          fecha_emision: string
          fecha_vencimiento: string | null
          id: string
          iva_total: number
          neto: number
          notas: string | null
          numero: number
          percepciones_total: number
          punto_venta: number
          retenciones_total: number
          tipo: Database["public"]["Enums"]["tipo_factura"]
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_proveedor_id?: string | null
          concepto?: string | null
          created_at?: string
          created_by?: string
          estado?: Database["public"]["Enums"]["estado_factura"]
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          iva_total?: number
          neto?: number
          notas?: string | null
          numero: number
          percepciones_total?: number
          punto_venta?: number
          retenciones_total?: number
          tipo: Database["public"]["Enums"]["tipo_factura"]
          total?: number
          updated_at?: string
        }
        Update: {
          cliente_proveedor_id?: string | null
          concepto?: string | null
          created_at?: string
          created_by?: string
          estado?: Database["public"]["Enums"]["estado_factura"]
          fecha_emision?: string
          fecha_vencimiento?: string | null
          id?: string
          iva_total?: number
          neto?: number
          notas?: string | null
          numero?: number
          percepciones_total?: number
          punto_venta?: number
          retenciones_total?: number
          tipo?: Database["public"]["Enums"]["tipo_factura"]
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facturas_cliente_proveedor_id_fkey"
            columns: ["cliente_proveedor_id"]
            isOneToOne: false
            referencedRelation: "clientes_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_activo_imagenes: {
        Row: {
          activo_id: string
          created_at: string
          es_documento: boolean
          es_principal: boolean
          id: string
          nombre_archivo: string | null
          orden: number
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo_id: string
          created_at?: string
          es_documento?: boolean
          es_principal?: boolean
          id?: string
          nombre_archivo?: string | null
          orden?: number
          path: string
          user_id: string
        }
        Update: {
          activo_id?: string
          created_at?: string
          es_documento?: boolean
          es_principal?: boolean
          id?: string
          nombre_archivo?: string | null
          orden?: number
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_activo_imagenes_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_activos: {
        Row: {
          anio: number | null
          created_at: string
          estado: string
          fecha_compra: string | null
          fecha_lectura_uso: string | null
          id: string
          lectura_uso: number | null
          mantenimiento: string | null
          marca: string | null
          modelo: string | null
          moneda_compra: string
          nombre: string
          numero_serie: string | null
          observaciones: string | null
          proximo_service: string | null
          responsable: string | null
          responsable_empleado_id: string | null
          tipo: string
          ubicacion: string | null
          unidad_uso: string | null
          updated_at: string
          user_id: string
          valor_compra: number | null
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          created_at?: string
          estado?: string
          fecha_compra?: string | null
          fecha_lectura_uso?: string | null
          id?: string
          lectura_uso?: number | null
          mantenimiento?: string | null
          marca?: string | null
          modelo?: string | null
          moneda_compra?: string
          nombre: string
          numero_serie?: string | null
          observaciones?: string | null
          proximo_service?: string | null
          responsable?: string | null
          responsable_empleado_id?: string | null
          tipo?: string
          ubicacion?: string | null
          unidad_uso?: string | null
          updated_at?: string
          user_id: string
          valor_compra?: number | null
        }
        Update: {
          anio?: number | null
          created_at?: string
          estado?: string
          fecha_compra?: string | null
          fecha_lectura_uso?: string | null
          id?: string
          lectura_uso?: number | null
          mantenimiento?: string | null
          marca?: string | null
          modelo?: string | null
          moneda_compra?: string
          nombre?: string
          numero_serie?: string | null
          observaciones?: string | null
          proximo_service?: string | null
          responsable?: string | null
          responsable_empleado_id?: string | null
          tipo?: string
          ubicacion?: string | null
          unidad_uso?: string | null
          updated_at?: string
          user_id?: string
          valor_compra?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_activos_responsable_empleado_id_fkey"
            columns: ["responsable_empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_asistencias: {
        Row: {
          codigo: string
          created_at: string
          empleado_id: string
          fecha: string
          id: string
          observaciones: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string
          empleado_id: string
          fecha: string
          id?: string
          observaciones?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          codigo?: string
          created_at?: string
          empleado_id?: string
          fecha?: string
          id?: string
          observaciones?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_asistencias_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_auditoria: {
        Row: {
          created_at: string
          datos_anteriores: Json | null
          datos_nuevos: Json | null
          id: string
          operacion: string
          registro_id: string | null
          tabla: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datos_anteriores?: Json | null
          datos_nuevos?: Json | null
          id?: string
          operacion: string
          registro_id?: string | null
          tabla: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          datos_anteriores?: Json | null
          datos_nuevos?: Json | null
          id?: string
          operacion?: string
          registro_id?: string | null
          tabla?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fema_bonos_campana: {
        Row: {
          anio: number
          base_facturado: number
          campana: string
          created_at: string
          criterio: string
          empleado_id: string | null
          estado: string
          hectareas: number
          id: string
          metros_bolsa: number
          monto_fijo: number
          monto_total: number
          observaciones: string | null
          porcentaje: number
          updated_at: string
          user_id: string
          valor_ha: number
          valor_metro: number
        }
        ComputedFields: never
        Insert: {
          anio?: number
          base_facturado?: number
          campana: string
          created_at?: string
          criterio?: string
          empleado_id?: string | null
          estado?: string
          hectareas?: number
          id?: string
          metros_bolsa?: number
          monto_fijo?: number
          monto_total?: number
          observaciones?: string | null
          porcentaje?: number
          updated_at?: string
          user_id?: string
          valor_ha?: number
          valor_metro?: number
        }
        Update: {
          anio?: number
          base_facturado?: number
          campana?: string
          created_at?: string
          criterio?: string
          empleado_id?: string | null
          estado?: string
          hectareas?: number
          id?: string
          metros_bolsa?: number
          monto_fijo?: number
          monto_total?: number
          observaciones?: string | null
          porcentaje?: number
          updated_at?: string
          user_id?: string
          valor_ha?: number
          valor_metro?: number
        }
        Relationships: [
          {
            foreignKeyName: "fema_bonos_campana_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_caja_mov: {
        Row: {
          concepto: string | null
          created_at: string
          cuenta_id: string
          fecha: string
          id: string
          monto: number
          mov_fondo_id: string | null
          movimiento_pago_id: string | null
          saldo_resultante: number | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concepto?: string | null
          created_at?: string
          cuenta_id: string
          fecha?: string
          id?: string
          monto: number
          mov_fondo_id?: string | null
          movimiento_pago_id?: string | null
          saldo_resultante?: number | null
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          concepto?: string | null
          created_at?: string
          cuenta_id?: string
          fecha?: string
          id?: string
          monto?: number
          mov_fondo_id?: string | null
          movimiento_pago_id?: string | null
          saldo_resultante?: number | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_caja_mov_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "fema_cuentas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_caja_mov_mov_fondo_id_fkey"
            columns: ["mov_fondo_id"]
            isOneToOne: false
            referencedRelation: "fema_mov_fondos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_caja_mov_movimiento_pago_id_fkey"
            columns: ["movimiento_pago_id"]
            isOneToOne: false
            referencedRelation: "fema_movimientos_pago"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_cc_gonzalo: {
        Row: {
          adjuntos: string[]
          concepto: string
          created_at: string
          fecha: string
          id: string
          importe: number
          observaciones: string | null
          proveedor: string | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjuntos?: string[]
          concepto: string
          created_at?: string
          fecha?: string
          id?: string
          importe: number
          observaciones?: string | null
          proveedor?: string | null
          tipo: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          adjuntos?: string[]
          concepto?: string
          created_at?: string
          fecha?: string
          id?: string
          importe?: number
          observaciones?: string | null
          proveedor?: string | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_clientes: {
        Row: {
          codigo: string | null
          condicion_iva: string | null
          cp: string | null
          created_at: string
          cuit: string | null
          domicilio: string | null
          email: string | null
          id: string
          iibb: string | null
          localidad: string | null
          nombre: string
          observaciones: string | null
          provincia: string | null
          telefono: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          condicion_iva?: string | null
          cp?: string | null
          created_at?: string
          cuit?: string | null
          domicilio?: string | null
          email?: string | null
          id?: string
          iibb?: string | null
          localidad?: string | null
          nombre: string
          observaciones?: string | null
          provincia?: string | null
          telefono?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          codigo?: string | null
          condicion_iva?: string | null
          cp?: string | null
          created_at?: string
          cuit?: string | null
          domicilio?: string | null
          email?: string | null
          id?: string
          iibb?: string | null
          localidad?: string | null
          nombre?: string
          observaciones?: string | null
          provincia?: string | null
          telefono?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_combustible: {
        Row: {
          activo_id: string | null
          anio: number | null
          co2: number | null
          created_at: string
          doc_compra_id: string | null
          equipo_id: string | null
          fecha: string
          horas: number | null
          id: string
          itc: number | null
          kilometros: number | null
          litros: number
          mes: number | null
          observaciones: string | null
          precio_litro: number | null
          producto: string
          total: number
          trabajo: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo_id?: string | null
          anio?: never
          co2?: number | null
          created_at?: string
          doc_compra_id?: string | null
          equipo_id?: string | null
          fecha: string
          horas?: number | null
          id?: string
          itc?: number | null
          kilometros?: number | null
          litros: number
          mes?: never
          observaciones?: string | null
          precio_litro?: number | null
          producto: string
          total?: number
          trabajo?: string | null
          user_id: string
        }
        Update: {
          activo_id?: string | null
          anio?: never
          co2?: number | null
          created_at?: string
          doc_compra_id?: string | null
          equipo_id?: string | null
          fecha?: string
          horas?: number | null
          id?: string
          itc?: number | null
          kilometros?: number | null
          litros?: number
          mes?: never
          observaciones?: string | null
          precio_litro?: number | null
          producto?: string
          total?: number
          trabajo?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_combustible_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_combustible_doc_compra_id_fkey"
            columns: ["doc_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_doc_compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_combustible_equipo_id_fkey"
            columns: ["equipo_id"]
            isOneToOne: false
            referencedRelation: "fema_equipos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_compra_activos: {
        Row: {
          activo_id: string
          created_at: string
          factura_compra_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo_id: string
          created_at?: string
          factura_compra_id: string
          id?: string
          user_id: string
        }
        Update: {
          activo_id?: string
          created_at?: string
          factura_compra_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_compra_activos_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_compra_activos_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_compra_activos_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
        ]
      }
      fema_creditos: {
        Row: {
          acreedor: string
          cantidad_cuotas: number
          created_at: string
          descripcion: string | null
          fecha_primera_cuota: string
          id: string
          monto_total: number
          observaciones: string | null
          tasa: number | null
          updated_at: string
          user_id: string
          valor_cuota: number
        }
        ComputedFields: never
        Insert: {
          acreedor: string
          cantidad_cuotas?: number
          created_at?: string
          descripcion?: string | null
          fecha_primera_cuota: string
          id?: string
          monto_total?: number
          observaciones?: string | null
          tasa?: number | null
          updated_at?: string
          user_id: string
          valor_cuota?: number
        }
        Update: {
          acreedor?: string
          cantidad_cuotas?: number
          created_at?: string
          descripcion?: string | null
          fecha_primera_cuota?: string
          id?: string
          monto_total?: number
          observaciones?: string | null
          tasa?: number | null
          updated_at?: string
          user_id?: string
          valor_cuota?: number
        }
        Relationships: []
      }
      fema_creditos_cuotas: {
        Row: {
          created_at: string
          credito_id: string
          estado: string
          fecha_pago: string | null
          fecha_vencimiento: string
          forma_pago: string | null
          id: string
          monto: number
          numero_cuota: number
          observaciones: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credito_id: string
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento: string
          forma_pago?: string | null
          id?: string
          monto?: number
          numero_cuota: number
          observaciones?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credito_id?: string
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento?: string
          forma_pago?: string | null
          id?: string
          monto?: number
          numero_cuota?: number
          observaciones?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_creditos_cuotas_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "fema_creditos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_cuentas_bancarias: {
        Row: {
          activa: boolean
          alias: string | null
          banco: string
          cbu: string | null
          created_at: string
          id: string
          numero_cuenta: string | null
          observaciones: string | null
          rescate: string | null
          saldo: number
          tipo_cuenta: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          alias?: string | null
          banco: string
          cbu?: string | null
          created_at?: string
          id?: string
          numero_cuenta?: string | null
          observaciones?: string | null
          rescate?: string | null
          saldo?: number
          tipo_cuenta?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activa?: boolean
          alias?: string | null
          banco?: string
          cbu?: string | null
          created_at?: string
          id?: string
          numero_cuenta?: string | null
          observaciones?: string | null
          rescate?: string | null
          saldo?: number
          tipo_cuenta?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_doc_compra_activos: {
        Row: {
          activo_id: string
          created_at: string
          doc_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo_id: string
          created_at?: string
          doc_id: string
          id?: string
          user_id: string
        }
        Update: {
          activo_id?: string
          created_at?: string
          doc_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_doc_compra_activos_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compra_activos_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "fema_doc_compras"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_doc_compra_archivos: {
        Row: {
          created_at: string
          cuota_id: string | null
          doc_id: string
          es_documento: boolean
          id: string
          nombre_archivo: string | null
          orden: number
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuota_id?: string | null
          doc_id: string
          es_documento?: boolean
          id?: string
          nombre_archivo?: string | null
          orden?: number
          path: string
          user_id?: string
        }
        Update: {
          created_at?: string
          cuota_id?: string | null
          doc_id?: string
          es_documento?: boolean
          id?: string
          nombre_archivo?: string | null
          orden?: number
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_doc_compra_archivos_cuota_id_fkey"
            columns: ["cuota_id"]
            isOneToOne: false
            referencedRelation: "fema_doc_compra_cuotas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compra_archivos_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "fema_doc_compras"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_doc_compra_cuotas: {
        Row: {
          created_at: string
          cuenta_id: string | null
          doc_id: string
          estado: string
          fecha_pago: string | null
          fecha_vencimiento: string
          forma_pago: string | null
          id: string
          imagen_path: string | null
          moneda: string
          monto: number
          movimiento_pago_id: string | null
          numero_cuota: number
          numero_pagare: string | null
          observaciones: string | null
          sin_caja: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuenta_id?: string | null
          doc_id: string
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento: string
          forma_pago?: string | null
          id?: string
          imagen_path?: string | null
          moneda?: string
          monto?: number
          movimiento_pago_id?: string | null
          numero_cuota?: number
          numero_pagare?: string | null
          observaciones?: string | null
          sin_caja?: boolean
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          cuenta_id?: string | null
          doc_id?: string
          estado?: string
          fecha_pago?: string | null
          fecha_vencimiento?: string
          forma_pago?: string | null
          id?: string
          imagen_path?: string | null
          moneda?: string
          monto?: number
          movimiento_pago_id?: string | null
          numero_cuota?: number
          numero_pagare?: string | null
          observaciones?: string | null
          sin_caja?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_doc_compra_cuotas_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "fema_cuentas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compra_cuotas_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "fema_doc_compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compra_cuotas_movimiento_pago_id_fkey"
            columns: ["movimiento_pago_id"]
            isOneToOne: false
            referencedRelation: "fema_movimientos_pago"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_doc_compras: {
        Row: {
          activo_id: string | null
          anio: number | null
          bien_descripcion: string
          cantidad_cuotas: number
          cotizacion_usd: number | null
          created_at: string
          entrega: number
          estado: string
          factura_compra_id: string | null
          fecha: string
          forma_pago: string | null
          id: string
          mes: number | null
          moneda: string
          monto_total: number
          numero: string | null
          observaciones: string | null
          proveedor_id: string | null
          proveedor_nombre: string | null
          tipo_documento: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo_id?: string | null
          anio?: number | null
          bien_descripcion: string
          cantidad_cuotas?: number
          cotizacion_usd?: number | null
          created_at?: string
          entrega?: number
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          forma_pago?: string | null
          id?: string
          mes?: number | null
          moneda?: string
          monto_total?: number
          numero?: string | null
          observaciones?: string | null
          proveedor_id?: string | null
          proveedor_nombre?: string | null
          tipo_documento?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          activo_id?: string | null
          anio?: number | null
          bien_descripcion?: string
          cantidad_cuotas?: number
          cotizacion_usd?: number | null
          created_at?: string
          entrega?: number
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          forma_pago?: string | null
          id?: string
          mes?: number | null
          moneda?: string
          monto_total?: number
          numero?: string | null
          observaciones?: string | null
          proveedor_id?: string | null
          proveedor_nombre?: string | null
          tipo_documento?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_doc_compras_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compras_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_doc_compras_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_doc_compras_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "fema_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_empleado_carnets: {
        Row: {
          autoridad: string | null
          categorias: string | null
          created_at: string
          empleado_id: string
          fecha_emision: string | null
          fecha_vencimiento: string
          id: string
          imagen_path: string | null
          numero: string | null
          observaciones: string | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          autoridad?: string | null
          categorias?: string | null
          created_at?: string
          empleado_id: string
          fecha_emision?: string | null
          fecha_vencimiento: string
          id?: string
          imagen_path?: string | null
          numero?: string | null
          observaciones?: string | null
          tipo: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          autoridad?: string | null
          categorias?: string | null
          created_at?: string
          empleado_id?: string
          fecha_emision?: string | null
          fecha_vencimiento?: string
          id?: string
          imagen_path?: string | null
          numero?: string | null
          observaciones?: string | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_empleado_carnets_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_empleado_prestamo_mov: {
        Row: {
          created_at: string
          cuenta_id: string | null
          empleado_id: string
          fecha: string
          id: string
          monto: number
          observaciones: string | null
          pago_id: string | null
          prestamo_id: string
          tipo: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuenta_id?: string | null
          empleado_id: string
          fecha?: string
          id?: string
          monto?: number
          observaciones?: string | null
          pago_id?: string | null
          prestamo_id: string
          tipo?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          cuenta_id?: string | null
          empleado_id?: string
          fecha?: string
          id?: string
          monto?: number
          observaciones?: string | null
          pago_id?: string | null
          prestamo_id?: string
          tipo?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_empleado_prestamo_mov_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "fema_cuentas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_empleado_prestamo_mov_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_empleado_prestamo_mov_pago_id_fkey"
            columns: ["pago_id"]
            isOneToOne: false
            referencedRelation: "fema_pagos_empleado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_empleado_prestamo_mov_prestamo_id_fkey"
            columns: ["prestamo_id"]
            isOneToOne: false
            referencedRelation: "fema_empleado_prestamos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_empleado_prestamos: {
        Row: {
          anio: number | null
          concepto: string
          created_at: string
          cuotas: number
          descontable: boolean
          detalle: string | null
          empleado_id: string
          estado: string
          factura_compra_id: string | null
          fecha: string
          id: string
          mes: number | null
          monto: number
          observaciones: string | null
          updated_at: string
          user_id: string | null
          valor_cuota: number
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          concepto: string
          created_at?: string
          cuotas?: number
          descontable?: boolean
          detalle?: string | null
          empleado_id: string
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          monto?: number
          observaciones?: string | null
          updated_at?: string
          user_id?: string | null
          valor_cuota?: number
        }
        Update: {
          anio?: number | null
          concepto?: string
          created_at?: string
          cuotas?: number
          descontable?: boolean
          detalle?: string | null
          empleado_id?: string
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          monto?: number
          observaciones?: string | null
          updated_at?: string
          user_id?: string | null
          valor_cuota?: number
        }
        Relationships: [
          {
            foreignKeyName: "fema_empleado_prestamos_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_empleado_prestamos_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_empleado_prestamos_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
        ]
      }
      fema_empleado_tarifas_historial: {
        Row: {
          anterior: Json | null
          empleado_id: string
          id: string
          motivo: string
          nuevo: NonNullable<Json>
          registrado_at: string
          user_id: string | null
          vigente_desde: string
        }
        ComputedFields: never
        Insert: {
          anterior?: Json | null
          empleado_id: string
          id?: string
          motivo: string
          nuevo: NonNullable<Json>
          registrado_at?: string
          user_id?: string | null
          vigente_desde?: string
        }
        Update: {
          anterior?: Json | null
          empleado_id?: string
          id?: string
          motivo?: string
          nuevo?: NonNullable<Json>
          registrado_at?: string
          user_id?: string | null
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_empleado_tarifas_historial_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_empleados: {
        Row: {
          activo: boolean | null
          alias_cbu: string | null
          banco: string | null
          cargo: string | null
          cbu: string | null
          contacto_emergencia: string | null
          created_at: string
          cuil: string | null
          dni: string | null
          dni_dorso_path: string | null
          dni_frente_path: string | null
          domicilio: string | null
          email: string | null
          fecha_ingreso: string | null
          fecha_nacimiento: string | null
          forma_pago: string | null
          foto_path: string | null
          frecuencia_pago: string | null
          funcion: string | null
          id: string
          importe_periodo: number
          maquinaria: string | null
          motivo_cambio_tarifa: string | null
          nombre: string
          obra_social: string | null
          observaciones: string | null
          sueldo_bruto: number | null
          tareas: string | null
          telefono: string | null
          tipo_contratacion: string | null
          titular_cuenta: string | null
          updated_at: string
          user_id: string
          valor_hectarea: number
          valor_hora: number | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean | null
          alias_cbu?: string | null
          banco?: string | null
          cargo?: string | null
          cbu?: string | null
          contacto_emergencia?: string | null
          created_at?: string
          cuil?: string | null
          dni?: string | null
          dni_dorso_path?: string | null
          dni_frente_path?: string | null
          domicilio?: string | null
          email?: string | null
          fecha_ingreso?: string | null
          fecha_nacimiento?: string | null
          forma_pago?: string | null
          foto_path?: string | null
          frecuencia_pago?: string | null
          funcion?: string | null
          id?: string
          importe_periodo?: number
          maquinaria?: string | null
          motivo_cambio_tarifa?: string | null
          nombre: string
          obra_social?: string | null
          observaciones?: string | null
          sueldo_bruto?: number | null
          tareas?: string | null
          telefono?: string | null
          tipo_contratacion?: string | null
          titular_cuenta?: string | null
          updated_at?: string
          user_id: string
          valor_hectarea?: number
          valor_hora?: number | null
        }
        Update: {
          activo?: boolean | null
          alias_cbu?: string | null
          banco?: string | null
          cargo?: string | null
          cbu?: string | null
          contacto_emergencia?: string | null
          created_at?: string
          cuil?: string | null
          dni?: string | null
          dni_dorso_path?: string | null
          dni_frente_path?: string | null
          domicilio?: string | null
          email?: string | null
          fecha_ingreso?: string | null
          fecha_nacimiento?: string | null
          forma_pago?: string | null
          foto_path?: string | null
          frecuencia_pago?: string | null
          funcion?: string | null
          id?: string
          importe_periodo?: number
          maquinaria?: string | null
          motivo_cambio_tarifa?: string | null
          nombre?: string
          obra_social?: string | null
          observaciones?: string | null
          sueldo_bruto?: number | null
          tareas?: string | null
          telefono?: string | null
          tipo_contratacion?: string | null
          titular_cuenta?: string | null
          updated_at?: string
          user_id?: string
          valor_hectarea?: number
          valor_hora?: number | null
        }
        Relationships: []
      }
      fema_equipos: {
        Row: {
          created_at: string
          estado: string
          id: string
          interno: string | null
          nombre: string
          observaciones: string | null
          tenencia: string
          tipo: string
          transportista: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estado?: string
          id?: string
          interno?: string | null
          nombre: string
          observaciones?: string | null
          tenencia?: string
          tipo?: string
          transportista?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          estado?: string
          id?: string
          interno?: string | null
          nombre?: string
          observaciones?: string | null
          tenencia?: string
          tipo?: string
          transportista?: string | null
          user_id?: string
        }
        Relationships: []
      }
      fema_estimaciones: {
        Row: {
          cliente_id: string | null
          created_at: string
          descripcion: string | null
          estado: string
          fecha_estimada: string
          id: string
          monto: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_estimada: string
          id?: string
          monto?: number
          user_id: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          descripcion?: string | null
          estado?: string
          fecha_estimada?: string
          id?: string
          monto?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_estimaciones_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "fema_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_facturas_compra: {
        Row: {
          anio: number | null
          categoria: Database["public"]["Enums"]["categoria_compra"] | null
          created_at: string
          descripcion: string | null
          empleado_id: string | null
          empleados_ids: string[]
          estado: Database["public"]["Enums"]["estado_factura_compra"] | null
          fecha: string
          fecha_pago: string | null
          forma_pago: string | null
          id: string
          imagen_path: string | null
          impuestos_internos: number | null
          iva_105: number | null
          iva_21: number | null
          litros: number | null
          mes: number | null
          neto: number | null
          numero: string | null
          observaciones: string | null
          otros_impuestos: number | null
          percepciones: number | null
          producto: string | null
          proveedor_id: string | null
          sin_caja: boolean
          tipo: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante: string | null
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: never
          categoria?: Database["public"]["Enums"]["categoria_compra"] | null
          created_at?: string
          descripcion?: string | null
          empleado_id?: string | null
          empleados_ids?: string[]
          estado?: Database["public"]["Enums"]["estado_factura_compra"] | null
          fecha: string
          fecha_pago?: string | null
          forma_pago?: string | null
          id?: string
          imagen_path?: string | null
          impuestos_internos?: number | null
          iva_105?: number | null
          iva_21?: number | null
          litros?: number | null
          mes?: never
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          otros_impuestos?: number | null
          percepciones?: number | null
          producto?: string | null
          proveedor_id?: string | null
          sin_caja?: boolean
          tipo?: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante?: string | null
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: never
          categoria?: Database["public"]["Enums"]["categoria_compra"] | null
          created_at?: string
          descripcion?: string | null
          empleado_id?: string | null
          empleados_ids?: string[]
          estado?: Database["public"]["Enums"]["estado_factura_compra"] | null
          fecha?: string
          fecha_pago?: string | null
          forma_pago?: string | null
          id?: string
          imagen_path?: string | null
          impuestos_internos?: number | null
          iva_105?: number | null
          iva_21?: number | null
          litros?: number | null
          mes?: never
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          otros_impuestos?: number | null
          percepciones?: number | null
          producto?: string | null
          proveedor_id?: string | null
          sin_caja?: boolean
          tipo?: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante?: string | null
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_facturas_compra_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_facturas_compra_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "fema_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_facturas_venta: {
        Row: {
          anio: number | null
          categoria: string | null
          cliente_id: string | null
          condicion_pago: string | null
          created_at: string
          cultivo: string | null
          estado: Database["public"]["Enums"]["estado_factura_venta"] | null
          fecha: string
          fecha_cobro: string | null
          forma_cobro: string | null
          hectareas: number | null
          id: string
          imagen_path: string | null
          iva_105: number | null
          iva_21: number | null
          mes: number | null
          metros_bolsa: number | null
          neto: number | null
          numero: string | null
          observaciones: string | null
          percepciones: number | null
          precio_ha: number | null
          precio_metro: number | null
          tipo: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante: string | null
          total: number
          trabajo: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: never
          categoria?: string | null
          cliente_id?: string | null
          condicion_pago?: string | null
          created_at?: string
          cultivo?: string | null
          estado?: Database["public"]["Enums"]["estado_factura_venta"] | null
          fecha: string
          fecha_cobro?: string | null
          forma_cobro?: string | null
          hectareas?: number | null
          id?: string
          imagen_path?: string | null
          iva_105?: number | null
          iva_21?: number | null
          mes?: never
          metros_bolsa?: number | null
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          percepciones?: number | null
          precio_ha?: number | null
          precio_metro?: number | null
          tipo?: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante?: string | null
          total?: number
          trabajo?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: never
          categoria?: string | null
          cliente_id?: string | null
          condicion_pago?: string | null
          created_at?: string
          cultivo?: string | null
          estado?: Database["public"]["Enums"]["estado_factura_venta"] | null
          fecha?: string
          fecha_cobro?: string | null
          forma_cobro?: string | null
          hectareas?: number | null
          id?: string
          imagen_path?: string | null
          iva_105?: number | null
          iva_21?: number | null
          mes?: never
          metros_bolsa?: number | null
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          percepciones?: number | null
          precio_ha?: number | null
          precio_metro?: number | null
          tipo?: Database["public"]["Enums"]["tipo_factura"]
          tipo_comprobante?: string | null
          total?: number
          trabajo?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_facturas_venta_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "fema_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_gastos_fijos: {
        Row: {
          activo: boolean
          categoria: string
          concepto: string
          created_at: string
          dia_vencimiento: number | null
          id: string
          mes_fin: string | null
          mes_inicio: string
          monto_mensual: number
          observaciones: string | null
          proveedor_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          categoria?: string
          concepto: string
          created_at?: string
          dia_vencimiento?: number | null
          id?: string
          mes_fin?: string | null
          mes_inicio: string
          monto_mensual?: number
          observaciones?: string | null
          proveedor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activo?: boolean
          categoria?: string
          concepto?: string
          created_at?: string
          dia_vencimiento?: number | null
          id?: string
          mes_fin?: string | null
          mes_inicio?: string
          monto_mensual?: number
          observaciones?: string | null
          proveedor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_gastos_fijos_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "fema_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_gastos_fijos_mov: {
        Row: {
          anio: number
          caja_mov_id: string | null
          created_at: string
          cuenta_id: string | null
          fecha_pago: string | null
          fecha_vencimiento: string | null
          forma_pago: string | null
          gasto_fijo_id: string
          id: string
          mes: number
          monto: number
          observaciones: string | null
          pagado: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio: number
          caja_mov_id?: string | null
          created_at?: string
          cuenta_id?: string | null
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          forma_pago?: string | null
          gasto_fijo_id: string
          id?: string
          mes: number
          monto?: number
          observaciones?: string | null
          pagado?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: number
          caja_mov_id?: string | null
          created_at?: string
          cuenta_id?: string | null
          fecha_pago?: string | null
          fecha_vencimiento?: string | null
          forma_pago?: string | null
          gasto_fijo_id?: string
          id?: string
          mes?: number
          monto?: number
          observaciones?: string | null
          pagado?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_gastos_fijos_mov_gasto_fijo_id_fkey"
            columns: ["gasto_fijo_id"]
            isOneToOne: false
            referencedRelation: "fema_gastos_fijos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_horas_trabajadas: {
        Row: {
          anio: number | null
          created_at: string
          empleado_id: string | null
          fecha: string
          horas: number
          id: string
          importe_jornada: number | null
          mes: number | null
          observaciones: string | null
          referencia: string | null
          tarea: string | null
          tarifa_aplicada: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          created_at?: string
          empleado_id?: string | null
          fecha: string
          horas?: number
          id?: string
          importe_jornada?: number | null
          mes?: number | null
          observaciones?: string | null
          referencia?: string | null
          tarea?: string | null
          tarifa_aplicada?: Json | null
          user_id: string
        }
        Update: {
          anio?: number | null
          created_at?: string
          empleado_id?: string | null
          fecha?: string
          horas?: number
          id?: string
          importe_jornada?: number | null
          mes?: number | null
          observaciones?: string | null
          referencia?: string | null
          tarea?: string | null
          tarifa_aplicada?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_horas_trabajadas_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_impuestos: {
        Row: {
          anio: number
          created_at: string
          ganancias_estimadas: number | null
          id: string
          ingresos_brutos: number | null
          iva_credito: number | null
          iva_debito: number | null
          mes: number
          periodo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio: number
          created_at?: string
          ganancias_estimadas?: number | null
          id?: string
          ingresos_brutos?: number | null
          iva_credito?: number | null
          iva_debito?: number | null
          mes: number
          periodo: string
          user_id: string
        }
        Update: {
          anio?: number
          created_at?: string
          ganancias_estimadas?: number | null
          id?: string
          ingresos_brutos?: number | null
          iva_credito?: number | null
          iva_debito?: number | null
          mes?: number
          periodo?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_imputaciones: {
        Row: {
          anio: number | null
          created_at: string
          factura_compra_id: string | null
          factura_venta_id: string | null
          fecha: string
          id: string
          mes: number | null
          monto: number
          movimiento_pago_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          created_at?: string
          factura_compra_id?: string | null
          factura_venta_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          monto: number
          movimiento_pago_id: string
          user_id: string
        }
        Update: {
          anio?: number | null
          created_at?: string
          factura_compra_id?: string | null
          factura_venta_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          monto?: number
          movimiento_pago_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_imputaciones_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_imputaciones_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_imputaciones_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_venta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_imputaciones_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_venta"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_imputaciones_movimiento_pago_id_fkey"
            columns: ["movimiento_pago_id"]
            isOneToOne: false
            referencedRelation: "fema_movimientos_pago"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_liquidacion_ha: {
        Row: {
          categoria: string | null
          confirmacion_mail: string | null
          created_at: string
          detalle: string | null
          empleado_id: string | null
          factura_venta_id: string | null
          fecha: string | null
          hectareas: number
          id: string
          importe: number
          origen_factura: boolean
          pago_id: string | null
          planilla_id: string | null
          updated_at: string
          user_id: string
          valor_ha: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          confirmacion_mail?: string | null
          created_at?: string
          detalle?: string | null
          empleado_id?: string | null
          factura_venta_id?: string | null
          fecha?: string | null
          hectareas?: number
          id?: string
          importe?: number
          origen_factura?: boolean
          pago_id?: string | null
          planilla_id?: string | null
          updated_at?: string
          user_id: string
          valor_ha?: number
        }
        Update: {
          categoria?: string | null
          confirmacion_mail?: string | null
          created_at?: string
          detalle?: string | null
          empleado_id?: string | null
          factura_venta_id?: string | null
          fecha?: string | null
          hectareas?: number
          id?: string
          importe?: number
          origen_factura?: boolean
          pago_id?: string | null
          planilla_id?: string | null
          updated_at?: string
          user_id?: string
          valor_ha?: number
        }
        Relationships: [
          {
            foreignKeyName: "fema_liquidacion_ha_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_liquidacion_ha_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_venta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_liquidacion_ha_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_venta"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_liquidacion_ha_pago_id_fkey"
            columns: ["pago_id"]
            isOneToOne: false
            referencedRelation: "fema_pagos_empleado"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_liquidacion_ha_planilla_id_fkey"
            columns: ["planilla_id"]
            isOneToOne: false
            referencedRelation: "fema_planillas_bolsero"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_liquidaciones_terceros: {
        Row: {
          calculo: string
          conceptos: NonNullable<Json>
          contratista: string
          contratista_clave: string | null
          created_at: string
          equipo_ids: string[]
          factura_compra_id: string | null
          fecha: string
          id: string
          metros: number
          observaciones: string | null
          parametros: NonNullable<Json>
          periodo_desde: string | null
          periodo_hasta: string | null
          planilla_ids: string[]
          proveedor_id: string | null
          total: number
          updated_at: string
          user_id: string
          viajes: number
        }
        ComputedFields: never
        Insert: {
          calculo?: string
          conceptos?: NonNullable<Json>
          contratista: string
          contratista_clave?: string | null
          created_at?: string
          equipo_ids?: string[]
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          metros?: number
          observaciones?: string | null
          parametros?: NonNullable<Json>
          periodo_desde?: string | null
          periodo_hasta?: string | null
          planilla_ids?: string[]
          proveedor_id?: string | null
          total?: number
          updated_at?: string
          user_id?: string
          viajes?: number
        }
        Update: {
          calculo?: string
          conceptos?: NonNullable<Json>
          contratista?: string
          contratista_clave?: string | null
          created_at?: string
          equipo_ids?: string[]
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          metros?: number
          observaciones?: string | null
          parametros?: NonNullable<Json>
          periodo_desde?: string | null
          periodo_hasta?: string | null
          planilla_ids?: string[]
          proveedor_id?: string | null
          total?: number
          updated_at?: string
          user_id?: string
          viajes?: number
        }
        Relationships: [
          {
            foreignKeyName: "fema_liquidaciones_terceros_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_liquidaciones_terceros_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
        ]
      }
      fema_medios_pago: {
        Row: {
          created_at: string
          id: string
          nombre: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nombre: string
          tipo: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nombre?: string
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_mensajes: {
        Row: {
          autor_id: string | null
          autor_nombre: string | null
          created_at: string
          destinatario_id: string | null
          id: string
          prioridad: string
          resuelto: boolean
          resuelto_at: string | null
          resuelto_por: string | null
          texto: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string | null
          autor_nombre?: string | null
          created_at?: string
          destinatario_id?: string | null
          id?: string
          prioridad?: string
          resuelto?: boolean
          resuelto_at?: string | null
          resuelto_por?: string | null
          texto: string
          updated_at?: string
        }
        Update: {
          autor_id?: string | null
          autor_nombre?: string | null
          created_at?: string
          destinatario_id?: string | null
          id?: string
          prioridad?: string
          resuelto?: boolean
          resuelto_at?: string | null
          resuelto_por?: string | null
          texto?: string
          updated_at?: string
        }
        Relationships: []
      }
      fema_mov_fondos: {
        Row: {
          anio: number
          created_at: string
          destino_id: string | null
          fecha: string
          id: string
          mes: number
          monto: number
          observaciones: string | null
          origen_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number
          created_at?: string
          destino_id?: string | null
          fecha?: string
          id?: string
          mes?: number
          monto?: number
          observaciones?: string | null
          origen_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: number
          created_at?: string
          destino_id?: string | null
          fecha?: string
          id?: string
          mes?: number
          monto?: number
          observaciones?: string | null
          origen_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_mov_fondos_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "fema_cuentas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_mov_fondos_origen_id_fkey"
            columns: ["origen_id"]
            isOneToOne: false
            referencedRelation: "fema_cuentas_bancarias"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_movimientos_pago: {
        Row: {
          anio: number
          banco: string | null
          contraparte: string | null
          created_at: string
          direccion: string
          echeq_origen_id: string | null
          estado: string
          factura_compra_id: string | null
          factura_venta_id: string | null
          fecha_emision: string
          id: string
          instrumento: string
          mes: number
          monto: number
          numero: string | null
          observaciones: string | null
          tipo_movimiento: string
          updated_at: string
          user_id: string
          vencimiento: string | null
        }
        ComputedFields: never
        Insert: {
          anio?: number
          banco?: string | null
          contraparte?: string | null
          created_at?: string
          direccion: string
          echeq_origen_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          factura_venta_id?: string | null
          fecha_emision?: string
          id?: string
          instrumento: string
          mes?: number
          monto?: number
          numero?: string | null
          observaciones?: string | null
          tipo_movimiento: string
          updated_at?: string
          user_id: string
          vencimiento?: string | null
        }
        Update: {
          anio?: number
          banco?: string | null
          contraparte?: string | null
          created_at?: string
          direccion?: string
          echeq_origen_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          factura_venta_id?: string | null
          fecha_emision?: string
          id?: string
          instrumento?: string
          mes?: number
          monto?: number
          numero?: string | null
          observaciones?: string | null
          tipo_movimiento?: string
          updated_at?: string
          user_id?: string
          vencimiento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_movimientos_pago_echeq_origen_id_fkey"
            columns: ["echeq_origen_id"]
            isOneToOne: false
            referencedRelation: "fema_movimientos_pago"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_pagos_empleado: {
        Row: {
          anio: number | null
          bono_id: string | null
          created_at: string
          empleado_id: string | null
          estado: string
          factura_compra_id: string | null
          fecha: string
          forma_pago: string | null
          horas: number
          id: string
          mes: number | null
          modalidad: string
          monto: number
          observaciones: string | null
          periodo_desde: string | null
          periodo_hasta: string | null
          solicitud_id: string | null
          tareas: string | null
          tipo_pago: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          bono_id?: string | null
          created_at?: string
          empleado_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          forma_pago?: string | null
          horas?: number
          id?: string
          mes?: number | null
          modalidad?: string
          monto?: number
          observaciones?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          solicitud_id?: string | null
          tareas?: string | null
          tipo_pago?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: number | null
          bono_id?: string | null
          created_at?: string
          empleado_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          forma_pago?: string | null
          horas?: number
          id?: string
          mes?: number | null
          modalidad?: string
          monto?: number
          observaciones?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          solicitud_id?: string | null
          tareas?: string | null
          tipo_pago?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_pagos_empleado_bono_id_fkey"
            columns: ["bono_id"]
            isOneToOne: false
            referencedRelation: "fema_bonos_campana"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_pagos_empleado_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_pagos_empleado_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_pagos_empleado_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_pagos_empleado_solicitud_id_fkey"
            columns: ["solicitud_id"]
            isOneToOne: false
            referencedRelation: "fema_solicitudes_factura_empleado"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_periodos_cierre: {
        Row: {
          anio: number
          cerrado_por: string | null
          created_at: string
          id: string
          mes: number
          observaciones: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anio: number
          cerrado_por?: string | null
          created_at?: string
          id?: string
          mes: number
          observaciones?: string | null
          updated_at?: string
        }
        Update: {
          anio?: number
          cerrado_por?: string | null
          created_at?: string
          id?: string
          mes?: number
          observaciones?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fema_planilla_equipos: {
        Row: {
          activo_id: string | null
          chofer: string | null
          chofer_empleado_id: string | null
          created_at: string
          dominio: string | null
          equipo_id: string | null
          equipo_nombre: string
          es_tercero: boolean
          id: string
          metros_bolsa: number
          observaciones: string | null
          orden: number
          planilla_id: string
          updated_at: string
          user_id: string
          viajes: number
        }
        ComputedFields: never
        Insert: {
          activo_id?: string | null
          chofer?: string | null
          chofer_empleado_id?: string | null
          created_at?: string
          dominio?: string | null
          equipo_id?: string | null
          equipo_nombre: string
          es_tercero?: boolean
          id?: string
          metros_bolsa?: number
          observaciones?: string | null
          orden?: number
          planilla_id: string
          updated_at?: string
          user_id: string
          viajes?: number
        }
        Update: {
          activo_id?: string | null
          chofer?: string | null
          chofer_empleado_id?: string | null
          created_at?: string
          dominio?: string | null
          equipo_id?: string | null
          equipo_nombre?: string
          es_tercero?: boolean
          id?: string
          metros_bolsa?: number
          observaciones?: string | null
          orden?: number
          planilla_id?: string
          updated_at?: string
          user_id?: string
          viajes?: number
        }
        Relationships: [
          {
            foreignKeyName: "fema_planilla_equipos_activo_id_fkey"
            columns: ["activo_id"]
            isOneToOne: false
            referencedRelation: "fema_activos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planilla_equipos_chofer_empleado_id_fkey"
            columns: ["chofer_empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planilla_equipos_equipo_id_fkey"
            columns: ["equipo_id"]
            isOneToOne: false
            referencedRelation: "fema_equipos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planilla_equipos_planilla_id_fkey"
            columns: ["planilla_id"]
            isOneToOne: false
            referencedRelation: "fema_planillas_bolsero"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_planillas_bolsero: {
        Row: {
          anio: number | null
          bolsas: number[]
          bolsero_empleado_id: string | null
          bolsero_nombre: string | null
          cliente_id: string | null
          cliente_nombre: string | null
          created_at: string
          cultivo: string | null
          establecimiento: string | null
          estado: string
          factura_venta_id: string | null
          fecha: string
          hectareas: number | null
          hectareas_confirmadas_at: string | null
          hectareas_confirmadas_por: string | null
          id: string
          imagen_path: string | null
          lote: string | null
          mes: number | null
          observaciones: string | null
          picador_empleado_id: string | null
          total_metros: number
          total_viajes: number
          updated_at: string
          user_id: string
          zona: string | null
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          bolsas?: number[]
          bolsero_empleado_id?: string | null
          bolsero_nombre?: string | null
          cliente_id?: string | null
          cliente_nombre?: string | null
          created_at?: string
          cultivo?: string | null
          establecimiento?: string | null
          estado?: string
          factura_venta_id?: string | null
          fecha?: string
          hectareas?: number | null
          hectareas_confirmadas_at?: string | null
          hectareas_confirmadas_por?: string | null
          id?: string
          imagen_path?: string | null
          lote?: string | null
          mes?: number | null
          observaciones?: string | null
          picador_empleado_id?: string | null
          total_metros?: number
          total_viajes?: number
          updated_at?: string
          user_id: string
          zona?: string | null
        }
        Update: {
          anio?: number | null
          bolsas?: number[]
          bolsero_empleado_id?: string | null
          bolsero_nombre?: string | null
          cliente_id?: string | null
          cliente_nombre?: string | null
          created_at?: string
          cultivo?: string | null
          establecimiento?: string | null
          estado?: string
          factura_venta_id?: string | null
          fecha?: string
          hectareas?: number | null
          hectareas_confirmadas_at?: string | null
          hectareas_confirmadas_por?: string | null
          id?: string
          imagen_path?: string | null
          lote?: string | null
          mes?: number | null
          observaciones?: string | null
          picador_empleado_id?: string | null
          total_metros?: number
          total_viajes?: number
          updated_at?: string
          user_id?: string
          zona?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_planillas_bolsero_bolsero_empleado_id_fkey"
            columns: ["bolsero_empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planillas_bolsero_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "fema_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planillas_bolsero_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_venta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_planillas_bolsero_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_venta"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_planillas_bolsero_picador_empleado_id_fkey"
            columns: ["picador_empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_precios_historial: {
        Row: {
          created_at: string
          fecha: string
          id: string
          moneda: string | null
          porcentaje: number | null
          precio_anterior: number | null
          precio_nuevo: number | null
          producto_id: string
          tipo_precio: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fecha?: string
          id?: string
          moneda?: string | null
          porcentaje?: number | null
          precio_anterior?: number | null
          precio_nuevo?: number | null
          producto_id: string
          tipo_precio: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          fecha?: string
          id?: string
          moneda?: string | null
          porcentaje?: number | null
          precio_anterior?: number | null
          precio_nuevo?: number | null
          producto_id?: string
          tipo_precio?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_precios_historial_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "fema_productos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_presupuesto_items: {
        Row: {
          alicuota_iva: number
          cantidad: number
          codigo: string | null
          created_at: string
          descripcion: string
          id: string
          orden: number | null
          precio_unitario: number
          presupuesto_id: string
          subtotal: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alicuota_iva?: number
          cantidad?: number
          codigo?: string | null
          created_at?: string
          descripcion: string
          id?: string
          orden?: number | null
          precio_unitario?: number
          presupuesto_id: string
          subtotal?: number
          user_id: string
        }
        Update: {
          alicuota_iva?: number
          cantidad?: number
          codigo?: string | null
          created_at?: string
          descripcion?: string
          id?: string
          orden?: number | null
          precio_unitario?: number
          presupuesto_id?: string
          subtotal?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_presupuesto_items_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: false
            referencedRelation: "fema_presupuestos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_presupuestos: {
        Row: {
          anio: number | null
          cliente_cond_iva: string | null
          cliente_cuit: string | null
          cliente_domicilio: string | null
          cliente_id: string | null
          cliente_localidad: string | null
          cliente_nombre: string | null
          condicion_pago: string | null
          consideraciones: string | null
          created_at: string
          descripcion: string | null
          descuento_monto: number | null
          descuento_pct: number | null
          estado: string | null
          fecha: string
          fecha_vencimiento: string | null
          id: string
          iva_105: number | null
          iva_21: number | null
          neto: number | null
          numero: string | null
          observaciones: string | null
          total: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          cliente_cond_iva?: string | null
          cliente_cuit?: string | null
          cliente_domicilio?: string | null
          cliente_id?: string | null
          cliente_localidad?: string | null
          cliente_nombre?: string | null
          condicion_pago?: string | null
          consideraciones?: string | null
          created_at?: string
          descripcion?: string | null
          descuento_monto?: number | null
          descuento_pct?: number | null
          estado?: string | null
          fecha: string
          fecha_vencimiento?: string | null
          id?: string
          iva_105?: number | null
          iva_21?: number | null
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          total?: number | null
          user_id: string
        }
        Update: {
          anio?: number | null
          cliente_cond_iva?: string | null
          cliente_cuit?: string | null
          cliente_domicilio?: string | null
          cliente_id?: string | null
          cliente_localidad?: string | null
          cliente_nombre?: string | null
          condicion_pago?: string | null
          consideraciones?: string | null
          created_at?: string
          descripcion?: string | null
          descuento_monto?: number | null
          descuento_pct?: number | null
          estado?: string | null
          fecha?: string
          fecha_vencimiento?: string | null
          id?: string
          iva_105?: number | null
          iva_21?: number | null
          neto?: number | null
          numero?: string | null
          observaciones?: string | null
          total?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_presupuestos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "fema_clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_productos: {
        Row: {
          categoria: string
          codigo: string | null
          created_at: string
          id: string
          moneda: string
          nombre: string
          observaciones: string | null
          precio: number | null
          precio_compra: number | null
          precio_venta: number | null
          stock: number
          stock_minimo: number
          unidad_medida: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          codigo?: string | null
          created_at?: string
          id?: string
          moneda?: string
          nombre: string
          observaciones?: string | null
          precio?: number | null
          precio_compra?: number | null
          precio_venta?: number | null
          stock?: number
          stock_minimo?: number
          unidad_medida: string
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: string
          codigo?: string | null
          created_at?: string
          id?: string
          moneda?: string
          nombre?: string
          observaciones?: string | null
          precio?: number | null
          precio_compra?: number | null
          precio_venta?: number | null
          stock?: number
          stock_minimo?: number
          unidad_medida?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_proveedores: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_compra"] | null
          condicion_iva: string | null
          created_at: string
          cuit: string | null
          domicilio: string | null
          email: string | null
          id: string
          iibb: string | null
          localidad: string | null
          nombre: string
          telefono: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria?: Database["public"]["Enums"]["categoria_compra"] | null
          condicion_iva?: string | null
          created_at?: string
          cuit?: string | null
          domicilio?: string | null
          email?: string | null
          id?: string
          iibb?: string | null
          localidad?: string | null
          nombre: string
          telefono?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_compra"] | null
          condicion_iva?: string | null
          created_at?: string
          cuit?: string | null
          domicilio?: string | null
          email?: string | null
          id?: string
          iibb?: string | null
          localidad?: string | null
          nombre?: string
          telefono?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_recordatorio_hechos: {
        Row: {
          anio: number
          created_at: string
          id: string
          mes: number
          nota: string | null
          recordatorio_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          anio: number
          created_at?: string
          id?: string
          mes: number
          nota?: string | null
          recordatorio_id: string
          user_id?: string | null
        }
        Update: {
          anio?: number
          created_at?: string
          id?: string
          mes?: number
          nota?: string | null
          recordatorio_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fema_recordatorio_hechos_recordatorio_id_fkey"
            columns: ["recordatorio_id"]
            isOneToOne: false
            referencedRelation: "fema_recordatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_recordatorios: {
        Row: {
          activo: boolean
          categoria: string
          created_at: string
          detalle: string | null
          dia_mes: number
          es_sistema: boolean
          fecha: string | null
          id: string
          mensual: boolean
          prioridad: string
          titulo: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          categoria?: string
          created_at?: string
          detalle?: string | null
          dia_mes?: number
          es_sistema?: boolean
          fecha?: string | null
          id?: string
          mensual?: boolean
          prioridad?: string
          titulo: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          activo?: boolean
          categoria?: string
          created_at?: string
          detalle?: string | null
          dia_mes?: number
          es_sistema?: boolean
          fecha?: string | null
          id?: string
          mensual?: boolean
          prioridad?: string
          titulo?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fema_remitos: {
        Row: {
          anio: number | null
          cliente_id: string | null
          created_at: string
          detalle: string | null
          fecha: string
          id: string
          imagen_path: string | null
          mes: number | null
          numero: string | null
          observaciones: string | null
          proveedor_id: string | null
          serie: number
          tercero_cuit: string | null
          tercero_nombre: string | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          cliente_id?: string | null
          created_at?: string
          detalle?: string | null
          fecha?: string
          id?: string
          imagen_path?: string | null
          mes?: number | null
          numero?: string | null
          observaciones?: string | null
          proveedor_id?: string | null
          serie?: number
          tercero_cuit?: string | null
          tercero_nombre?: string | null
          tipo?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: number | null
          cliente_id?: string | null
          created_at?: string
          detalle?: string | null
          fecha?: string
          id?: string
          imagen_path?: string | null
          mes?: number | null
          numero?: string | null
          observaciones?: string | null
          proveedor_id?: string | null
          serie?: number
          tercero_cuit?: string | null
          tercero_nombre?: string | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_remitos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "fema_clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_remitos_proveedor_id_fkey"
            columns: ["proveedor_id"]
            isOneToOne: false
            referencedRelation: "fema_proveedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_retenciones_venta: {
        Row: {
          alicuota: number
          archivo_path: string | null
          base_imponible: number
          created_at: string
          factura_venta_id: string
          fecha: string
          id: string
          importe: number
          jurisdiccion: string | null
          movimiento_pago_id: string | null
          numero_certificado: string
          observaciones: string | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alicuota?: number
          archivo_path?: string | null
          base_imponible?: number
          created_at?: string
          factura_venta_id: string
          fecha: string
          id?: string
          importe: number
          jurisdiccion?: string | null
          movimiento_pago_id?: string | null
          numero_certificado: string
          observaciones?: string | null
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alicuota?: number
          archivo_path?: string | null
          base_imponible?: number
          created_at?: string
          factura_venta_id?: string
          fecha?: string
          id?: string
          importe?: number
          jurisdiccion?: string | null
          movimiento_pago_id?: string | null
          numero_certificado?: string
          observaciones?: string | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_retenciones_venta_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_venta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_retenciones_venta_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_venta"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_retenciones_venta_movimiento_pago_id_fkey"
            columns: ["movimiento_pago_id"]
            isOneToOne: false
            referencedRelation: "fema_movimientos_pago"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_solicitudes_factura_empleado: {
        Row: {
          anio: number | null
          created_at: string
          empleado_id: string | null
          estado: string
          factura_compra_id: string | null
          fecha: string
          id: string
          mes: number | null
          observaciones: string | null
          periodo_desde: string | null
          periodo_hasta: string | null
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          created_at?: string
          empleado_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          observaciones?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          anio?: number | null
          created_at?: string
          empleado_id?: string | null
          estado?: string
          factura_compra_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          observaciones?: string | null
          periodo_desde?: string | null
          periodo_hasta?: string | null
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_solicitudes_factura_empleado_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_solicitudes_factura_empleado_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_compra"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_solicitudes_factura_empleado_factura_compra_id_fkey"
            columns: ["factura_compra_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_compra"
            referencedColumns: ["factura_id"]
          },
        ]
      }
      fema_stock_mov: {
        Row: {
          cantidad: number
          costo_unitario: number | null
          created_at: string
          fecha: string
          id: string
          motivo: string | null
          producto_id: string
          stock_resultante: number | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          costo_unitario?: number | null
          created_at?: string
          fecha?: string
          id?: string
          motivo?: string | null
          producto_id: string
          stock_resultante?: number | null
          tipo?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cantidad?: number
          costo_unitario?: number | null
          created_at?: string
          fecha?: string
          id?: string
          motivo?: string | null
          producto_id?: string
          stock_resultante?: number | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_stock_mov_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "fema_productos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_sueldos: {
        Row: {
          adicional: number | null
          anio: number | null
          basico: number | null
          cargas_sociales: number | null
          created_at: string
          empleado_id: string | null
          estado: string | null
          id: string
          mes: number | null
          observaciones: string | null
          periodo: string
          rol: string | null
          sueldo_bruto: number | null
          sueldo_neto: number | null
          total: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adicional?: number | null
          anio?: number | null
          basico?: number | null
          cargas_sociales?: number | null
          created_at?: string
          empleado_id?: string | null
          estado?: string | null
          id?: string
          mes?: number | null
          observaciones?: string | null
          periodo: string
          rol?: string | null
          sueldo_bruto?: number | null
          sueldo_neto?: number | null
          total?: number | null
          user_id: string
        }
        Update: {
          adicional?: number | null
          anio?: number | null
          basico?: number | null
          cargas_sociales?: number | null
          created_at?: string
          empleado_id?: string | null
          estado?: string | null
          id?: string
          mes?: number | null
          observaciones?: string | null
          periodo?: string
          rol?: string | null
          sueldo_bruto?: number | null
          sueldo_neto?: number | null
          total?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_sueldos_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "fema_empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_tanque_mov: {
        Row: {
          anio: number | null
          created_at: string
          fecha: string
          id: string
          litros: number
          mes: number | null
          observaciones: string | null
          precio_litro: number | null
          proveedor: string | null
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: never
          created_at?: string
          fecha: string
          id?: string
          litros: number
          mes?: never
          observaciones?: string | null
          precio_litro?: number | null
          proveedor?: string | null
          tipo?: string
          user_id: string
        }
        Update: {
          anio?: never
          created_at?: string
          fecha?: string
          id?: string
          litros?: number
          mes?: never
          observaciones?: string | null
          precio_litro?: number | null
          proveedor?: string | null
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      fema_venta_items: {
        Row: {
          cantidad: number
          created_at: string
          descripcion: string
          factura_venta_id: string
          id: string
          importe: number
          orden: number | null
          precio_unitario: number
          producto_id: string | null
          unidad: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          created_at?: string
          descripcion: string
          factura_venta_id: string
          id?: string
          importe?: number
          orden?: number | null
          precio_unitario?: number
          producto_id?: string | null
          unidad?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cantidad?: number
          created_at?: string
          descripcion?: string
          factura_venta_id?: string
          id?: string
          importe?: number
          orden?: number | null
          precio_unitario?: number
          producto_id?: string | null
          unidad?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fema_venta_items_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_facturas_venta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fema_venta_items_factura_venta_id_fkey"
            columns: ["factura_venta_id"]
            isOneToOne: false
            referencedRelation: "fema_v_saldos_venta"
            referencedColumns: ["factura_id"]
          },
          {
            foreignKeyName: "fema_venta_items_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "fema_productos"
            referencedColumns: ["id"]
          },
        ]
      }
      fema_viajes_transp: {
        Row: {
          anio: number | null
          cantidad_viajes: number
          created_at: string
          destino: string | null
          equipo_id: string | null
          fecha: string
          id: string
          mes: number | null
          observaciones: string | null
          origen: string | null
          precio_viaje: number | null
          total: number | null
          trabajo: string | null
          transportista: string
          ubicacion: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anio?: number | null
          cantidad_viajes?: number
          created_at?: string
          destino?: string | null
          equipo_id?: string | null
          fecha: string
          id?: string
          mes?: number | null
          observaciones?: string | null
          origen?: string | null
          precio_viaje?: number | null
          total?: number | null
          trabajo?: string | null
          transportista: string
          ubicacion?: string | null
          user_id: string
        }
        Update: {
          anio?: number | null
          cantidad_viajes?: number
          created_at?: string
          destino?: string | null
          equipo_id?: string | null
          fecha?: string
          id?: string
          mes?: number | null
          observaciones?: string | null
          origen?: string | null
          precio_viaje?: number | null
          total?: number | null
          trabajo?: string | null
          transportista?: string
          ubicacion?: string | null
          user_id?: string
        }
        Relationships: []
      }
      gastos: {
        Row: {
          categoria: Database["public"]["Enums"]["categoria_gasto"]
          comprobante_numero: string | null
          created_at: string
          created_by: string
          descripcion: string
          fecha: string
          id: string
          metodo_pago: Database["public"]["Enums"]["metodo_pago"]
          monto: number
          notas: string | null
          proveedor_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categoria?: Database["public"]["Enums"]["categoria_gasto"]
          comprobante_numero?: string | null
          created_at?: string
          created_by?: string
          descripcion: string
          fecha?: string
          id?: string
          metodo_pago?: Database["public"]["Enums"]["metodo_pago"]
          monto?: number
          notas?: string | null
          proveedor_id?: string | null
          updated_at?: string
        }
        Update: {
          categoria?: Database["public"]["Enums"]["categoria_gasto"]
          comprobante_numero?: string | null
          created_at?: string
          created_by?: string
          descripcion?: string
          fecha?: string
          id?: string
          metodo_pago?: Database["public"]["Enums"]["metodo_pago"]
          monto?: number
          notas?: string | null
          proveedor_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      iva: {
        Row: {
          alicuota: number
          base_imponible: number
          created_at: string
          created_by: string
          factura_id: string
          id: string
          importe: number
        }
        ComputedFields: never
        Insert: {
          alicuota: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id: string
          id?: string
          importe?: number
        }
        Update: {
          alicuota?: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id?: string
          id?: string
          importe?: number
        }
        Relationships: [
          {
            foreignKeyName: "iva_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas"
            referencedColumns: ["id"]
          },
        ]
      }
      percepciones: {
        Row: {
          alicuota: number
          base_imponible: number
          created_at: string
          created_by: string
          factura_id: string
          fecha: string
          id: string
          importe: number
          jurisdiccion: string | null
          tipo: Database["public"]["Enums"]["tipo_percepcion"]
        }
        ComputedFields: never
        Insert: {
          alicuota?: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id: string
          fecha?: string
          id?: string
          importe?: number
          jurisdiccion?: string | null
          tipo: Database["public"]["Enums"]["tipo_percepcion"]
        }
        Update: {
          alicuota?: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id?: string
          fecha?: string
          id?: string
          importe?: number
          jurisdiccion?: string | null
          tipo?: Database["public"]["Enums"]["tipo_percepcion"]
        }
        Relationships: [
          {
            foreignKeyName: "percepciones_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuesto_items: {
        Row: {
          alicuota_iva: number
          cantidad: number
          created_at: string
          created_by: string
          descripcion: string
          id: string
          precio_unitario: number
          presupuesto_id: string
          producto_id: string | null
          subtotal_neto: number
        }
        ComputedFields: never
        Insert: {
          alicuota_iva?: number
          cantidad?: number
          created_at?: string
          created_by?: string
          descripcion: string
          id?: string
          precio_unitario?: number
          presupuesto_id: string
          producto_id?: string | null
          subtotal_neto?: number
        }
        Update: {
          alicuota_iva?: number
          cantidad?: number
          created_at?: string
          created_by?: string
          descripcion?: string
          id?: string
          precio_unitario?: number
          presupuesto_id?: string
          producto_id?: string | null
          subtotal_neto?: number
        }
        Relationships: [
          {
            foreignKeyName: "presupuesto_items_presupuesto_id_fkey"
            columns: ["presupuesto_id"]
            isOneToOne: false
            referencedRelation: "presupuestos"
            referencedColumns: ["id"]
          },
        ]
      }
      presupuestos: {
        Row: {
          cliente_id: string | null
          created_at: string
          created_by: string
          estado: Database["public"]["Enums"]["estado_presupuesto"]
          factura_id: string | null
          fecha: string
          id: string
          iva_total: number
          notas: string | null
          numero: number
          subtotal_neto: number
          total: number
          updated_at: string
          validez_dias: number
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          created_by?: string
          estado?: Database["public"]["Enums"]["estado_presupuesto"]
          factura_id?: string | null
          fecha?: string
          id?: string
          iva_total?: number
          notas?: string | null
          numero: number
          subtotal_neto?: number
          total?: number
          updated_at?: string
          validez_dias?: number
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          created_by?: string
          estado?: Database["public"]["Enums"]["estado_presupuesto"]
          factura_id?: string | null
          fecha?: string
          id?: string
          iva_total?: number
          notas?: string | null
          numero?: number
          subtotal_neto?: number
          total?: number
          updated_at?: string
          validez_dias?: number
        }
        Relationships: []
      }
      productos: {
        Row: {
          activo: boolean
          alicuota_iva: number
          codigo: string
          created_at: string
          created_by: string
          descripcion: string
          id: string
          notas: string | null
          precio_unitario: number
          stock: number
          stock_minimo: number
          unidad: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          alicuota_iva?: number
          codigo: string
          created_at?: string
          created_by?: string
          descripcion: string
          id?: string
          notas?: string | null
          precio_unitario?: number
          stock?: number
          stock_minimo?: number
          unidad?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          alicuota_iva?: number
          codigo?: string
          created_at?: string
          created_by?: string
          descripcion?: string
          id?: string
          notas?: string | null
          precio_unitario?: number
          stock?: number
          stock_minimo?: number
          unidad?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          aprobado: boolean
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          modulos_permitidos: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprobado?: boolean
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          modulos_permitidos?: string[]
          updated_at?: string
        }
        Update: {
          aprobado?: boolean
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          modulos_permitidos?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      recibo_conceptos: {
        Row: {
          created_at: string
          created_by: string
          descripcion: string
          id: string
          monto: number
          recibo_id: string
          tipo: Database["public"]["Enums"]["tipo_concepto"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          descripcion: string
          id?: string
          monto?: number
          recibo_id: string
          tipo: Database["public"]["Enums"]["tipo_concepto"]
        }
        Update: {
          created_at?: string
          created_by?: string
          descripcion?: string
          id?: string
          monto?: number
          recibo_id?: string
          tipo?: Database["public"]["Enums"]["tipo_concepto"]
        }
        Relationships: []
      }
      recibos_sueldo: {
        Row: {
          created_at: string
          created_by: string
          empleado_id: string
          estado: Database["public"]["Enums"]["estado_recibo"]
          fecha_pago: string | null
          id: string
          notas: string | null
          periodo: string
          sueldo_bruto: number
          sueldo_neto: number
          total_descuentos: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          empleado_id: string
          estado?: Database["public"]["Enums"]["estado_recibo"]
          fecha_pago?: string | null
          id?: string
          notas?: string | null
          periodo: string
          sueldo_bruto?: number
          sueldo_neto?: number
          total_descuentos?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          empleado_id?: string
          estado?: Database["public"]["Enums"]["estado_recibo"]
          fecha_pago?: string | null
          id?: string
          notas?: string | null
          periodo?: string
          sueldo_bruto?: number
          sueldo_neto?: number
          total_descuentos?: number
          updated_at?: string
        }
        Relationships: []
      }
      retenciones: {
        Row: {
          alicuota: number
          base_imponible: number
          created_at: string
          created_by: string
          factura_id: string
          fecha: string
          id: string
          importe: number
          jurisdiccion: string | null
          numero_certificado: string | null
          tipo: Database["public"]["Enums"]["tipo_retencion"]
        }
        ComputedFields: never
        Insert: {
          alicuota?: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id: string
          fecha?: string
          id?: string
          importe?: number
          jurisdiccion?: string | null
          numero_certificado?: string | null
          tipo: Database["public"]["Enums"]["tipo_retencion"]
        }
        Update: {
          alicuota?: number
          base_imponible?: number
          created_at?: string
          created_by?: string
          factura_id?: string
          fecha?: string
          id?: string
          importe?: number
          jurisdiccion?: string | null
          numero_certificado?: string | null
          tipo?: Database["public"]["Enums"]["tipo_retencion"]
        }
        Relationships: [
          {
            foreignKeyName: "retenciones_factura_id_fkey"
            columns: ["factura_id"]
            isOneToOne: false
            referencedRelation: "facturas"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      fema_v_saldos_compra: {
        Row: {
          docs_programados: number | null
          factura_id: string | null
          pagado: number | null
          programado: number | null
          proximo_vencimiento: string | null
          saldo: number | null
          total: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      fema_v_saldos_venta: {
        Row: {
          cobrado: number | null
          docs_programados: number | null
          factura_id: string | null
          programado: number | null
          proximo_vencimiento: string | null
          saldo: number | null
          total: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      fema_acceso_finanzas: { Args: { _uid: string }; Returns: boolean }
      fema_acceso_tesoreria: { Args: { _uid: string }; Returns: boolean }
      fema_corregir_clasificacion_palacios: {
        Args: { _detalle: string; _motivo: string; _pago: string }
        Returns: undefined
      }
      fema_corregir_jornal_carga: {
        Args: { _jornada: string; _jornal: number; _motivo: string }
        Returns: Json
      }
      fema_eliminar_mov_fondo: { Args: { _id: string }; Returns: Json }
      fema_guard_registrar_pago: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      fema_ha_asociar_planillas: {
        Args: { _factura: string; _planillas: string[] }
        Returns: undefined
      }
      fema_ha_empleado_nombre: { Args: { _nombre: string }; Returns: string }
      fema_ha_guardar_factura: {
        Args: { _datos: Json; _planillas: string[] }
        Returns: string
      }
      fema_ha_participantes: {
        Args: { _planilla: string }
        Returns: {
          empleado_id: string
        }[]
      }
      fema_ha_postear_factura: {
        Args: { _factura: string }
        Returns: undefined
      }
      fema_ha_reparto_factura: {
        Args: { _factura: string }
        Returns: {
          hectareas: number
          planilla_id: string
        }[]
      }
      fema_impactar_caja: {
        Args: {
          _cuenta_id?: string
          _es_pago?: boolean
          _mov_id: string
          _nuevo_estado: string
        }
        Returns: Json
      }
      fema_importe_jornada: {
        Args: { _horas: number; _tarifa: Json }
        Returns: number
      }
      fema_liquidar_ha_planilla: {
        Args: {
          _categoria: string
          _confirmacion: string
          _empleado: string
          _fecha: string
          _hectareas: number
          _planilla: string
        }
        Returns: {
          categoria: string | null
          confirmacion_mail: string | null
          created_at: string
          detalle: string | null
          empleado_id: string | null
          factura_venta_id: string | null
          fecha: string | null
          hectareas: number
          id: string
          importe: number
          origen_factura: boolean
          pago_id: string | null
          planilla_id: string | null
          updated_at: string
          user_id: string
          valor_ha: number
        }
        SetofOptions: {
          from: "*"
          to: "fema_liquidacion_ha"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fema_mover_fondos: {
        Args: {
          _destino_id: string
          _fecha?: string
          _monto: number
          _observaciones?: string
          _origen_id: string
        }
        Returns: Json
      }
      fema_ocr_nombre: { Args: { _nombre: string }; Returns: string }
      fema_ocr_resolver_tercero: {
        Args: {
          _categoria?: string
          _cuit?: string
          _nombre: string
          _tabla: string
        }
        Returns: Json
      }
      fema_ocr_similitud: { Args: { _a: string; _b: string }; Returns: number }
      fema_periodo_cerrado: { Args: { _fecha: string }; Returns: boolean }
      fema_reconciliar_factura: {
        Args: { _factura_id: string; _tipo: string }
        Returns: undefined
      }
      fema_registrar_pago: {
        Args: {
          _borrar?: string[]
          _ceder?: string[]
          _inserts?: Json
          _updates?: Json
        }
        Returns: Json
      }
      fema_revertir_caja: {
        Args: { _estado?: string; _mov_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _uid: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "contador" | "operador"
      categoria_compra:
        | "Repuestos_JD"
        | "Mecanicos"
        | "Gomeria"
        | "Inoculante"
        | "Transportistas"
        | "Seguros"
        | "Servicios"
        | "Herramientas"
        | "Otro"
        | "Gasoil_Combustible"
        | "Mano_de_Obra"
        | "Franco_Particular"
        | "Repuestos"
        | "Honorarios"
        | "Maquinaria_Rodados"
        | "Pago_Creditos"
        | "Inversiones"
      categoria_gasto:
        | "servicios"
        | "alquiler"
        | "sueldos"
        | "impuestos"
        | "insumos"
        | "marketing"
        | "transporte"
        | "mantenimiento"
        | "otros"
      condicion_iva:
        | "responsable_inscripto"
        | "monotributo"
        | "exento"
        | "consumidor_final"
        | "no_responsable"
      estado_factura: "borrador" | "emitida" | "pagada" | "anulada"
      estado_factura_compra: "pendiente" | "pagada"
      estado_factura_venta: "pendiente" | "cobrada"
      estado_presupuesto:
        | "borrador"
        | "enviado"
        | "aprobado"
        | "rechazado"
        | "convertido"
      estado_recibo: "borrador" | "pagado" | "anulado"
      metodo_pago:
        | "efectivo"
        | "transferencia"
        | "debito"
        | "credito"
        | "cheque"
        | "otro"
      tipo_concepto: "haber" | "descuento"
      tipo_factura: "A" | "B" | "C" | "E" | "M"
      tipo_percepcion: "iva" | "iibb"
      tipo_persona: "cliente" | "proveedor" | "ambos"
      tipo_retencion: "ganancias" | "iva" | "iibb" | "suss"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "contador", "operador"],
      categoria_compra: [
        "Repuestos_JD",
        "Mecanicos",
        "Gomeria",
        "Inoculante",
        "Transportistas",
        "Seguros",
        "Servicios",
        "Herramientas",
        "Otro",
        "Gasoil_Combustible",
        "Mano_de_Obra",
        "Franco_Particular",
        "Repuestos",
        "Honorarios",
        "Maquinaria_Rodados",
        "Pago_Creditos",
        "Inversiones",
      ],
      categoria_gasto: [
        "servicios",
        "alquiler",
        "sueldos",
        "impuestos",
        "insumos",
        "marketing",
        "transporte",
        "mantenimiento",
        "otros",
      ],
      condicion_iva: [
        "responsable_inscripto",
        "monotributo",
        "exento",
        "consumidor_final",
        "no_responsable",
      ],
      estado_factura: ["borrador", "emitida", "pagada", "anulada"],
      estado_factura_compra: ["pendiente", "pagada"],
      estado_factura_venta: ["pendiente", "cobrada"],
      estado_presupuesto: [
        "borrador",
        "enviado",
        "aprobado",
        "rechazado",
        "convertido",
      ],
      estado_recibo: ["borrador", "pagado", "anulado"],
      metodo_pago: [
        "efectivo",
        "transferencia",
        "debito",
        "credito",
        "cheque",
        "otro",
      ],
      tipo_concepto: ["haber", "descuento"],
      tipo_factura: ["A", "B", "C", "E", "M"],
      tipo_percepcion: ["iva", "iibb"],
      tipo_persona: ["cliente", "proveedor", "ambos"],
      tipo_retencion: ["ganancias", "iva", "iibb", "suss"],
    },
  },
} as const
