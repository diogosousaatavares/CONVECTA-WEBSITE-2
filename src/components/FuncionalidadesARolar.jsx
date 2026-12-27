import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ScrollReveal from "@/components/ScrollReveal";

/*
 * TODAS AS FUNCIONALIDADES, EM ÍCONES A ROLAR (27/12/2026, pedido do Diogo).
 *
 * O desenho é o dos destaques do Instagram da Convecta: uma bola branca com
 * um anel à volta, um ícone no meio e o nome por baixo. Duas filas, uma para
 * cada lado, sempre a andar. No computador param com o rato em cima; no
 * telemóvel empurram-se com o dedo.
 *
 * A regra do site vale aqui: só entra o que existe e funciona hoje. A lista
 * foi conferida com o menu do painel a 27/12/2026 (AdminLayout.jsx, menos o
 * que está em lib/modulos.js por acabar: comandas, cupões e subscrições).
 * O nome tem de caber numa linha: 17 letras, no máximo.
 *
 * OS ÍCONES SÃO EMOJIS («quero que os ícones sejam estilo emoji»). No iPhone e
 * no iPad o emoji vai escrito e é o telemóvel que o desenha: ficam os mesmos
 * dos destaques. Nos outros vem de uma folha com os da Google, os mais
 * parecidos, porque o Windows tem uns muito diferentes (ver .fr-bola i em
 * index.css). O das avaliações é sempre imagem.
 *
 * O número é o lugar na folha (public/icones/emojis-v1.webp, 7 por fila, 6
 * filas). Trocar a ordem ou tirar um é só mexer aqui; juntar um novo pede uma
 * folha nova, com nome novo (-v2).
 */
const COLUNAS = 7;
const LINHAS = 6;
const FILAS = [
  [
    [0, "📅", "Agenda"], [1, "📱", "A tua app"], [2, "💳", "Pagamentos online"],
    [3, null, "Mais avaliações"], [4, "⏰", "Lembretes"], [5, "🎁", "Fidelidade"],
    [6, "👥", "Clientes"], [7, "💰", "Caixa"], [8, "💸", "Comissões"],
    [9, "📊", "Relatórios"], [10, "🎨", "O teu design"], [11, "🎟️", "Packs"],
    [12, "⏳", "Lista de espera"], [13, "⚡", "Última hora"], [14, "🔁", "Clientes voltam"],
    [15, "🤝", "Equipa"], [16, "🗓️", "Reagendar"], [17, "🕒", "Horários"],
    [18, "📗", "Excel"], [19, "🎂", "Aniversários"], [20, "📝", "Orçamentos"],
  ],
  [
    [21, "🌙", "Marcações 24h"], [22, "🔔", "Notificações"], [23, "💶", "Menos faltas"],
    [24, "📦", "Stock"], [25, "🧴", "Produtos"], [26, "✂️", "Serviços"],
    [27, "📈", "Receitas"], [28, "🏖️", "Férias"], [29, "🏆", "Desempenho"],
    [30, "🏷️", "Descontos"], [31, "🪙", "Gorjetas"], [32, "🚚", "Fornecedores"],
    [33, "🔗", "O teu link"], [34, "🖼️", "Galeria"], [35, "💈", "Barbearia + salão"],
    [36, "📸", "Posts prontos"], [37, "✅", "Confirmação"], [38, "🛎️", "Receção"],
    [39, "🧩", "Encaixes"], [40, "🎉", "Feriados"], [41, "🔒", "Dados seguros"],
  ],
];

const lugarNaFolha = n =>
  `${((n % COLUNAS) / (COLUNAS - 1)) * 100}% ${(Math.floor(n / COLUNAS) / (LINHAS - 1)) * 100}%`;

function Lista({ itens, copia = false }) {
  return (
    <ul className="fr-lista" aria-hidden={copia || undefined}>
      {itens.map(([n, emoji, nome]) => (
        <li key={n} className="fr-item">
          <span className="fr-bola" aria-hidden="true"><i className={emoji ? undefined : "fr-google"} style={{ backgroundPosition: lugarNaFolha(n) }}>{emoji}</i></span>
          <span className="fr-nome">{nome}</span>
        </li>
      ))}
    </ul>
  );
}

/*
 * Uma fila. Leva a lista duas vezes: quando a primeira acaba de passar, a
 * segunda está no sítio dela e o ciclo recomeça sem se dar por isso.
 *
 * O dedo não mexe na fila, mexe no relógio da animação (`currentTime`). Assim
 * a volta continua sem fim para os dois lados e, ao largar, ela segue de onde
 * ficou. `touch-action: pan-y` no CSS deixa a página rolar para cima e para
 * baixo na mesma. Num browser sem `getAnimations`, a fila só anda sozinha.
 */
function Fila({ itens, volta }) {
  const trilho = useRef(null);
  const dedo = useRef(null);

  const empurrar = dx => {
    const animacao = trilho.current?.getAnimations?.()[0];
    if (!animacao) return;
    const duracao = animacao.effect.getComputedTiming().duration;
    const passo = (dx / (trilho.current.offsetWidth / 2)) * duracao * (volta ? 1 : -1);
    animacao.currentTime = (((animacao.currentTime + passo) % duracao) + duracao) % duracao;
  };

  const agarrar = e => {
    if (e.pointerType === "mouse") return;
    dedo.current = { x: e.clientX, em: e.timeStamp, v: 0 };
    e.currentTarget.classList.add("fr-na-mao");
  };
  const mexer = e => {
    const d = dedo.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    d.v = dx / Math.max(1, e.timeStamp - d.em);
    d.x = e.clientX;
    d.em = e.timeStamp;
    empurrar(dx);
  };
  // Ao largar, desliza mais um bocado e vai travando, como no telemóvel.
  const largar = e => {
    const d = dedo.current;
    if (!d) return;
    dedo.current = null;
    e.currentTarget.classList.remove("fr-na-mao");
    let v = e.type === "pointerup" && e.timeStamp - d.em < 80 ? d.v : 0;
    let antes = performance.now();
    const deslizar = agora => {
      if (dedo.current || Math.abs(v) < 0.02) return;
      const dt = Math.min(34, agora - antes);
      antes = agora;
      empurrar(v * dt);
      v *= 0.95 ** (dt / 16);
      requestAnimationFrame(deslizar);
    };
    requestAnimationFrame(deslizar);
  };

  return (
    <div className={`fr-fila${volta ? " fr-volta" : ""}`}
      onPointerDown={agarrar} onPointerMove={mexer} onPointerUp={largar} onPointerCancel={largar}>
      <div className="fr-trilho" ref={trilho}>
        <Lista itens={itens} />
        <Lista itens={itens} copia />
      </div>
    </div>
  );
}

export default function FuncionalidadesARolar() {
  return (
    <section id="funcionalidades" className="cv-sec fr">
      <ScrollReveal>
        <div className="cv-wrap" style={{ textAlign: "center" }}>
          <p className="cv-olho">Funcionalidades</p>
          <h2 className="cv-h2" style={{ margin: "0 auto" }}>Tudo à mão. <span className="cv-marca">Num só sítio.</span></h2>
        </div>
      </ScrollReveal>

      <div className="fr-filas">
        {FILAS.map((itens, i) => <Fila key={i} itens={itens} volta={i % 2 === 1} />)}
      </div>

      <div className="cv-wrap" style={{ textAlign: "center" }}>
        <Link className="cv-btn-linha" to="/funcionalidades">Ver ao pormenor <ArrowRight size={14} /></Link>
      </div>
    </section>
  );
}
