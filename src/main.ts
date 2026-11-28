interface FuncionCine {
  id: string;
  pelicula: string;
  horario: string;
  precio: number;
  cuposDisponibles: number;
}

type EstadoVenta = "VIGENTE" | "CANCELADA";

interface VentaEntrada {
  id: number;
  funcionId: string;
  pelicula: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  estado: EstadoVenta;
}

type FiltroCupos = "TODAS" | "CON_CUPOS" | "AGOTADAS";
type FiltroVentas = "TODAS" | "VIGENTE" | "CANCELADA";

const URL_RECURSOS = "/recurso.json";

class CineOrienteApp {
  private funciones: FuncionCine[] = [];
  private ventas: VentaEntrada[] = [];
  private siguienteIdVenta = 1;
  private sistemaListo = false;

  private indEntradas = document.getElementById("ind-entradas") as HTMLElement | null;
  private indRecaudacion = document.getElementById("ind-recaudacion") as HTMLElement | null;
  private areaMensajes = document.getElementById("area-mensajes") as HTMLElement | null;

  private buscarPeliculaInput = document.getElementById("buscar-pelicula") as HTMLInputElement | null;
  private filtroCuposSelect = document.getElementById("filtro-cupos") as HTMLSelectElement | null;
  private tablaFuncionesBody = document.getElementById("tabla-funciones") as HTMLTableSectionElement | null;

  private formVenta = document.getElementById("form-venta") as HTMLFormElement | null;
  private selectFuncion = document.getElementById("select-funcion") as HTMLSelectElement | null;
  private detalleSeleccion = document.getElementById("detalle-seleccion") as HTMLElement | null;
  private inputCantidad = document.getElementById("input-cantidad") as HTMLInputElement | null;
  private btnVender = document.getElementById("btn-vender") as HTMLButtonElement | null;

  private formCancelar = document.getElementById("form-cancelar") as HTMLFormElement | null;
  private inputCancelarId = document.getElementById("input-cancelar-id") as HTMLInputElement | null;
  private btnCancelarId = document.getElementById("btn-cancelar-id") as HTMLButtonElement | null;

  private filtroVentasSelect = document.getElementById("filtro-ventas") as HTMLSelectElement | null;
  private tablaVentasBody = document.getElementById("tabla-ventas") as HTMLTableSectionElement | null;

  constructor() {
    this.conectarEventos();
    void this.cargarCartelera();
  }

  private mostrarMensaje(texto: string, tipo: "info" | "exito" | "error"): void {
    if (!this.areaMensajes) return;
    this.areaMensajes.textContent = texto;
    this.areaMensajes.className = `mensaje ${tipo}`;
  }

  private setControlesHabilitados(habilitado: boolean): void {
    this.sistemaListo = habilitado;
    const controles = [
      this.buscarPeliculaInput,
      this.filtroCuposSelect,
      this.selectFuncion,
      this.inputCantidad,
      this.btnVender,
      this.inputCancelarId,
      this.btnCancelarId,
      this.filtroVentasSelect
    ];
    for (const control of controles) {
      if (control) control.disabled = !habilitado;
    }
  }

  private esFuncionValida(item: unknown): item is FuncionCine {
    if (typeof item !== "object" || item === null) return false;
    const obj = item as Record<string, unknown>;
    return (
      typeof obj.id === "string" && obj.id.trim().length > 0 &&
      typeof obj.pelicula === "string" && obj.pelicula.trim().length > 0 &&
      typeof obj.horario === "string" && obj.horario.trim().length > 0 &&
      typeof obj.precio === "number" && Number.isFinite(obj.precio) && obj.precio > 0 &&
      typeof obj.cuposDisponibles === "number" && Number.isInteger(obj.cuposDisponibles) && obj.cuposDisponibles >= 0
    );
  }

  private validarEstructuraJSON(data: unknown): { ok: boolean; funciones?: FuncionCine[]; motivo?: string } {
    if (!Array.isArray(data)) return { ok: false, motivo: "El JSON debe ser un arreglo." };
    if (data.length === 0) return { ok: false, motivo: "El arreglo está vacío." };

    const limpias: FuncionCine[] = [];
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      if (!this.esFuncionValida(item)) {
        return { ok: false, motivo: `Registro inválido en posición ${i + 1}.` };
      }
      limpias.push({
        id: item.id.trim(),
        pelicula: item.pelicula.trim(),
        horario: item.horario.trim(),
        precio: Number(item.precio),
        cuposDisponibles: Math.trunc(item.cuposDisponibles)
      });
    }
    return { ok: true, funciones: limpias };
  }

  public async cargarCartelera(): Promise<void> {
    this.setControlesHabilitados(false);
    this.mostrarMensaje("Cargando cartelera...", "info");

    try {
      const respuesta = await fetch(URL_RECURSOS, { cache: "no-store" });
      if (!respuesta.ok) {
        this.mostrarMensaje(`Error HTTP ${respuesta.status} al cargar ${URL_RECURSOS}.`, "error");
        return;
      }

      let rawJson: unknown;
      try {
        rawJson = await respuesta.json();
      } catch {
        this.mostrarMensaje("Error: recurso.json está corrupto o mal formado.", "error");
        return;
      }

      const validacion = this.validarEstructuraJSON(rawJson);
      if (!validacion.ok || !validacion.funciones) {
        this.mostrarMensaje(`Estructura inválida: ${validacion.motivo ?? "datos inválidos"}.`, "error");
        return;
      }

      this.funciones = validacion.funciones;
      this.ventas = [];
      this.siguienteIdVenta = 1;
      this.setControlesHabilitados(true);
      this.renderizarTodo();
      this.mostrarMensaje(`Cartelera cargada (${this.funciones.length} funciones).`, "exito");
    } catch {
      this.mostrarMensaje("Error de red al cargar /recurso.json.", "error");
    }
  }

  private conectarEventos(): void {
    this.buscarPeliculaInput?.addEventListener("input", () => {
      if (this.sistemaListo) this.renderizarTablaFunciones();
    });
    this.filtroCuposSelect?.addEventListener("change", () => {
      if (this.sistemaListo) this.renderizarTablaFunciones();
    });
    this.selectFuncion?.addEventListener("change", () => {
      if (this.sistemaListo) this.renderizarDetalleSeleccion();
    });
    this.formVenta?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.sistemaListo) this.registrarVenta();
    });
    this.formCancelar?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (this.sistemaListo) {
        this.cancelarVentaPorId(Number((this.inputCancelarId?.value ?? "").trim()));
      }
    });
    this.filtroVentasSelect?.addEventListener("change", () => {
      if (this.sistemaListo) this.renderizarTablaVentas();
    });
  }

  private obtenerFuncionSeleccionada(): FuncionCine | undefined {
    return this.funciones.find((f) => f.id === (this.selectFuncion?.value ?? ""));
  }

  private seleccionarFuncionPorId(id: string): void {
    if (!this.selectFuncion) return;
    if (!this.funciones.some((f) => f.id === id)) return;
    this.selectFuncion.value = id;
    this.renderizarDetalleSeleccion();
    this.inputCantidad?.focus();
  }

  private registrarVenta(): void {
    const funcion = this.obtenerFuncionSeleccionada();
    if (!funcion) {
      this.mostrarMensaje("Seleccione una función válida.", "error");
      return;
    }
    if (funcion.cuposDisponibles <= 0) {
      this.mostrarMensaje(`La función "${funcion.pelicula}" está agotada.`, "error");
      return;
    }

    const limpio = (this.inputCantidad?.value ?? "").trim();
    if (!/^\d+$/.test(limpio) || Number(limpio) <= 0) {
      this.mostrarMensaje("Ingrese una cantidad entera positiva.", "error");
      return;
    }

    const cantidad = Number(limpio);
    if (cantidad > funcion.cuposDisponibles) {
      this.mostrarMensaje(`Cupos insuficientes. Disponibles: ${funcion.cuposDisponibles}.`, "error");
      return;
    }

    const total = Number((cantidad * funcion.precio).toFixed(2));
    funcion.cuposDisponibles -= cantidad;

    const nuevaVenta: VentaEntrada = {
      id: this.siguienteIdVenta++,
      funcionId: funcion.id,
      pelicula: funcion.pelicula,
      cantidad,
      precioUnitario: funcion.precio,
      total,
      estado: "VIGENTE"
    };

    this.ventas.unshift(nuevaVenta);
    if (this.inputCantidad) this.inputCantidad.value = "";
    this.renderizarTodo();
    this.mostrarMensaje(`Venta #${nuevaVenta.id} registrada por $${total.toFixed(2)}.`, "exito");
  }

  private cancelarVentaPorId(idVenta: number): void {
    if (!Number.isInteger(idVenta) || idVenta <= 0) {
      this.mostrarMensaje("Ingrese un ID de venta válido.", "error");
      return;
    }

    const venta = this.ventas.find((v) => v.id === idVenta);
    if (!venta) {
      this.mostrarMensaje(`No existe la venta #${idVenta}.`, "error");
      return;
    }
    if (venta.estado === "CANCELADA") {
      this.mostrarMensaje(`La venta #${venta.id} ya está CANCELADA.`, "error");
      return;
    }

    venta.estado = "CANCELADA";
    const funcion = this.funciones.find((f) => f.id === venta.funcionId);
    if (funcion) funcion.cuposDisponibles += venta.cantidad;

    if (this.inputCancelarId) this.inputCancelarId.value = "";
    this.renderizarTodo();
    this.mostrarMensaje(`Venta #${venta.id} cancelada.`, "exito");
  }

  private renderizarIndicadores(): void {
    let entradas = 0;
    let recaudacion = 0;
    for (const v of this.ventas) {
      if (v.estado === "VIGENTE") {
        entradas += v.cantidad;
        recaudacion += v.total;
      }
    }
    if (this.indEntradas) this.indEntradas.textContent = String(entradas);
    if (this.indRecaudacion) this.indRecaudacion.textContent = `$${recaudacion.toFixed(2)}`;
  }

  private renderizarSelectFunciones(): void {
    if (!this.selectFuncion) return;
    const prev = this.selectFuncion.value;
    this.selectFuncion.innerHTML = "";
    for (const f of this.funciones) {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = `${f.id} - ${f.pelicula} (${f.horario}) - $${f.precio.toFixed(2)} [${f.cuposDisponibles} cupos]`;
      this.selectFuncion.appendChild(opt);
    }
    if (prev && this.funciones.some((f) => f.id === prev)) this.selectFuncion.value = prev;
  }

  private renderizarDetalleSeleccion(): void {
    if (!this.detalleSeleccion) return;
    const f = this.obtenerFuncionSeleccionada();
    if (!f) {
      this.detalleSeleccion.textContent = "Seleccione una función para ver precio y cupos.";
      return;
    }
    this.detalleSeleccion.textContent = `Horario: ${f.horario} | Precio: $${f.precio.toFixed(2)} | Cupos: ${f.cuposDisponibles > 0 ? f.cuposDisponibles : "AGOTADA"}`;
  }

  private renderizarTablaFunciones(): void {
    if (!this.tablaFuncionesBody) return;
    const texto = (this.buscarPeliculaInput?.value ?? "").trim().toLowerCase();
    const filtro = (this.filtroCuposSelect?.value ?? "TODAS") as FiltroCupos;

    const filtradas = this.funciones.filter((f) => {
      const okTexto = !texto || f.pelicula.toLowerCase().includes(texto);
      const okCupo = filtro === "TODAS" || (filtro === "CON_CUPOS" ? f.cuposDisponibles > 0 : f.cuposDisponibles === 0);
      return okTexto && okCupo;
    });

    this.tablaFuncionesBody.innerHTML = "";
    if (filtradas.length === 0) {
      this.tablaFuncionesBody.innerHTML = `<tr><td colspan="6">Sin resultados.</td></tr>`;
      return;
    }

    for (const f of filtradas) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${f.id}</td><td>${f.pelicula}</td><td>${f.horario}</td><td>$${f.precio.toFixed(2)}</td><td>${f.cuposDisponibles > 0 ? f.cuposDisponibles : "0 (Agotada)"}</td>`;
      const tdAccion = document.createElement("td");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = f.cuposDisponibles > 0 ? "Seleccionar" : "Agotada";
      btn.disabled = f.cuposDisponibles <= 0;
      btn.addEventListener("click", () => this.seleccionarFuncionPorId(f.id));
      tdAccion.appendChild(btn);
      tr.appendChild(tdAccion);
      this.tablaFuncionesBody.appendChild(tr);
    }
  }

  private renderizarTablaVentas(): void {
    if (!this.tablaVentasBody) return;
    const filtro = (this.filtroVentasSelect?.value ?? "TODAS") as FiltroVentas;
    const filtradas = this.ventas.filter((v) => filtro === "TODAS" || v.estado === filtro);

    this.tablaVentasBody.innerHTML = "";
    if (filtradas.length === 0) {
      this.tablaVentasBody.innerHTML = `<tr><td colspan="6">Sin ventas registradas.</td></tr>`;
      return;
    }

    for (const v of filtradas) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${v.id}</td><td>${v.pelicula}</td><td>${v.cantidad}</td><td>$${v.total.toFixed(2)}</td><td>${v.estado}</td>`;
      const tdAccion = document.createElement("td");
      if (v.estado === "VIGENTE") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Cancelar";
        btn.addEventListener("click", () => this.cancelarVentaPorId(v.id));
        tdAccion.appendChild(btn);
      } else {
        tdAccion.textContent = "—";
      }
      tr.appendChild(tdAccion);
      this.tablaVentasBody.appendChild(tr);
    }
  }

  private renderizarTodo(): void {
    this.renderizarIndicadores();
    this.renderizarSelectFunciones();
    this.renderizarDetalleSeleccion();
    this.renderizarTablaFunciones();
    this.renderizarTablaVentas();
  }
}

new CineOrienteApp();