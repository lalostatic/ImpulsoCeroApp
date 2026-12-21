/**
 * ImpulsoCeroApp - Adaptador Node.js con persistencia atómica en archivo JSON.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import {
  ASSETS_IDENTIDAD,
  ImpulsoCeroCore,
  MONEDAS,
  MOTIVOS,
  PALETA_PROPUESTA_C,
  type StorageAdapter
} from "./core.js";

export { ASSETS_IDENTIDAD, ImpulsoCeroCore, MONEDAS, MOTIVOS, PALETA_PROPUESTA_C };

export class ArchivoJsonAdapter implements StorageAdapter {
  private readonly dir: string;

  constructor(directorioBase: string) {
    this.dir = directorioBase;
    fs.mkdirSync(directorioBase, { recursive: true });
  }

  private ruta(clave: string): string {
    return path.join(this.dir, `${clave}.json`);
  }

  public leer(clave: string): string | null {
    const objetivo = this.ruta(clave);
    if (!fs.existsSync(objetivo)) return null;
    return fs.readFileSync(objetivo, "utf-8");
  }

  public escribir(clave: string, valor: string): void {
    const objetivo = this.ruta(clave);
    const temporal = `${objetivo}.tmp`;
    fs.writeFileSync(temporal, valor, "utf-8");
    fs.renameSync(temporal, objetivo);
  }
}

export function crearAppNode(directorioBase: string): ImpulsoCeroCore {
  return new ImpulsoCeroCore(new ArchivoJsonAdapter(directorioBase));
}
