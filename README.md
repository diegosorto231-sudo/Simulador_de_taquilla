# CineOriente - Sistema de Taquilla

Simulador web de taquilla de cine desarrollado con **TypeScript**, **HTML5** y **CSS3** (compatible con **Vite**), que carga funciones desde un archivo JSON y gestiona ventas, cancelaciones, filtros y métricas en tiempo real.

## Estructura del proyecto
- `index.html`: Interfaz de usuario dividida en indicadores superiores, cartelera filtrable, formularios de venta/cancelación e historial.
- `src/main.ts`: Lógica principal (`CineOrienteApp`) con tipado (`FuncionCine`, `VentaEntrada`), validación del JSON, control de cupos, registro y cancelación de ventas, y actualización del DOM.
- `public/recurso.json` (o `recurso.json`): Catálogo inicial de funciones con horario, precio y cupos disponibles.
- `src/style.css`: Estilos en tema oscuro, diseño en cuadrícula adaptable y estados visuales para mensajes, tablas y ventas vigentes/canceladas.

## Funcionalidades principales
- **Carga y validación de datos:** Obtiene las funciones mediante `fetch` (`no-store`) y verifica estructura, tipos y valores válidos antes de habilitar los controles.
- **Búsqueda y filtros:** Permite filtrar funciones por nombre de película o disponibilidad (`Todas`, `Con cupos`, `Agotadas`), y filtrar el historial de ventas (`Todas`, `Vigentes`, `Canceladas`).
- **Venta y cancelación de entradas:** Descuenta cupos al confirmar una venta válida y devuelve los cupos correspondientes al cancelar una venta vigente por ID.
- **Indicadores en vivo:** Actualiza automáticamente el total de entradas vigentes vendidas y la recaudación vigente.

## Ejecución local
1. Instala dependencias (si usas Vite):
   ```bash
   npm install