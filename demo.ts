/**
 * Script de prueba rápida en Node.js usando ImpulsoCeroCore.
 */
import { ASSETS_IDENTIDAD, crearAppNode, PALETA_PROPUESTA_C } from "./impulsoCero.js";

const app = crearAppNode("./datos_locales");

console.log("Paleta Propuesta C:", PALETA_PROPUESTA_C);
console.log("Assets de marca:", ASSETS_IDENTIDAD);

app.seleccionarMotivo("Antojo");
const gasto = app.registrarGasto("Café en tienda", 45);
console.log("Gasto registrado:", gasto.concepto, "| Costo real:", app.formatearTiempoVida(gasto.monto));

const deseo = app.congelarCompra72h("Audífonos", 499);
console.log("Compra congelada 72h hasta:", deseo.liberaIso);

console.log("Indicadores del mes:", app.obtenerIndicadores());
console.log("Diagnóstico por motivo:", app.obtenerDiagnosticoPorMotivo());
console.log("Proyección anual (6.88% bruto):", app.simularInversionAnual().toFixed(2));
