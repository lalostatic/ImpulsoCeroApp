/**
 * ImpulsoCeroApp - Núcleo financiero en TypeScript (compatible con navegador y Node.js)
 */

export const PALETA_PROPUESTA_C = {
  bgDark: "#141619",
  bgLightAlabaster: "#F6F5F1",
  cardBg: "#1E2227",
  cardBgLight: "#FFFFFF",
  cardInner: "#262B32",
  cardInnerLight: "#ECEAE3",
  borderSubtle: "#343B44",
  borderSubtleLight: "#DDD9CE",
  stopCoral: "#E85D4A",
  accentMint: "#10B981",
  warnAmber: "#F59E0B",
  textAlabaster: "#F6F5F1",
  textDarkInk: "#141619"
} as const;

export const ASSETS_IDENTIDAD = {
  logoClaroCompleto: "assets/brand/logo-propuesta-c-claro.png",
  logoClaro: "assets/brand/logo-claro.png",
  logoOscuro: "assets/brand/logo-oscuro.png",
  icono512: "assets/brand/icon-512.png",
  laminaOscuroEIcono: "assets/brand/identidad-oscuro-e-icono.png",
  mockupInicio: "assets/brand/mockup-pantalla-inicio.png",
  tokensJson: "assets/brand/brand-tokens.json"
} as const;

export const MONEDAS = ["$", "€", "S/", "£", "Q"] as const;
export type Moneda = (typeof MONEDAS)[number];

export const MOTIVOS = ["Antojo", "Estrés", "Prisa", "Social"] as const;
export type Motivo = (typeof MOTIVOS)[number];

const TASA_ANUAL_REFERENCIA = 0.0688;

export interface Gasto {
  concepto: string;
  monto: number;
  fecha: string;
  iso: string;
  motivo: Motivo;
}

export interface AccesoRapido {
  concepto: string;
  monto: number;
}

export interface Suscripcion {
  concepto: string;
  monto: number;
}

export interface DeseoCongelado {
  concepto: string;
  monto: number;
  motivo: Motivo;
  creadoIso: string;
  liberaIso: string;
}

export interface EstadoFinanciero {
  gastos: Gasto[];
  accesosRapidos: AccesoRapido[];
  suscripciones: Suscripcion[];
  listaDeseos: DeseoCongelado[];
  limite: number;
  pagoHora: number;
  dineroSalvado: number;
  metaAhorro: string;
  montoMeta: number;
  moneda: Moneda;
}

export interface ResumenIndicadores {
  totalMes: number;
  limite: number;
  restante: number;
  porcentajeUsado: number;
  disponibleHoy: number;
  fugaAnual: number;
  porcentajeMeta: number;
  rachaDiasInvicto: number;
  estadoSemaforo: "saludable" | "alerta" | "excedido";
}

export interface StorageAdapter {
  leer(clave: string): string | null;
  escribir(clave: string, valor: string): void;
}

export class LocalStorageAdapter implements StorageAdapter {
  public leer(clave: string): string | null {
    return window.localStorage.getItem(clave);
  }

  public escribir(clave: string, valor: string): void {
    window.localStorage.setItem(clave, valor);
  }
}

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly mapa = new Map<string, string>();

  public leer(clave: string): string | null {
    return this.mapa.get(clave) ?? null;
  }

  public escribir(clave: string, valor: string): void {
    this.mapa.set(clave, valor);
  }
}

export function crearEstadoPorDefecto(): EstadoFinanciero {
  return {
    gastos: [],
    accesosRapidos: [],
    suscripciones: [],
    listaDeseos: [],
    limite: 500,
    pagoHora: 60,
    dineroSalvado: 0,
    metaAhorro: "Fondo de Libertad",
    montoMeta: 3000,
    moneda: "$"
  };
}

export function generarContenidoCsv(
  gastos: Gasto[],
  formatearVida: (monto: number) => string
): string {
  const escapar = (valor: string | number): string => {
    const texto = String(valor).replace(/"/g, '""');
    return `"${texto}"`;
  };

  const filas: string[] = [
    ["Fecha", "Concepto", "Motivo", "Monto", "Tiempo de Vida"].map(escapar).join(",")
  ];

  for (const item of gastos) {
    filas.push(
      [
        item.fecha,
        item.concepto,
        item.motivo,
        item.monto.toFixed(2),
        formatearVida(item.monto)
      ]
        .map(escapar)
        .join(",")
    );
  }

  return "\uFEFF" + filas.join("\n");
}

export class ImpulsoCeroCore {
  public estado: EstadoFinanciero;
  public motivoActual: Motivo = "Antojo";
  private readonly storage: StorageAdapter;
  private readonly claveDatos = "impulso_cero_data_v1";
  private readonly claveRespaldo = "impulso_cero_backup_v1";

  constructor(storage: StorageAdapter) {
    this.storage = storage;
    this.estado = crearEstadoPorDefecto();
    this.cargar();
  }

  public get datos(): EstadoFinanciero {
    return this.estado;
  }

  public cargar(clave: string = this.claveDatos): boolean {
    const crudo = this.storage.leer(clave);
    if (!crudo) return false;
    try {
      const cargado = JSON.parse(crudo) as Partial<EstadoFinanciero>;
      this.estado = { ...crearEstadoPorDefecto(), ...cargado };
      return true;
    } catch {
      return false;
    }
  }

  public guardar(clave: string = this.claveDatos): void {
    this.storage.escribir(clave, JSON.stringify(this.estado, null, 2));
  }

  public crearRespaldo(): void {
    this.guardar(this.claveRespaldo);
  }

  public restaurarRespaldo(): boolean {
    if (!this.cargar(this.claveRespaldo)) return false;
    this.guardar(this.claveDatos);
    return true;
  }

  public formatearTiempoVida(monto: number): string {
    if (this.datos.pagoHora <= 0) return "0 min";
    const minutosTotales = Math.round((monto / this.datos.pagoHora) * 60);
    if (minutosTotales < 60) return `${minutosTotales} min de vida`;
    const horas = Math.floor(minutosTotales / 60);
    const minutos = minutosTotales % 60;
    return minutos > 0 ? `${horas}h ${minutos}m de vida` : `${horas}h de trabajo`;
  }

  public seleccionarMotivo(motivo: Motivo): void {
    this.motivoActual = motivo;
  }

  public cambiarMoneda(): Moneda {
    const indice = MONEDAS.indexOf(this.datos.moneda);
    const siguiente = MONEDAS[(indice + 1) % MONEDAS.length];
    this.datos.moneda = siguiente;
    this.guardar();
    return siguiente;
  }

  public requierePausaConsciente(monto: number): boolean {
    const totalMes = this.obtenerGastosDelMes().reduce((acc, g) => acc + g.monto, 0);
    const superaLimite = totalMes + monto > this.datos.limite;
    const cuestaMediaHoraOMas =
      this.datos.pagoHora > 0 && monto / this.datos.pagoHora >= 0.5;
    return superaLimite || cuestaMediaHoraOMas;
  }

  public registrarGasto(concepto: string, monto: number, ahora: Date = new Date()): Gasto {
    const limpio = concepto.trim();
    if (!limpio || monto <= 0) {
      throw new Error("El concepto no puede estar vacío y el monto debe ser mayor a 0.");
    }

    const nuevo: Gasto = {
      concepto: limpio,
      monto,
      fecha: formatearFechaCorta(ahora),
      iso: ahora.toISOString(),
      motivo: this.motivoActual
    };

    this.datos.gastos.push(nuevo);

    const yaExiste = this.datos.accesosRapidos.some(
      (ar) => ar.concepto.toLowerCase() === limpio.toLowerCase() && ar.monto === monto
    );
    if (!yaExiste) {
      this.datos.accesosRapidos.push({ concepto: limpio, monto });
    }

    this.guardar();
    return nuevo;
  }

  public salvarDinero(monto: number): number {
    if (monto <= 0) return this.datos.dineroSalvado;
    this.datos.dineroSalvado += monto;
    this.guardar();
    return this.datos.dineroSalvado;
  }

  public deshacerUltimo(): Gasto | null {
    const ultimo = this.datos.gastos.pop() ?? null;
    if (ultimo) this.guardar();
    return ultimo;
  }

  public congelarCompra72h(concepto: string, monto: number, ahora: Date = new Date()): DeseoCongelado {
    const limpio = concepto.trim();
    if (!limpio || monto <= 0) {
      throw new Error("Escribe un concepto y un monto mayor a 0.");
    }
    const libera = new Date(ahora.getTime() + 72 * 60 * 60 * 1000);
    const deseo: DeseoCongelado = {
      concepto: limpio,
      monto,
      motivo: this.motivoActual,
      creadoIso: ahora.toISOString(),
      liberaIso: libera.toISOString()
    };
    this.datos.listaDeseos.push(deseo);
    this.guardar();
    return deseo;
  }

  public resolverDeseo72h(indice: number, decision: "salvar" | "comprar"): boolean {
    const [elegido] = this.datos.listaDeseos.splice(indice, 1);
    if (!elegido) return false;

    if (decision === "salvar") {
      this.datos.dineroSalvado += elegido.monto;
      this.guardar();
    } else {
      this.motivoActual = elegido.motivo;
      this.registrarGasto(elegido.concepto, elegido.monto);
    }
    return true;
  }

  public calcularRachaInvicta(hoy: Date = new Date()): number {
    if (this.datos.gastos.length === 0) return 0;
    const marcasTiempo = this.datos.gastos
      .map((g) => new Date(g.iso))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => inicioDelDia(d).getTime());

    if (marcasTiempo.length === 0) return 0;

    const ultimoDia = Math.max(...marcasTiempo);
    const diferenciaDias = Math.floor(
      (inicioDelDia(hoy).getTime() - ultimoDia) / (24 * 60 * 60 * 1000)
    );
    return Math.max(0, diferenciaDias);
  }

  public obtenerIndicadores(hoy: Date = new Date()): ResumenIndicadores {
    const totalMes = this.obtenerGastosDelMes(hoy).reduce((acc, g) => acc + g.monto, 0);
    const totalSubs = this.datos.suscripciones.reduce((acc, s) => acc + s.monto, 0);
    const limite = this.datos.limite;
    const restante = limite - totalMes;
    const porcentajeUsado = limite > 0 ? (totalMes / limite) * 100 : 0;

    const ultimoDiaMes = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
    const diasRestantes = Math.max(1, ultimoDiaMes - hoy.getDate() + 1);
    const disponibleHoy = Math.max(0, restante / diasRestantes);

    const estadoSemaforo: ResumenIndicadores["estadoSemaforo"] =
      totalMes > limite ? "excedido" : porcentajeUsado >= 80 ? "alerta" : "saludable";

    const porcentajeMeta =
      this.datos.montoMeta > 0
        ? Math.min(100, (this.datos.dineroSalvado / this.datos.montoMeta) * 100)
        : 0;

    return {
      totalMes,
      limite,
      restante,
      porcentajeUsado,
      disponibleHoy,
      fugaAnual: (totalMes + totalSubs) * 12,
      porcentajeMeta,
      rachaDiasInvicto: this.calcularRachaInvicta(hoy),
      estadoSemaforo
    };
  }

  public obtenerDiagnosticoPorMotivo(hoy: Date = new Date()): Array<{ motivo: Motivo; total: number }> {
    const mapa = new Map<Motivo, number>();
    for (const gasto of this.obtenerGastosDelMes(hoy)) {
      mapa.set(gasto.motivo, (mapa.get(gasto.motivo) ?? 0) + gasto.monto);
    }
    return Array.from(mapa.entries())
      .map(([motivo, total]) => ({ motivo, total }))
      .sort((a, b) => b.total - a.total);
  }

  public simularInversionAnual(tasaAnual: number = TASA_ANUAL_REFERENCIA): number {
    const totalMes = this.obtenerGastosDelMes().reduce((acc, g) => acc + g.monto, 0);
    const aporteMensual = totalMes > 0 ? totalMes : this.datos.dineroSalvado;
    if (aporteMensual <= 0) return 0;

    const tasaMensual = tasaAnual / 12;
    return aporteMensual * (((1 + tasaMensual) ** 12 - 1) / tasaMensual);
  }

  public actualizarConfiguracion(cambios: {
    limite?: number;
    pagoHora?: number;
    metaAhorro?: string;
    montoMeta?: number;
  }): void {
    if (cambios.limite !== undefined && cambios.limite > 0) this.datos.limite = cambios.limite;
    if (cambios.pagoHora !== undefined && cambios.pagoHora > 0) this.datos.pagoHora = cambios.pagoHora;
    if (cambios.metaAhorro?.trim()) this.datos.metaAhorro = cambios.metaAhorro.trim();
    if (cambios.montoMeta !== undefined && cambios.montoMeta > 0) this.datos.montoMeta = cambios.montoMeta;
    this.guardar();
  }

  public exportarCsvTexto(): string {
    return generarContenidoCsv(this.datos.gastos, (m) => this.formatearTiempoVida(m));
  }

  private obtenerGastosDelMes(referencia: Date = new Date()): Gasto[] {
    return this.datos.gastos.filter((item) => {
      const fecha = new Date(item.iso);
      return (
        fecha.getFullYear() === referencia.getFullYear() &&
        fecha.getMonth() === referencia.getMonth()
      );
    });
  }
}

function inicioDelDia(fecha: Date): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

function formatearFechaCorta(fecha: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(fecha.getDate())}/${pad(fecha.getMonth() + 1)} ${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
}
