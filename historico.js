// Histórico mensal copiado à mão da app SmartThings (Monitorização energética), em kWh.
// A app soma a isto o que o PC lê a partir de 'atualizado' (novembro é parcial: dia 1 até esta data).
// Para acrescentar meses, juntar linhas abaixo.
export const HIST_ST = {
  atualizado: '2026-11-22T11:02:00Z',
  meses: {
    sala: { '2026-08': 4.0, '2026-09': 11.4, '2026-10': 3.6, '2026-11': 26.5 },
    quarto: { '2026-08': 2.7, '2026-09': 2.8, '2026-10': 3.2, '2026-11': 8.3 },
  },
};

// Carro (tomada Shelly Plug PM Gen3): energia medida antes de a app começar a receber leituras, em kWh.
// Vem do contador da tomada (21 436 Wh às 11:44 UTC de 06/12; coincide com os 21,4 kWh de dezembro no Shelly Cloud).
// A app soma a isto o que a tomada enviar a partir de 'atualizado'.
export const HIST_CARRO = {
  atualizado: '2026-12-06T11:44:24Z',
  meses: { '2026-12': 21.436 },
  // Odómetro estimado no início do mês (odómetro de 06/12 menos os 153 km de 01 a 05/12 da Bluelink).
  odo: { '2026-12': 91667.9 },
};
