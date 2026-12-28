/* Motomar RH: paleta, entrada suave dos blocos e contagem dos números.
   Carregado no <head>, antes dos scripts das telas, sem defer.

   - [data-rh-revelar]: o bloco entra suave quando aparece na tela.
   - [data-rh-contar]:  o número conta até o valor, inclusive quando a tela troca o texto.
   Com "reduzir movimento" ligado no sistema, nada se move. */
(function (global) {
    "use strict";

    var cores = {
        vermelho: "#E8232A",
        vermelhoForte: "#D91F26",
        tinta: "#16161A",
        tinta2: "#3F3F46",
        apagado: "#71717A",
        linha: "#ECECEF",
        grade: "#F0F0F2",
        branco: "#FFFFFF",
        sucesso: "#15803D",
        categorias: [
            "#E8232A", "#27272A", "#F4A3A6", "#8E8E96", "#B5161C",
            "#D4D4D8", "#F06A6E", "#55555E", "#FAD4D5", "#BFBFC6"
        ]
    };

    // 1º grupo: com ponto de milhar ("60.148,97", "1.234"); 2º: sem milhar, decimal com vírgula ou ponto ("3,21", "2.59").
    var NUMERO = /(-?\d{1,3}(?:\.\d{3})+(?:,\d+)?(?!\d))|(-?\d+(?:[.,]\d+)?)/;

    function movimentoReduzido() {
        return typeof global.matchMedia === "function" &&
            global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    function lerNumero(texto) {
        var s = String(texto == null ? "" : texto);
        var m = NUMERO.exec(s);
        if (!m) return null;
        var bruto = m[0];
        var milhar = m[1] !== undefined;
        var decimal = !milhar && bruto.indexOf(".") !== -1 ? "." : ",";
        var posicao = bruto.indexOf(decimal);
        return {
            prefixo: s.slice(0, m.index),
            valor: Number(milhar ? bruto.replace(/\./g, "").replace(",", ".") : bruto.replace(",", ".")),
            casas: posicao === -1 ? 0 : bruto.length - posicao - 1,
            sufixo: s.slice(m.index + bruto.length),
            milhar: milhar,
            decimal: decimal
        };
    }

    function escreverNumero(molde, valor) {
        var negativo = valor < 0;
        var partes = Math.abs(valor).toFixed(molde.casas).split(".");
        var inteiro = molde.milhar ? partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") : partes[0];
        var numero = (negativo ? "-" : "") + inteiro + (partes[1] ? (molde.decimal || ",") + partes[1] : "");
        return molde.prefixo + numero + molde.sufixo;
    }

    /* ---------- contagem ---------- */

    var animacoes = new WeakMap();   // el -> id do requestAnimationFrame em curso
    var mostrado = new WeakMap();    // el -> último texto que a contagem pôs na tela
    var pendente = new WeakMap();    // el -> texto escrito por nós e ainda não visto pelo observador

    function escrever(el, texto) {
        mostrado.set(el, texto);
        if (el.textContent === texto) return;
        pendente.set(el, texto);
        el.textContent = texto;
    }

    /* Anima el até o texto alvo. A partida é `desde` (número) ou o último número mostrado;
       a última escrita é sempre exatamente o alvo. */
    function contar(el, alvo, duracaoMs, desde) {
        var duracao = duracaoMs || 900;
        alvo = String(alvo);
        el.dataset.rhAlvo = alvo;

        var anterior = animacoes.get(el);
        if (anterior) {
            global.cancelAnimationFrame(anterior);
            animacoes.delete(el);
        }

        var destino = lerNumero(alvo);
        if (!destino || movimentoReduzido() || typeof global.requestAnimationFrame !== "function") {
            escrever(el, alvo);
            return;
        }

        var partida = lerNumero(mostrado.has(el) ? mostrado.get(el) : "");
        var de = typeof desde === "number" ? desde : (partida ? partida.valor : 0);
        if (de === destino.valor) {
            escrever(el, alvo);
            return;
        }

        escrever(el, escreverNumero(destino, de));
        var inicio = null;
        function quadro(agora) {
            if (inicio === null) inicio = agora;
            var t = Math.min(1, (agora - inicio) / duracao);
            if (t >= 1) {
                animacoes.delete(el);
                escrever(el, alvo);
                return;
            }
            var suave = 1 - Math.pow(1 - t, 3);
            escrever(el, escreverNumero(destino, de + (destino.valor - de) * suave));
            animacoes.set(el, global.requestAnimationFrame(quadro));
        }
        animacoes.set(el, global.requestAnimationFrame(quadro));
    }

    function observarContagem(el) {
        var observador = new MutationObserver(function () {
            var nosso = pendente.get(el);
            pendente.delete(el);
            if (nosso !== undefined && el.textContent === nosso) return;
            contar(el, el.textContent);
        });
        observador.observe(el, { childList: true, characterData: true, subtree: true });
    }

    /* ---------- entrada dos blocos ---------- */

    function revelar(el) {
        el.classList.add("rh-visivel");
    }

    function ligarEntrada() {
        var blocos = document.querySelectorAll("[data-rh-revelar]");
        if (!document.documentElement.classList.contains("rh-anim")) return;

        Array.prototype.forEach.call(blocos, function (el) {
            var irmaos = el.parentElement
                ? Array.prototype.filter.call(el.parentElement.children, function (f) {
                    return f.hasAttribute("data-rh-revelar");
                })
                : [el];
            el.style.transitionDelay = Math.min(irmaos.indexOf(el), 5) * 70 + "ms";
        });

        var observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (entrada) {
                if (entrada.isIntersecting) {
                    revelar(entrada.target);
                    observador.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.08 });

        Array.prototype.forEach.call(blocos, function (el) { observador.observe(el); });

        /* Segurança: nada fica escondido se o observador não disparar. */
        global.setTimeout(function () {
            Array.prototype.forEach.call(document.querySelectorAll("[data-rh-revelar]"), revelar);
        }, 2500);
    }

    function ajustarGraficos() {
        if (!global.Chart || !global.Chart.defaults) return;
        if (movimentoReduzido()) {
            global.Chart.defaults.animation = false;
        } else {
            global.Chart.defaults.animation.duration = 900;
            global.Chart.defaults.animation.easing = "easeOutQuart";
        }
    }

    // No celular o menu vira uma faixa que rola de lado: traz o item da tela aberta para o meio da faixa.
    function mostrarItemAtivo() {
        var menu = document.querySelector(".menu");
        var ativo = menu && menu.querySelector("a.active");
        if (!ativo || menu.scrollWidth <= menu.clientWidth) return;
        var m = menu.getBoundingClientRect();
        var a = ativo.getBoundingClientRect();
        if (a.left >= m.left && a.right <= m.right) return;
        menu.scrollLeft += (a.left - m.left) - (m.width - a.width) / 2;
    }

    function iniciar() {
        ligarEntrada();   // primeiro: tem a garantia de que nenhum bloco fica escondido
        mostrarItemAtivo();
        // Com a fonte definitiva os itens ficam mais largos: confere de novo quando ela chegar.
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(mostrarItemAtivo);
        Array.prototype.forEach.call(document.querySelectorAll("[data-rh-contar]"), function (el) {
            contar(el, el.textContent.trim(), 900, 0);
            observarContagem(el);
        });
        ajustarGraficos();
    }

    var RH = {
        cores: cores,
        movimentoReduzido: movimentoReduzido,
        lerNumero: lerNumero,
        escreverNumero: escreverNumero,
        contar: contar,
        iniciar: iniciar
    };

    if (typeof document !== "undefined") {
        if (!movimentoReduzido() && typeof global.IntersectionObserver === "function") {
            document.documentElement.classList.add("rh-anim");
        }
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", iniciar);
        } else {
            iniciar();
        }
    }

    global.RH = RH;
    if (typeof module !== "undefined" && module.exports) module.exports = RH;
})(typeof window !== "undefined" ? window : globalThis);
