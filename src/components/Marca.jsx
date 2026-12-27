import React from "react";

/*
 * O título da marca (kit de dezembro de 2026): uma frase, duas letras.
 *
 * A primeira parte apresenta a situação, em Manrope; a segunda revela o
 * detalhe que muda a história, em Cormorant Garamond itálico. O texto é
 * sempre o mesmo — `italico` só diz que pedaço DO FIM muda de letra:
 *
 *   <Marca texto="Agenda online para barbearias" italico="para barbearias" />
 *
 * Se o pedaço não for mesmo o fim da frase, escreve-se tudo na letra de
 * cima: mais vale um título simples do que um título cortado.
 *
 * Quem escreve o título à mão no JSX usa só a classe: <span className="cv-marca">.
 */
export default function Marca({ texto, italico }) {
  if (typeof texto !== "string" || !italico || !texto.endsWith(italico)) return <>{texto}</>;
  return <>{texto.slice(0, texto.length - italico.length)}<span className="cv-marca">{italico}</span></>;
}
