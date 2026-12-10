/**
 * Layout do laudo em PDF (A4 retrato), feito com @react-pdf/renderer.
 * Funciona como React: <View> é uma caixa, <Text> é texto, <Image> é imagem.
 * Fonte Helvetica (padrão do PDF), que já tem acentos do português.
 */
import { Document, Font, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { DadosLaudo, FotoLaudo, ItemLaudo } from './dadosLaudo';
import { ROTULO_STATUS, type StatusItem } from '../core/modelos/tipos';
import { formatarData, formatarDataHora } from '../core/validacao/datas';
import { hashCurto } from '../core/laudo/laudo';

// Desliga a quebra automática de palavras com hífen (que é pensada para o inglês)
Font.registerHyphenationCallback((palavra) => [palavra]);

const CINZA = '#64748b';
const BORDA = '#cbd5e1';

const s = StyleSheet.create({
  pagina: { paddingTop: 32, paddingBottom: 48, paddingHorizontal: 32, fontSize: 8.5, fontFamily: 'Helvetica', color: '#0f172a' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingBottom: 8, marginBottom: 10, borderBottomWidth: 2 },
  logo: { width: 90, height: 50, objectFit: 'contain', marginRight: 10 },
  imobNome: { fontSize: 11, fontFamily: 'Helvetica-Bold' },
  pequeno: { fontSize: 7.5, color: CINZA },
  tituloBox: { alignItems: 'flex-end', marginLeft: 'auto' },
  titulo: { fontSize: 12.5, fontFamily: 'Helvetica-Bold', lineHeight: 1.5 },
  secao: { fontSize: 10, fontFamily: 'Helvetica-Bold', marginTop: 10, marginBottom: 5, paddingBottom: 2, borderBottomWidth: 0.75, borderBottomColor: BORDA },
  grade: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  bloco: { width: '50%', padding: 3 },
  blocoInterno: { borderWidth: 0.75, borderColor: BORDA, borderRadius: 3, padding: 5, minHeight: 44 },
  rotulo: { fontSize: 7, color: CINZA, textTransform: 'uppercase', marginBottom: 2 },
  negrito: { fontFamily: 'Helvetica-Bold' },
  resumo: { flexDirection: 'row', gap: 6 },
  resumoCaixa: { flex: 1, borderWidth: 0.75, borderColor: BORDA, borderRadius: 3, padding: 5, alignItems: 'center' },
  resumoNumero: { fontSize: 15, fontFamily: 'Helvetica-Bold', lineHeight: 1.2, marginBottom: 1 },
  ambiente: { fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: '#fff', paddingVertical: 3, paddingHorizontal: 5, marginTop: 8 },
  linhaTabela: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: BORDA, borderLeftWidth: 0.5, borderLeftColor: BORDA, borderRightWidth: 0.5, borderRightColor: BORDA },
  cabTabela: { backgroundColor: '#f1f5f9', fontFamily: 'Helvetica-Bold', fontSize: 7.5 },
  celula: { padding: 4 },
  miniaturas: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 2 },
  miniatura: { width: 46, height: 46, objectFit: 'cover' },
  rotuloFoto: { fontSize: 6, color: CINZA, textAlign: 'center' },
  rodapeTexto: { position: 'absolute', bottom: 18, fontSize: 7, color: CINZA, width: 300 },
  rodapeLinha: { position: 'absolute', bottom: 30, left: 32, right: 32, borderTopWidth: 0.5, borderTopColor: BORDA },
  assinaturas: { flexDirection: 'row', gap: 12, marginTop: 24 },
  assinaturaBox: { flex: 1, alignItems: 'center' },
  assinaturaImg: { height: 42, width: '100%', objectFit: 'contain' },
  assinaturaLinha: { borderTopWidth: 0.75, borderTopColor: '#0f172a', width: '100%', marginTop: 2, paddingTop: 3, alignItems: 'center' },
  anexoGrade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  anexoFoto: { width: '48.5%', marginBottom: 10 },
  anexoImg: { width: '100%', height: 200, objectFit: 'contain', backgroundColor: '#f1f5f9' },
});

const COR_STATUS: Record<string, string> = { conforme: '#15803d', nao_conforme: '#b91c1c', na: CINZA };

function Status({ valor }: { valor: StatusItem }) {
  if (!valor) return <Text style={{ color: CINZA }}>—</Text>;
  return <Text style={{ color: COR_STATUS[valor], fontFamily: 'Helvetica-Bold' }}>{ROTULO_STATUS[valor]}</Text>;
}

function Miniaturas({ fotos }: { fotos: FotoLaudo[] }) {
  if (!fotos.length) return null;
  return (
    <View style={s.miniaturas}>
      {fotos.map((f) => (
        <View key={f.rotulo}>
          <Image src={f.miniatura} style={s.miniatura} />
          <Text style={s.rotuloFoto}>{f.rotulo}</Text>
        </View>
      ))}
    </View>
  );
}

function Bloco({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <View style={s.bloco}>
      <View style={s.blocoInterno}>
        <Text style={s.rotulo}>{rotulo}</Text>
        {children}
      </View>
    </View>
  );
}

function LinhaItem({ item, saida }: { item: ItemLaudo; saida: boolean }) {
  if (!saida) {
    return (
      <View style={s.linhaTabela} wrap={false}>
        <View style={[s.celula, { width: '26%' }]}><Text>{item.nome}</Text></View>
        <View style={[s.celula, { width: '14%' }]}><Status valor={item.status} /></View>
        <View style={[s.celula, { width: '60%' }]}>
          {item.observacao ? <Text>{item.observacao}</Text> : null}
          <Miniaturas fotos={item.fotos} />
        </View>
      </View>
    );
  }
  return (
    <View style={s.linhaTabela} wrap={false}>
      <View style={[s.celula, { width: '20%' }]}><Text>{item.nome}</Text></View>
      <View style={[s.celula, { width: '40%', backgroundColor: '#f8fafc' }]}>
        {item.entrada ? (
          <>
            <Status valor={item.entrada.status} />
            {item.entrada.observacao ? <Text>{item.entrada.observacao}</Text> : null}
            <Miniaturas fotos={item.entrada.fotos} />
          </>
        ) : <Text style={{ color: CINZA }}>Item não constava na entrada</Text>}
      </View>
      <View style={[s.celula, { width: '40%' }]}>
        <Status valor={item.status} />
        {item.observacao ? <Text>{item.observacao}</Text> : null}
        <Miniaturas fotos={item.fotos} />
        {item.divergiuDaIA && <Text style={{ fontSize: 6.5, color: CINZA, marginTop: 2 }}>* Decisão do avaliador diferente da sugestão automática.</Text>}
      </View>
    </View>
  );
}

export function LaudoPDF({ d, hash }: { d: DadosLaudo; hash: string }) {
  const saida = d.tipo === 'saida';
  const titulo = saida ? 'LAUDO DE VISTORIA DE SAÍDA' : 'LAUDO DE VISTORIA DE ENTRADA';
  const cor = d.imobiliaria.cor;

  return (
    <Document title={`${titulo} ${d.numero}`} author={d.imobiliaria.nome} creator="Vistoria de Imóveis" language="pt-BR">
      <Page size="A4" style={s.pagina}>
        {/* 7. Rodapé (repete em todas as páginas) */}
        <Text style={[s.rodapeTexto, { left: 32 }]} fixed>Laudo {d.numero} · Código de verificação: {hashCurto(hash)}</Text>
        <Text style={{ position: 'absolute', bottom: 18, left: 32, right: 32, fontSize: 7, color: CINZA, textAlign: 'right' }} fixed render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        <View style={s.rodapeLinha} fixed />
        {/* lineHeight fica nesta caixa, e não na página: na página ele some com o número de página (limitação do react-pdf) */}
        <View style={{ fontSize: 8.5, lineHeight: 1.3 }}>
        {/* 1. Cabeçalho */}
        <View style={[s.cabecalho, { borderBottomColor: cor }]}>
          {d.imobiliaria.logo && <Image src={d.imobiliaria.logo} style={s.logo} />}
          <View style={{ maxWidth: 230 }}>
            <Text style={s.imobNome}>{d.imobiliaria.nome}</Text>
            {d.imobiliaria.razaoSocial !== d.imobiliaria.nome && <Text style={s.pequeno}>{d.imobiliaria.razaoSocial}</Text>}
            <Text style={s.pequeno}>{[d.imobiliaria.cnpj && `CNPJ ${d.imobiliaria.cnpj}`, d.imobiliaria.creci && `CRECI ${d.imobiliaria.creci}`].filter(Boolean).join(' · ')}</Text>
            <Text style={s.pequeno}>{d.imobiliaria.endereco}</Text>
            <Text style={s.pequeno}>{d.imobiliaria.contato}</Text>
          </View>
          <View style={s.tituloBox}>
            <Text style={[s.titulo, { color: cor }]}>{titulo}</Text>
            <Text>Nº {d.numero}</Text>
            <Text style={s.pequeno}>Emitido em {formatarDataHora(d.emitidoEm)}</Text>
          </View>
        </View>

        {/* 2. Identificação */}
        <Text style={s.secao}>Identificação</Text>
        <View style={s.grade}>
          <Bloco rotulo="Imóvel">
            <Text style={s.negrito}>{d.imovel.tipo}</Text>
            <Text>{d.imovel.endereco}</Text>
            {d.imovel.matricula ? <Text>Matrícula {d.imovel.matricula}</Text> : null}
          </Bloco>
          <Bloco rotulo="Contrato de locação">
            <Text style={s.negrito}>Nº {d.contrato.numero}</Text>
            <Text>Vigência: {formatarData(d.contrato.inicio)} a {formatarData(d.contrato.termino)}</Text>
            {d.entradaReferencia && <Text>Laudo de entrada: {d.entradaReferencia.numero} ({formatarData(d.entradaReferencia.data)})</Text>}
          </Bloco>
          <Bloco rotulo="Locador">
            <Text style={s.negrito}>{d.locador.nome}</Text>
            <Text>{d.locador.documento}</Text>
            <Text>{d.locador.email}</Text>
          </Bloco>
          <Bloco rotulo="Locatário">
            <Text style={s.negrito}>{d.locatario.nome}</Text>
            <Text>CPF {d.locatario.documento}{d.locatario.extra ? ` · ${d.locatario.extra}` : ''}</Text>
            <Text>{d.locatario.email}</Text>
          </Bloco>
          <Bloco rotulo="Avaliador / vistoriador">
            <Text style={s.negrito}>{d.avaliador.nome}</Text>
            <Text>CPF {d.avaliador.documento}{d.avaliador.extra ? ` · ${d.avaliador.extra}` : ''}</Text>
          </Bloco>
        </View>

        {/* 3. Resumo */}
        <Text style={s.secao}>Resumo</Text>
        <View style={s.resumo}>
          {[
            ['Itens', d.resumo.total, '#0f172a'],
            ['Conformes', d.resumo.conformes, COR_STATUS.conforme],
            ['Não conformes', d.resumo.naoConformes, COR_STATUS.nao_conforme],
            ['N/A', d.resumo.na, CINZA],
          ].map(([r, n, c]) => (
            <View key={String(r)} style={s.resumoCaixa}>
              <Text style={[s.resumoNumero, { color: String(c) }]}>{String(n)}</Text>
              <Text style={s.pequeno}>{String(r)}</Text>
            </View>
          ))}
        </View>
        {saida && (
          <View style={{ marginTop: 6 }}>
            <Text style={s.negrito}>Não conformidades novas (não existiam na entrada): {d.novasNaoConformidades.length}</Text>
            {d.novasNaoConformidades.map((n, i) => (
              <Text key={i}>• {n.ambiente} — {n.item}{n.observacao ? `: ${n.observacao}` : ''}</Text>
            ))}
          </View>
        )}

        {/* 4. Detalhamento por ambiente */}
        <Text style={s.secao} break={false}>Detalhamento por ambiente</Text>
        {d.ambientes.map((a) => (
          <View key={a.nome}>
            <Text style={[s.ambiente, { backgroundColor: cor }]} minPresenceAhead={60}>{a.nome}</Text>
            <View style={[s.linhaTabela, s.cabTabela]}>
              {saida ? (
                <>
                  <Text style={[s.celula, { width: '20%' }]}>Item</Text>
                  <Text style={[s.celula, { width: '40%' }]}>Entrada</Text>
                  <Text style={[s.celula, { width: '40%' }]}>Saída</Text>
                </>
              ) : (
                <>
                  <Text style={[s.celula, { width: '26%' }]}>Item</Text>
                  <Text style={[s.celula, { width: '14%' }]}>Status</Text>
                  <Text style={[s.celula, { width: '60%' }]}>Observação e fotos</Text>
                </>
              )}
            </View>
            {a.itens.map((it, i) => <LinhaItem key={i} item={it} saida={saida} />)}
          </View>
        ))}

        {/* 6. Termo e assinaturas */}
        <View wrap={false}>
          <Text style={s.secao}>Termo de concordância</Text>
          <Text style={{ textAlign: 'justify' }}>
            {saida
              ? `As partes declaram ter conferido o presente laudo de vistoria de saída, elaborado em comparação com o laudo de entrada nº ${d.entradaReferencia?.numero ?? '—'}. Conforme o art. 23, inciso III, da Lei nº 8.245/1991, as deteriorações decorrentes do uso normal do imóvel não são consideradas não conformidades.`
              : 'As partes declaram ter conferido o presente laudo, que descreve o estado do imóvel e de seus itens na data da vistoria de entrada, nos termos do art. 22, inciso V, da Lei nº 8.245/1991. O locatário deverá restituir o imóvel no estado em que o recebeu, salvo as deteriorações decorrentes do uso normal (art. 23, inciso III).'}
          </Text>
          <View style={s.assinaturas}>
            {[
              ['Avaliador', d.avaliador],
              ['Locatário', d.locatario],
              ['Locador', d.locador],
            ].map(([papel, p]) => {
              const pessoa = p as DadosLaudo['avaliador'];
              return (
                <View key={String(papel)} style={s.assinaturaBox}>
                  {pessoa.assinatura ? <Image src={pessoa.assinatura} style={s.assinaturaImg} /> : <View style={{ height: 42 }} />}
                  <View style={s.assinaturaLinha}>
                    <Text style={s.negrito}>{pessoa.nome}</Text>
                    <Text style={s.pequeno}>{String(papel)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* 5. Anexo fotográfico */}
        {d.incluirAnexo && d.anexo.length > 0 && (
          <View break>
            <Text style={s.secao}>Anexo fotográfico</Text>
            <View style={s.anexoGrade}>
              {d.anexo.map((f) => (
                <View key={f.rotulo} style={s.anexoFoto} wrap={false}>
                  <Image src={f.ampliada!} style={s.anexoImg} />
                  <Text style={s.pequeno}>
                    {f.rotulo} · {formatarDataHora(f.tiradaEm)}{f.gps ? ` · GPS ${f.gps}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        </View>
      </Page>
    </Document>
  );
}
