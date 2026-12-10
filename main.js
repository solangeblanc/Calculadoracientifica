const pantalla = document.getElementById("pantalla");
const expresionEl = document.getElementById("expresion");
const modoAnguloBtn = document.getElementById("modo-angulo");
const botones = document.querySelectorAll(".btn");

let esGrados = true; // true = DEG, false = RAD
let recienCalculado = false;

modoAnguloBtn.addEventListener("click", () => {
    esGrados = !esGrados;
    modoAnguloBtn.textContent = esGrados ? "DEG" : "RAD";
});

function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
        throw new Error("Factorial inválido");
    }
    let res = 1;
    for (let i = 2; i <= n; i++) {
        res *= i;
    }
    return res;
}

function convertirAngulo(valor) {
    return esGrados ? (valor * Math.PI) / 180 : valor;
}

function evaluarExpresion(exprLimpia) {
    // Reemplaza potencia '^' por '**' y símbolos visibles por equivalentes JS
    let jsExpr = exprLimpia
        .replace(/π/g, `(${Math.PI})`)
        .replace(/\be\b/g, `(${Math.E})`)
        .replace(/\^/g, "**");

    // Solo permite caracteres matemáticos seguros antes de compilar
    if (!/^[0-9+\-*/().%\s*a-zA-Z]+$/.test(jsExpr)) {
        throw new Error("Caracteres no permitidos");
    }

    const ambito = {
        sin: (x) => {
            const val = Math.sin(convertirAngulo(x));
            return Math.abs(val) < 1e-12 ? 0 : Number(val.toFixed(12));
        },
        cos: (x) => {
            const val = Math.cos(convertirAngulo(x));
            return Math.abs(val) < 1e-12 ? 0 : Number(val.toFixed(12));
        },
        tan: (x) => {
            if (esGrados && Math.abs(x % 180) === 90) {
                throw new Error("Tangente indefinida");
            }
            const val = Math.tan(convertirAngulo(x));
            return Math.abs(val) < 1e-12 ? 0 : Number(val.toFixed(12));
        },
        log: (x) => {
            if (x <= 0) throw new Error("Logaritmo inválido");
            return Number(Math.log10(x).toFixed(12));
        },
        ln: (x) => {
            if (x <= 0) throw new Error("Logaritmo natural inválido");
            return Number(Math.log(x).toFixed(12));
        },
        sqrt: (x) => {
            if (x < 0) throw new Error("Raíz negativa");
            return Number(Math.sqrt(x).toFixed(12));
        },
        fact: factorial
    };

    const fn = new Function(
        ...Object.keys(ambito),
        `"use strict"; return (${jsExpr});`
    );

    const resultado = fn(...Object.values(ambito));

    if (typeof resultado !== "number" || !Number.isFinite(resultado)) {
        throw new Error("Resultado no finito");
    }

    return Number(resultado.toFixed(10)).toString();
}

function aplicarFuncionUnaria(fnName) {
    const actual = pantalla.textContent;
    if (actual === "Error!") {
        pantalla.textContent = "0";
        return;
    }

    try {
        if (fnName === "sq") {
            const val = Number(evaluarExpresion(actual));
            expresionEl.textContent = `(${actual})²`;
            pantalla.textContent = Number((val * val).toFixed(10)).toString();
            recienCalculado = true;
            return;
        }

        if (fnName === "pct") {
            const val = Number(evaluarExpresion(actual));
            expresionEl.textContent = `${actual}%`;
            pantalla.textContent = Number((val / 100).toFixed(10)).toString();
            recienCalculado = true;
            return;
        }

        if (fnName === "sign") {
            if (actual === "0") return;
            pantalla.textContent = actual.startsWith("-") ? actual.slice(1) : `-${actual}`;
            return;
        }

        const etiqueta = fnName === "sqrt" ? `√(${actual})` : `${fnName}(${actual})`;
        const resultado = evaluarExpresion(`${fnName}(${actual})`);
        expresionEl.textContent = etiqueta;
        pantalla.textContent = resultado;
        recienCalculado = true;
    } catch {
        pantalla.textContent = "Error!";
        recienCalculado = true;
    }
}

function limpiarTodo() {
    pantalla.textContent = "0";
    expresionEl.textContent = "";
    recienCalculado = false;
}

function borrarUltimo() {
    if (pantalla.textContent === "Error!" || recienCalculado) {
        limpiarTodo();
        return;
    }
    if (pantalla.textContent.length <= 1) {
        pantalla.textContent = "0";
    } else {
        pantalla.textContent = pantalla.textContent.slice(0, -1);
    }
}

function calcularIgual() {
    const expr = pantalla.textContent;
    if (expr === "Error!") return;

    try {
        expresionEl.textContent = expr;
        pantalla.textContent = evaluarExpresion(expr);
        recienCalculado = true;
    } catch {
        pantalla.textContent = "Error!";
        recienCalculado = true;
    }
}

function insertarValor(texto, esOperador = false) {
    if (pantalla.textContent === "Error!") {
        pantalla.textContent = esOperador ? "0" : texto;
        recienCalculado = false;
        return;
    }

    if (recienCalculado && !esOperador) {
        pantalla.textContent = texto;
        expresionEl.textContent = "";
        recienCalculado = false;
        return;
    }

    recienCalculado = false;

    if (pantalla.textContent === "0" && !esOperador && texto !== ".") {
        pantalla.textContent = texto;
    } else {
        pantalla.textContent += texto;
    }
}

botones.forEach((boton) => {
    boton.addEventListener("click", () => {
        if (boton.id === "c") {
            limpiarTodo();
            return;
        }

        if (boton.id === "borrar") {
            borrarUltimo();
            return;
        }

        if (boton.dataset.action === "igual") {
            calcularIgual();
            return;
        }

        if (boton.dataset.fn) {
            aplicarFuncionUnaria(boton.dataset.fn);
            return;
        }

        if (boton.dataset.op) {
            insertarValor(boton.dataset.op, true);
            return;
        }

        if (boton.dataset.val) {
            insertarValor(boton.dataset.val, false);
        }
    });
});

// Soporte básico de teclado físico
document.addEventListener("keydown", (e) => {
    if (/^[0-9+\-*/().^]$/.test(e.key)) {
        insertarValor(e.key, /^[+\-*/^]$/.test(e.key));
    } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        calcularIgual();
    } else if (e.key === "Backspace") {
        borrarUltimo();
    } else if (e.key === "Escape") {
        limpiarTodo();
    }
});



