// Script para a Shelly Plug PM Gen3 do carro (Scripts -> Create script -> colar -> Start + "Run on startup").
// Envia leituras do contador de energia (Wh acumulado) para o Firestore da app, na coleção 'consumo' (div: 'carro').
// A app calcula kWh por carregamento e por mês pela diferença do contador.
// NÃO TESTADO em hardware: validar com o log da consola do script (ver README).

let CFG = {
  apiKey: "AIzaSyAlMMkCCaYbTvNyAB3CXOU3l9__0GDHAoM", // chave pública do Firebase (config.js)
  projeto: "contas-casa-d3777",
  email: "carro@contas-casa.pt",
  senha: "COLOCAR_AQUI",          // palavra-passe da conta técnica (só pode criar leituras do carro)
  limInicio: 200,                  // W: acima disto = a carregar
  limFim: 50,                      // W: abaixo disto durante minFim minutos = carregamento acabou
  minFim: 10
};

let carregando = false;
let baixos = 0;
let diaEnviado = -1;
let fila = [];
let aEnviar = false;

function iso(u) {
  let d = Math.floor(u / 86400), s = u - d * 86400;
  let z = d + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
  let yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  let y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  let mp = Math.floor((5 * doy + 2) / 153), dd = doy - Math.floor((153 * mp + 2) / 5) + 1;
  let m = mp < 10 ? mp + 3 : mp - 9; if (m <= 2) y = y + 1;
  function p(n) { return (n < 10 ? "0" : "") + n; }
  return y + "-" + p(m) + "-" + p(dd) + "T" + p(Math.floor(s / 3600)) + ":" + p(Math.floor((s % 3600) / 60)) + ":" + p(s % 60) + "Z";
}

function enviar() {
  if (aEnviar || fila.length === 0) return;
  aEnviar = true;
  Shelly.call("HTTP.Request", {
    method: "POST", timeout: 20,
    url: "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + CFG.apiKey,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: CFG.email, password: CFG.senha, returnSecureToken: true })
  }, function (r, ec, em) {
    let tok = null;
    if (ec === 0 && r && r.code === 200) { try { tok = JSON.parse(r.body).idToken; } catch (e) {} }
    if (!tok) { print("login falhou", ec, r && r.code); aEnviar = false; return; }
    let it = fila[0];
    Shelly.call("HTTP.Request", {
      method: "POST", timeout: 20,
      url: "https://firestore.googleapis.com/v1/projects/" + CFG.projeto + "/databases/(default)/documents/consumo",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + tok },
      body: JSON.stringify({ fields: {
        div: { stringValue: "carro" }, ts: { stringValue: it.ts },
        energia_wh: { doubleValue: it.wh }, power_w: { doubleValue: it.w }, estado: { stringValue: it.estado } } })
    }, function (r2, ec2) {
      aEnviar = false;
      if (ec2 === 0 && r2 && r2.code === 200) { fila.splice(0, 1); print("enviado", it.estado, it.wh); if (fila.length) enviar(); }
      else print("envio falhou", ec2, r2 && r2.code);
    });
  });
}

function registar(estado, st, u) {
  if (fila.length >= 30) fila.splice(0, 1);
  fila.push({ ts: iso(u), wh: Math.round(st.aenergy.total * 100) / 100, w: st.apower, estado: estado });
  enviar();
}

Timer.set(60000, true, function () {
  let u = Shelly.getComponentStatus("sys").unixtime;
  if (!u || u < 1700000000) return; // sem hora (NTP) ainda
  let st = Shelly.getComponentStatus("switch:0");
  if (!st || !st.aenergy) return;
  let w = st.apower;
  if (!carregando && w > CFG.limInicio) { carregando = true; baixos = 0; registar("inicio", st, u); }
  else if (carregando) {
    if (w < CFG.limFim) { baixos++; if (baixos >= CFG.minFim) { carregando = false; registar("fim", st, u); } }
    else baixos = 0;
  }
  let dia = Math.floor(u / 86400);
  if (!carregando && dia !== diaEnviado) { diaEnviado = dia; registar("diario", st, u); }
  if (fila.length && !aEnviar) enviar();
});
