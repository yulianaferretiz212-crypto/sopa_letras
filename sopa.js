// Sopa de letras MoProSoft

// las 14 filas de la sopa
var letras = [
  "BLUDUGERENCIAN",
  "EVALPROSOFTYYB",
  "RNCOGUUFLJZRTY",
  "OLOSGYNSZILFNN",
  "RPCIYZEAAGOBON",
  "VRTEIMZBMSBIFY",
  "PEUIYRANONCGAN",
  "GAFPMTARVAIDNY",
  "NLHTKIPBRGFZVC",
  "LITOROZESPACBE",
  "VZDRMTPAIVEBMC",
  "SAAJMOCCDTPNGJ",
  "NDHRNDCDVOMSOO",
  "POCYGYJRODTFMF"
];
var tamano = 14;

// donde empieza cada palabra: [fila, columna, avance en fila, avance en columna]
var palabras = {
  EVALPROSOFT: [1, 0, 0, 1],
  OPTIMIZADO: [3, 0, 1, 1],
  MOPROSOFT: [10, 4, -1, 1],
  OPERACION: [11, 5, -1, 1],
  REALIZADO: [5, 1, 1, 0],
  GERENCIA: [0, 5, 0, 1],
  OKTABA: [9, 3, -1, 1],
  PYMES: [7, 3, -1, 1],
  NYCE: [6, 13, 1, 0],
  UNAM: [2, 5, 1, 1]
};

// cada pista con su respuesta
var pistas = [
  ["Modelo mexicano de procesos para el desarrollo y mantenimiento de software, pensado para PyMEs.", "MOPROSOFT"],
  ["Método para evaluar la capacidad de los procesos del modelo; se basa en ISO/IEC 15504.", "EVALPROSOFT"],
  ["Organismo mexicano de Normalización y Certificación Electrónica que administra la norma NMX-I-059.", "NYCE"],
  ["Categoría que agrupa la Administración de Proyectos Específicos y el Desarrollo y Mantenimiento de Software.", "OPERACION"],
  ["Categoría intermedia que gestiona procesos, proyectos y recursos.", "GERENCIA"],
  ["Siglas de las pequeñas y medianas empresas a las que se dirige el modelo.", "PYMES"],
  ["Apellido de la investigadora de la UNAM que coordinó el desarrollo del modelo.", "OKTABA"],
  ["Nivel 1 de capacidad: el proceso se ejecuta y logra su propósito.", "REALIZADO"],
  ["Nivel 5 de capacidad: el proceso se mejora de forma continua.", "OPTIMIZADO"],
  ["Universidad cuya Facultad de Ciencias elaboró el modelo.", "UNAM"]
];

// para mostrar la respuesta con acento
var conAcento = { OPERACION: "OPERACIÓN" };

// colores de las rayas de marcador
var colores = ["#F3CF5E", "#8DB8E6"];

// elementos de la pagina
var cuadricula = document.getElementById("cuadricula");
var envoltorio = document.getElementById("envoltorio");
var marcas = document.getElementById("marcas");
var lista = document.getElementById("lista");
var contador = document.getElementById("contador");
var reloj = document.getElementById("reloj");
var mensaje = document.getElementById("mensaje");
var botonReiniciar = document.getElementById("reiniciar");

// variables del juego
var encontradas = [];
var inicio = null;
var ancla = null;
var arrastrando = false;
var tiempoInicio = null;
var cronometro = null;
var celdas = [];

// ---------- crear el tablero y la lista de pistas ----------
function crearTablero() {
  for (var f = 0; f < tamano; f++) {
    for (var c = 0; c < tamano; c++) {
      var celda = document.createElement("div");
      celda.className = "celda";
      celda.dataset.fila = f;
      celda.dataset.col = c;
      celda.textContent = letras[f][c];
      cuadricula.appendChild(celda);
      celdas.push(celda);
    }
  }
}

function celdaEn(fila, col) {
  return celdas[fila * tamano + col];
}

function crearPistas() {
  for (var i = 0; i < pistas.length; i++) {
    var li = document.createElement("li");
    li.id = "pista-" + pistas[i][1];
    li.innerHTML = '<span class="texto">' + pistas[i][0] + "</span>";
    lista.appendChild(li);
  }
}

// ---------- seleccion de letras ----------

// devuelve las celdas en linea recta de a hasta b (o null si no es recta)
function obtenerLinea(a, b) {
  var df = b.fila - a.fila;
  var dc = b.col - a.col;

  var recta = df === 0 || dc === 0 || Math.abs(df) === Math.abs(dc);
  if (!recta) {
    return null;
  }

  var pasos = Math.max(Math.abs(df), Math.abs(dc));
  var sf = Math.sign(df);
  var sc = Math.sign(dc);
  var camino = [];

  for (var i = 0; i <= pasos; i++) {
    camino.push({ fila: a.fila + sf * i, col: a.col + sc * i });
  }
  return camino;
}

// pinta las celdas del camino (si no hay camino, limpia todo)
function pintar(camino) {
  for (var i = 0; i < celdas.length; i++) {
    celdas[i].classList.remove("activa");
  }
  if (camino) {
    for (var j = 0; j < camino.length; j++) {
      celdaEn(camino[j].fila, camino[j].col).classList.add("activa");
    }
  }
}

// saca la fila y columna de la celda que esta debajo del dedo o mouse
function posicion(elemento) {
  if (elemento && elemento.classList && elemento.classList.contains("celda")) {
    return { fila: Number(elemento.dataset.fila), col: Number(elemento.dataset.col) };
  }
  return null;
}

function quitarAncla() {
  if (ancla) {
    celdaEn(ancla.fila, ancla.col).classList.remove("ancla");
    ancla = null;
  }
}

// ---------- revisar si la seleccion es una palabra ----------
function revisar(camino) {
  if (!camino || camino.length < 2) {
    return false;
  }

  var texto = "";
  for (var i = 0; i < camino.length; i++) {
    texto += letras[camino[i].fila][camino[i].col];
  }
  var alReves = texto.split("").reverse().join("");

  for (var palabra in palabras) {
    if (encontradas.includes(palabra)) {
      continue;
    }

    var datos = palabras[palabra];
    var fila = datos[0];
    var col = datos[1];
    var largo = palabra.length - 1;
    var primera = camino[0];
    var ultima = camino[camino.length - 1];
    var fin = { fila: fila + datos[2] * largo, col: col + datos[3] * largo };

    // puede seleccionarse de inicio a fin o de fin a inicio
    var derecho = texto === palabra && primera.fila === fila && primera.col === col;
    var inverso = alReves === palabra && ultima.fila === fila && ultima.col === col &&
                  primera.fila === fin.fila && primera.col === fin.col;

    if (derecho || inverso) {
      encontradas.push(palabra);
      actualizar();
      return true;
    }
  }
  return false;
}

// ---------- dibujar las rayas sobre las palabras encontradas ----------
function dibujarMarcas() {
  var ancho = envoltorio.clientWidth;
  var alto = envoltorio.clientHeight;
  var anchoCelda = ancho / tamano;
  var altoCelda = alto / tamano;
  var lineas = "";
  var n = 0;

  marcas.setAttribute("viewBox", "0 0 " + ancho + " " + alto);

  for (var palabra in palabras) {
    if (!encontradas.includes(palabra)) {
      continue;
    }

    var datos = palabras[palabra];
    var largo = palabra.length - 1;
    var x1 = (datos[1] + 0.5) * anchoCelda;
    var y1 = (datos[0] + 0.5) * altoCelda;
    var x2 = (datos[1] + datos[3] * largo + 0.5) * anchoCelda;
    var y2 = (datos[0] + datos[2] * largo + 0.5) * altoCelda;
    var color = colores[n % 2];
    n++;

    lineas += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
              '" stroke="' + color + '" stroke-opacity=".65" stroke-width="' + (anchoCelda * 0.78) +
              '" stroke-linecap="round"/>';
  }
  marcas.innerHTML = lineas;
}

// ---------- reloj ----------
function actualizarReloj() {
  var segundos = Math.floor((Date.now() - tiempoInicio) / 1000);
  var minutos = Math.floor(segundos / 60);
  var resto = segundos % 60;
  reloj.textContent = minutos + ":" + (resto < 10 ? "0" : "") + resto;
}

function iniciarReloj() {
  if (!tiempoInicio) {
    tiempoInicio = Date.now();
    cronometro = setInterval(actualizarReloj, 1000);
  }
}

// ---------- actualizar pantalla ----------
function actualizar() {
  contador.textContent = encontradas.length + " de 10 encontradas";

  for (var i = 0; i < pistas.length; i++) {
    var texto = pistas[i][0];
    var palabra = pistas[i][1];
    var li = document.getElementById("pista-" + palabra);
    var listo = encontradas.includes(palabra);

    li.classList.toggle("hecho", listo);
    li.innerHTML = '<span class="texto">' + texto + "</span>";
    if (listo) {
      li.innerHTML += '<span class="respuesta">' + (conAcento[palabra] || palabra) + "</span>";
    }
  }

  if (encontradas.length === 10) {
    clearInterval(cronometro);
    mensaje.textContent = "¡Lo lograste! Encontraste las 10 palabras en " + reloj.textContent + ".";
    mensaje.classList.add("mostrar");
  }

  dibujarMarcas();
}

// ---------- eventos del mouse y del dedo ----------
envoltorio.addEventListener("pointerdown", function (e) {
  var p = posicion(document.elementFromPoint(e.clientX, e.clientY));
  if (!p) {
    return;
  }
  iniciarReloj();

  // si ya habia una primera letra tocada, esta es la ultima
  if (ancla && (ancla.fila !== p.fila || ancla.col !== p.col)) {
    revisar(obtenerLinea(ancla, p));
    quitarAncla();
    pintar(null);
    return;
  }

  inicio = p;
  arrastrando = true;
  pintar([p]);
  envoltorio.setPointerCapture(e.pointerId);
});

envoltorio.addEventListener("pointermove", function (e) {
  if (!arrastrando) {
    return;
  }
  var p = posicion(document.elementFromPoint(e.clientX, e.clientY));
  if (!p) {
    return;
  }
  var camino = obtenerLinea(inicio, p);
  if (camino) {
    pintar(camino);
  }
});

envoltorio.addEventListener("pointerup", function (e) {
  if (!arrastrando) {
    return;
  }
  arrastrando = false;


  

  var p = posicion(document.elementFromPoint(e.clientX, e.clientY));

  // se arrastro hasta otra letra
  if (p && (p.fila !== inicio.fila || p.col !== inicio.col)) {
    revisar(obtenerLinea(inicio, p));
    pintar(null);
    quitarAncla();
    return;
  }

  // solo se toco una letra: queda marcada como la primera
  pintar(null);
  if (ancla && ancla.fila === inicio.fila && ancla.col === inicio.col) {
    quitarAncla();
    return;
  }
  quitarAncla();
  ancla = inicio;
  celdaEn(ancla.fila, ancla.col).classList.add("ancla");
});

envoltorio.addEventListener("pointercancel", function () {
  arrastrando = false;
  pintar(null);
});

botonReiniciar.addEventListener("click", function () {
  encontradas = [];
  quitarAncla();
  pintar(null);
  clearInterval(cronometro);
  tiempoInicio = null;
  reloj.textContent = "0:00";
  mensaje.classList.remove("mostrar");
  actualizar();
});

// si cambia el tamaño de la ventana hay que volver a dibujar las rayas
window.addEventListener("resize", dibujarMarcas);

// ---------- iniciar ----------
crearTablero();
crearPistas();
actualizar();
