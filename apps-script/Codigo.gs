/**
 * Reto cruzado · backend en Google Sheets
 * Pega este código en Extensiones > Apps Script de una hoja de cálculo nueva.
 * 1) Cambia la clave de abajo.  2) Ejecuta configurar() una vez.  3) Implementa como aplicación web.
 */

// Clave para entrar como facilitador (en la página: agrega #facilitar al final del enlace).
const CLAVE_FACILITADOR = 'cambia-esta-clave';

const HOJAS = {
  estado:        { nombre: 'Estado',        columnas: ['clave', 'valor_json'] },
  participantes: { nombre: 'Participantes', columnas: ['id', 'nombre', 'area', 'orden'] },
  carpetas:      { nombre: 'Carpetas',      columnas: ['id', 'problema_1', 'problema_2', 'problema_3'] },
  aportes:       { nombre: 'Aportes',       columnas: ['id', 'carpeta', 'pregunta', 'ideas_json'] },
  votos:         { nombre: 'Votos',         columnas: ['id', 'votos_json'] }
};
const AREAS = ['comercial', 'servicio', 'academico', 'otra'];
const CACHE_KEY = 'reto-snap';

/* ---------- instalación ---------- */
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HOJAS).forEach(function (k) {
    const h = HOJAS[k];
    let sh = ss.getSheetByName(h.nombre);
    if (!sh) sh = ss.insertSheet(h.nombre);
    sh.getRange(1, 1, 1, h.columnas.length).setValues([h.columnas]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  invalidar();
}

/* ---------- web app ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.accion === 'verificar') return json({ ok: p.clave === CLAVE_FACILITADOR });
  return json({ ok: true, datos: leerTodo(), ahora: Date.now() });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, error: 'mensaje inválido' }); }
  const admin = ['estado', 'quitar', 'reiniciar']; // 'voltear' lo puede usar cualquier persona sentada
  if (admin.indexOf(b.accion) >= 0 && b.clave !== CLAVE_FACILITADOR) return json({ ok: false, error: 'clave' });
  if (admin.indexOf(b.accion) < 0 && !idValido(b.id)) return json({ ok: false, error: 'identificador inválido' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json({ ok: false, error: 'la hoja está ocupada, intenta de nuevo' });
  try {
    switch (b.accion) {
      case 'unirse': {
        const nombre = texto(b.nombre, 40);
        if (!nombre) return json({ ok: false, error: 'falta el nombre' });
        const area = AREAS.indexOf(b.area) >= 0 ? b.area : 'otra';
        const prev = buscarFila('participantes', b.id);
        const orden = prev ? prev.valores[3] : Date.now();
        guardarFila('participantes', b.id, [b.id, nombre, area, orden]);
        break;
      }
      case 'problemas': {
        const pr = Array.isArray(b.problemas) ? b.problemas : [];
        guardarFila('carpetas', b.id, [b.id, texto(pr[0], 400), texto(pr[1], 400), texto(pr[2], 400)]);
        break;
      }
      case 'aporte': {
        const ideas = (Array.isArray(b.ideas) ? b.ideas : []).slice(0, 40)
          .filter(function (i) { return i && typeof i.t === 'string' && typeof i.k === 'string'; })
          .map(function (i) { return { k: String(i.k).slice(0, 24), t: String(i.t).slice(0, 280), c: Number.isInteger(i.c) ? i.c : null }; });
        guardarFila('aportes', b.id, [b.id, idValido(b.carpeta) ? b.carpeta : '', texto(b.hmw, 240), JSON.stringify(ideas)]);
        break;
      }
      case 'votar': {
        const v = (Array.isArray(b.ideas) ? b.ideas : []).filter(function (x) { return typeof x === 'string'; }).slice(0, 3);
        guardarFila('votos', b.id, [b.id, JSON.stringify(v)]);
        break;
      }
      case 'voltear': {
        const carta = Number(b.carta);
        const total = Math.min(30, Math.max(1, Number(b.total) || 8));
        if (!Number.isInteger(carta) || carta < 0 || carta >= total) return json({ ok: false, error: 'Esa carta no existe.' });
        if (!buscarFila('participantes', b.id)) return json({ ok: false, error: 'Siéntate a la mesa para poder voltear cartas.' });
        const est = leerEstado();
        const volteadas = Array.isArray(est.volteadas) ? est.volteadas : [];
        if (volteadas.indexOf(carta) >= 0) break;
        if (!est.asign || !Object.keys(est.asign).length) return json({ ok: false, error: 'Las cartas se voltean después de revolver las carpetas.' });
        if (est.fase === 'votacion' || est.fase === 'cierre') return json({ ok: false, error: 'La ronda de ideas ya terminó.' });
        const ahora = Date.now();
        if (Number.isInteger(est.activa) && typeof est.timerFin === 'number' && est.timerFin > ahora + 3000) {
          return json({ ok: false, error: 'Alguien ya volteó la carta de esta ronda. Espera a que termine el tiempo.' });
        }
        if (!Array.isArray(est.mazo) || est.mazo.length !== total) est.mazo = barajar(Array.from({ length: total }, function (_, i) { return i; }));
        est.volteadas = volteadas.concat([carta]);
        est.activa = carta;
        est.timerFin = ahora + 5 * 60000;
        est.volteadaPor = b.id;
        if (!est.fase || est.fase === 'problemas' || est.fase === 'pregunta') est.fase = 'ideas';
        guardarFila('estado', 'estado', ['estado', JSON.stringify(est)]);
        break;
      }
      case 'estado': {
        guardarFila('estado', 'estado', ['estado', JSON.stringify(b.estado || {})]);
        break;
      }
      case 'quitar': {
        ['participantes', 'carpetas', 'aportes', 'votos'].forEach(function (k) { borrarFila(k, b.quitarId); });
        break;
      }
      case 'reiniciar': {
        ['carpetas', 'aportes', 'votos'].forEach(vaciarHoja);
        guardarFila('estado', 'estado', ['estado', JSON.stringify(b.estado || {})]);
        break;
      }
      default:
        return json({ ok: false, error: 'acción desconocida' });
    }
    invalidar();
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true, datos: leerTodo(), ahora: Date.now() });
}

/* ---------- lectura ---------- */
function leerTodo() {
  const cache = CacheService.getScriptCache();
  const c = cache.get(CACHE_KEY);
  if (c) return JSON.parse(c);

  const datos = { estado: null, participantes: {}, carpetas: {}, aportes: {}, votos: {} };
  filas('estado').forEach(function (r) { if (r[0] === 'estado') datos.estado = parse(r[1], null); });
  filas('participantes').forEach(function (r) { datos.participantes[r[0]] = { nombre: String(r[1]), area: String(r[2]), orden: Number(r[3]) || 0 }; });
  filas('carpetas').forEach(function (r) { datos.carpetas[r[0]] = { problemas: [String(r[1]), String(r[2]), String(r[3])] }; });
  filas('aportes').forEach(function (r) { datos.aportes[r[0]] = { carpeta: String(r[1]) || null, hmw: String(r[2]), ideas: parse(r[3], []) }; });
  filas('votos').forEach(function (r) { datos.votos[r[0]] = { ideas: parse(r[1], []) }; });

  try { cache.put(CACHE_KEY, JSON.stringify(datos), 20); } catch (err) { /* demasiado grande para la caché */ }
  return datos;
}

function leerEstado() {
  const f = buscarFila('estado', 'estado');
  const e = f ? parse(f.valores[1], {}) : {};
  return e && typeof e === 'object' ? e : {};
}
function barajar(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* ---------- utilidades de hoja ---------- */
function hoja(k) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJAS[k].nombre);
  if (!sh) throw new Error('Falta la pestaña ' + HOJAS[k].nombre + '. Ejecuta configurar().');
  return sh;
}
function filas(k) {
  const sh = hoja(k);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, HOJAS[k].columnas.length).getValues()
    .filter(function (r) { return r[0] !== '' && r[0] !== null; });
}
function buscarFila(k, id) {
  const sh = hoja(k);
  const n = sh.getLastRow() - 1;
  if (n < 1) return null;
  const vals = sh.getRange(2, 1, n, HOJAS[k].columnas.length).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(id)) return { fila: i + 2, valores: vals[i] };
  return null;
}
function guardarFila(k, id, valores) {
  const sh = hoja(k);
  const f = buscarFila(k, id);
  if (f) sh.getRange(f.fila, 1, 1, valores.length).setValues([valores]);
  else sh.appendRow(valores);
}
function borrarFila(k, id) {
  const f = buscarFila(k, id);
  if (f) hoja(k).deleteRow(f.fila);
}
function vaciarHoja(k) {
  const sh = hoja(k);
  const n = sh.getLastRow() - 1;
  if (n > 0) sh.getRange(2, 1, n, HOJAS[k].columnas.length).clearContent();
}
function invalidar() { CacheService.getScriptCache().remove(CACHE_KEY); }

function idValido(id) { return typeof id === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(id); }
// Evita que un texto que empiece por = + - @ se interprete como fórmula.
function texto(s, max) {
  let t = typeof s === 'string' ? s.trim().slice(0, max) : '';
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}
function parse(s, def) { try { return JSON.parse(s); } catch (e) { return def; } }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
