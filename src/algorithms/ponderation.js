function calcularRelevanciaDespesas(despesas) {
    // Filtra apenas despesas
    const gastos = despesas.filter(d => d.type === 'expense');
    if (gastos.length === 0) return [];
  
    // Função auxiliar para categorizar horário em turnos
    const obterTurno = (dateTime) => {
      const hora = new Date(dateTime).getHours();
      if (hora >= 6 && hora < 12) return 'Manhã (06h-11h)';
      if (hora >= 12 && hora < 18) return 'Tarde (12h-17h)';
      if (hora >= 18 && hora <= 23) return 'Noite (18h-23h)';
      return 'Madrugada (00h-05h)';
    };
  
    // 1. Agrupamento por Gênero
    const grupos = {};
  
    gastos.forEach(item => {
      const genero = item.gender;
      const valor = parseFloat(item.amount);
      const local = item.location || 'Não informado';
      const turno = obterTurno(item.date_time);
  
      if (!grupos[genero]) {
        grupos[genero] = {
          genero,
          valorTotal: 0,
          quantidade: 0,
          locais: {},
          turnos: {}
        };
      }
  
      grupos[genero].valorTotal += valor;
      grupos[genero].quantidade += 1;
      grupos[genero].locais[local] = (grupos[genero].locais[local] || 0) + 1;
      grupos[genero].turnos[turno] = (grupos[genero].turnos[turno] || 0) + 1;
    });
  
    // 2. Extração das métricas dominantes de cada gênero
    const listaConsolidada = Object.values(grupos).map(g => {
      // Encontra o local mais frequente e sua contagem
      const [localMaisFrequente, freqLocal] = Object.entries(g.locais)
        .sort((a, b) => b[1] - a[1])[0];
  
      // Encontra o turno mais frequente e sua contagem
      const [turnoMaisFrequente, freqTurno] = Object.entries(g.turnos)
        .sort((a, b) => b[1] - a[1])[0];
  
      return {
        genero: g.genero,
        valorTotal: Number(g.valorTotal.toFixed(2)),
        quantidade: g.quantidade,
        localDominante: { nome: localMaisFrequente, ocorrencias: freqLocal },
        turnoDominante: { nome: turnoMaisFrequente, ocorrencias: freqTurno }
      };
    });
  
    // 3. Encontrar os valores máximos para normalização (escala 0 a 1)
    const maxValor = Math.max(...listaConsolidada.map(i => i.valorTotal));
    const maxQtd = Math.max(...listaConsolidada.map(i => i.quantidade));
    const maxLocal = Math.max(...listaConsolidada.map(i => i.localDominante.ocorrencias));
    const maxTurno = Math.max(...listaConsolidada.map(i => i.turnoDominante.ocorrencias));
  
    // Pesos conforme ordem: Valor > Quantidade > Local > Horário
    const PESOS = { valor: 0.40, quantidade: 0.30, local: 0.20, horario: 0.10 };
  
    // 4. Cálculo do Score Final
    const resultadoPonderado = listaConsolidada.map(item => {
      const normValor = item.valorTotal / maxValor;
      const normQtd = item.quantidade / maxQtd;
      const normLocal = item.localDominante.ocorrencias / maxLocal;
      const normHorario = item.turnoDominante.ocorrencias / maxTurno;
  
      const score = (
        (normValor * PESOS.valor) +
        (normQtd * PESOS.quantidade) +
        (normLocal * PESOS.local) +
        (normHorario * PESOS.horario)
      ) * 100; // Multiplicado por 100 para leitura percentual (0 a 100)
  
      return {
        ...item,
        scoreRelevancia: Number(score.toFixed(2))
      };
    });
  
    // Ordena do maior score para o menor
    return resultadoPonderado.sort((a, b) => b.scoreRelevancia - a.scoreRelevancia);
  }