/**
 * Controlador de la vista web PWA de ImpulsoCeroApp (modo oscuro y modo día).
 */

import {
  ImpulsoCeroCore,
  LocalStorageAdapter,
  MOTIVOS,
  type Motivo
} from "./core.js";

const app = new ImpulsoCeroCore(new LocalStorageAdapter());
const CLAVE_TEMA = "impulso_cero_tema_v1";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento no encontrado: ${id}`);
  return el as T;
};

const lblRestante = $("lbl-restante");
const lblLimite = $("lbl-limite");
const barraProgreso = $("barra-progreso");
const lblDiario = $("lbl-diario");
const lblSalvado = $("lbl-salvado");
const lblFugaAnual = $("lbl-fuga-anual");
const lblCostoVida = $("lbl-costo-vida");
const listaActividad = $("lista-actividad");
const listaDeseos = $("lista-deseos");
const inputConcepto = $<HTMLInputElement>("input-concepto");
const inputMonto = $<HTMLInputElement>("input-monto");
const contenedorMotivos = $("contenedor-motivos");
const mensajeEstado = $("mensaje-estado");
const modalFreno = $<HTMLDialogElement>("modal-freno");
const imgLogo = $<HTMLImageElement>("img-brand-logo");
const btnTema = $<HTMLButtonElement>("btn-tema");
const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

function aplicarTema(tema: "oscuro" | "dia"): void {
  document.documentElement.dataset.theme = tema;
  imgLogo.src = tema === "dia" ? "./logo-claro.png" : "./logo-oscuro.png";
  btnTema.textContent = tema === "dia" ? "Oscuro" : "Día";
  if (metaTheme) {
    metaTheme.content = tema === "dia" ? "#F6F5F1" : "#141619";
  }
  window.localStorage.setItem(CLAVE_TEMA, tema);
}

const temaGuardado = window.localStorage.getItem(CLAVE_TEMA);
aplicarTema(temaGuardado === "dia" ? "dia" : "oscuro");

btnTema.addEventListener("click", () => {
  const actual = document.documentElement.dataset.theme === "dia" ? "dia" : "oscuro";
  aplicarTema(actual === "dia" ? "oscuro" : "dia");
});

function mostrarMensaje(texto: string): void {
  mensajeEstado.textContent = texto;
}

function renderMotivos(): void {
  contenedorMotivos.innerHTML = "";
  for (const motivo of MOTIVOS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = motivo;
    btn.className = motivo === app.motivoActual ? "chip activo" : "chip";
    btn.addEventListener("click", () => {
      app.seleccionarMotivo(motivo as Motivo);
      renderMotivos();
    });
    contenedorMotivos.appendChild(btn);
  }
}

function render(): void {
  const m = app.datos.moneda;
  const ind = app.obtenerIndicadores();

  lblRestante.textContent = `${m}${Math.max(0, ind.restante).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  lblLimite.textContent = `de ${m}${ind.limite.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} este mes`;

  const pct = Math.min(100, Math.max(0, ind.porcentajeUsado));
  barraProgreso.style.width = `${pct}%`;
  barraProgreso.dataset.estado = ind.estadoSemaforo;

  lblDiario.textContent =
    ind.estadoSemaforo === "excedido"
      ? `Excedido por ${m}${Math.abs(ind.restante).toFixed(2)}`
      : `Margen diario sugerido: ${m}${ind.disponibleHoy.toFixed(2)}`;

  lblSalvado.textContent = `${m}${app.datos.dineroSalvado.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  lblFugaAnual.textContent = `Proyección anual del ritmo actual: ${m}${ind.fugaAnual.toLocaleString("es-MX", { maximumFractionDigits: 0 })}`;

  listaActividad.innerHTML = "";
  const recientes = [...app.datos.gastos].reverse().slice(0, 6);
  if (recientes.length === 0) {
    listaActividad.innerHTML = `<li class="vacio">Sin impulsos registrados todavía.</li>`;
  } else {
    for (const g of recientes) {
      const li = document.createElement("li");
      li.className = "item";
      li.innerHTML = `
        <div>
          <strong>${escaparHtml(g.concepto)}</strong>
          <span class="meta">${g.motivo} · ${g.fecha} · ${app.formatearTiempoVida(g.monto)}</span>
        </div>
        <span class="monto-gasto">-${m}${g.monto.toFixed(2)}</span>
      `;
      listaActividad.appendChild(li);
    }
  }

  listaDeseos.innerHTML = "";
  if (app.datos.listaDeseos.length === 0) {
    listaDeseos.innerHTML = `<li class="vacio">No tienes compras en pausa de 72 h.</li>`;
  } else {
    app.datos.listaDeseos.forEach((d, idx) => {
      const horasRest = Math.max(
        0,
        Math.floor((new Date(d.liberaIso).getTime() - Date.now()) / (60 * 60 * 1000))
      );
      const li = document.createElement("li");
      li.className = "item";
      li.innerHTML = `
        <div>
          <strong>${escaparHtml(d.concepto)}</strong>
          <span class="meta">${m}${d.monto.toFixed(2)} · ${horasRest === 0 ? "Lista para decidir" : `Faltan ${horasRest} h`}</span>
        </div>
      `;
      const acciones = document.createElement("div");
      acciones.className = "acciones-mini";

      const btnSalvar = document.createElement("button");
      btnSalvar.type = "button";
      btnSalvar.className = "btn-mini mint";
      btnSalvar.textContent = "Salvar";
      btnSalvar.addEventListener("click", () => {
        app.resolverDeseo72h(idx, "salvar");
        mostrarMensaje(`Salvaste ${m}${d.monto.toFixed(2)} para tu meta.`);
        render();
      });

      const btnComprar = document.createElement("button");
      btnComprar.type = "button";
      btnComprar.className = "btn-mini coral";
      btnComprar.textContent = "Comprar";
      btnComprar.addEventListener("click", () => {
        app.resolverDeseo72h(idx, "comprar");
        mostrarMensaje(`Registrado: ${d.concepto}.`);
        render();
      });

      acciones.append(btnSalvar, btnComprar);
      li.appendChild(acciones);
      listaDeseos.appendChild(li);
    });
  }
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

inputMonto.addEventListener("input", () => {
  const monto = Number.parseFloat(inputMonto.value);
  lblCostoVida.textContent =
    Number.isFinite(monto) && monto > 0
      ? `Costo real: ${app.formatearTiempoVida(monto)}`
      : "Escribe un monto para ver cuántas horas de tu vida cuesta.";
});

$("btn-abrir-freno").addEventListener("click", () => {
  modalFreno.showModal();
  inputConcepto.focus();
});

$("btn-cerrar-modal").addEventListener("click", () => {
  modalFreno.close();
});

$("btn-evitar").addEventListener("click", () => {
  const monto = Number.parseFloat(inputMonto.value);
  if (!Number.isFinite(monto) || monto <= 0) {
    mostrarMensaje("Captura un monto válido mayor a 0.");
    return;
  }
  app.salvarDinero(monto);
  inputConcepto.value = "";
  inputMonto.value = "";
  modalFreno.close();
  mostrarMensaje(`¡Impulso frenado! Sumaste ${app.datos.moneda}${monto.toFixed(2)} a salvados.`);
  render();
});

$("btn-congelar").addEventListener("click", () => {
  const concepto = inputConcepto.value.trim();
  const monto = Number.parseFloat(inputMonto.value);
  if (!concepto || !Number.isFinite(monto) || monto <= 0) {
    mostrarMensaje("Escribe concepto y monto para congelar 72 h.");
    return;
  }
  app.congelarCompra72h(concepto, monto);
  inputConcepto.value = "";
  inputMonto.value = "";
  modalFreno.close();
  mostrarMensaje(`«${concepto}» quedó congelado por 72 horas.`);
  render();
});

$("btn-registrar").addEventListener("click", () => {
  const concepto = inputConcepto.value.trim();
  const monto = Number.parseFloat(inputMonto.value);
  if (!concepto || !Number.isFinite(monto) || monto <= 0) {
    mostrarMensaje("Escribe concepto y monto para registrar.");
    return;
  }
  app.registrarGasto(concepto, monto);
  inputConcepto.value = "";
  inputMonto.value = "";
  modalFreno.close();
  mostrarMensaje(`Registrado: ${concepto} (${app.datos.moneda}${monto.toFixed(2)}).`);
  render();
});

$("btn-exportar-csv").addEventListener("click", () => {
  const csv = app.exportarCsvTexto();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reporte_impulso_cero.csv";
  a.click();
  URL.revokeObjectURL(url);
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

renderMotivos();
render();
