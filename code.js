// ================================
//  NAVIGAÇÃO ENTRE TELAS
// ================================
const navButtons = document.querySelectorAll(".nav-btn");
const screens = document.querySelectorAll("section");

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    screens.forEach((s) => s.classList.remove("active"));
    document.getElementById(btn.dataset.target).classList.add("active");
  });
});

// ================================
//  MENU DO USUÁRIO
// ================================
const userIcon = document.getElementById("user-icon");
const dropdown = document.getElementById("user-dropdown");

userIcon.addEventListener("click", () => {
  dropdown.classList.toggle("show");
});

document.addEventListener("click", (e) => {
  if (!userIcon.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.classList.remove("show");
  }
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  dropdown.classList.remove("show");
  // Logout do backend (destroi sessão)
  try {
    await fetch('http://localhost:5000/auth/logout', {
      method: 'POST',
      credentials: 'include'
    });
  } catch (error) {
    console.error('Erro ao fazer logout no backend:', error);
  }
  // Logout do Firebase
  await window.auth.signOut();
  window.location.href = 'index.html';
});

// ================================
//  CONVERSOR DE CRIPTOMOEDAS
// ================================
const amountInput = document.getElementById("amount");
const fromCurrencySelect = document.getElementById("from-currency");
const toCurrencySelect = document.getElementById("to-currency");
const resultDiv = document.getElementById("converter-result");

const API_KEY = "INSIRA_SUA_KEY_AQUI"; // substitua pela sua
const API_URL = "https://min-api.cryptocompare.com/data/price";

// Mapeamento de símbolos para IDs do CoinGecko (gratuito, sem chave)
const coinGeckoIds = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  USDT: 'tether',
  XRP: 'ripple',
  LTC: 'litecoin',
  USD: 'usd' // Para conversões
};

async function getPriceUSD(symbol) {
  // Removido fallback direto para APIs externas devido a CORS
  // Todas as chamadas devem passar pelo backend
  console.warn("getPriceUSD chamado diretamente - deve usar backend");
  return null;
}

// ================================
//  GPU.js - Inicialização leve
// ================================
let gpu = null;

function initializeGPU() {
  try {
    if (typeof GPU !== "undefined") {
      gpu = new GPU();
      console.log("✅ GPU.js inicializado!");
    }
  } catch (err) {
    console.warn("⚠️ GPU.js não pôde inicializar, usando CPU:", err);
    gpu = null;
  }
}

initializeGPU();

// ================================
//  FUNÇÃO DE CONVERSÃO COM BACKEND
// ================================
async function convert() {
  const amount = parseFloat(amountInput.value);
  const from = fromCurrencySelect.value;
  const to = toCurrencySelect.value;

  if (!amount || amount <= 0) {
    resultDiv.textContent = "Digite uma quantidade válida.";
    return;
  }

  try {
    // Usa o backend sem token
    const response = await fetch('http://localhost:5000/api/converter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ amount, from, to })
    });

    if (response.ok) {
      const data = await response.json();
      resultDiv.textContent = `${amount} ${from} = ${data.convertedAmount.toFixed(6)} ${to}`;
      return;
    }

    resultDiv.textContent = "Erro: Não foi possível conectar ao servidor. Verifique se o backend está rodando.";
  } catch (error) {
    console.error("Erro na conversão:", error);
    resultDiv.textContent = "Erro na conversão. Tente novamente.";
  }
}

amountInput.addEventListener("input", convert);
fromCurrencySelect.addEventListener("change", convert);
toCurrencySelect.addEventListener("change", convert);

// Restringir entrada apenas a números no campo de quantidade
amountInput.addEventListener("input", function(e) {
  // Remove qualquer caractere que não seja número ou ponto decimal
  this.value = this.value.replace(/[^0-9.]/g, '');
  // Garante apenas um ponto decimal
  const parts = this.value.split('.');
  if (parts.length > 2) {
    this.value = parts[0] + '.' + parts.slice(1).join('');
  }
});

// ================================
//  TABELA DE PREÇOS EM TEMPO REAL
// ================================
async function loadCryptoTable() {
  const symbols = ["BTC","ETH","USDT","XRP","LTC"];
  const tbody = document.querySelector("#crypto-table tbody");
  tbody.innerHTML = "";

  try {
    // Usa o backend sem token
    const response = await fetch('http://localhost:5000/api/market');

    if (response.ok) {
      const data = await response.json();
      data.data.forEach(coin => {
        const row = `
          <tr>
            <td>${coin.symbol}</td>
            <td>$${coin.price}</td>
            <td class="${coin.change_24h>=0?'positive':'negative'}">${coin.change_24h.toFixed(2)}%</td>
            <td>${new Date().toLocaleTimeString()}</td>
          </tr>
        `;
        tbody.innerHTML += row;
      });
      return;
    }

    console.warn("Tabela não pôde ser carregada - backend indisponível");
  } catch (error) {
    console.error("Erro ao carregar tabela de preços:", error);
  }
}

setInterval(loadCryptoTable, 30000); // 30s em vez de 3s
loadCryptoTable();
convert();


// ================================
//  NOTÍCIAS DE CRIPTOMOEDAS
// ================================
async function carregarNoticias() {
  const container = document.getElementById("news-container");
  if (!container) return;

  container.innerHTML = "<p>📰 Carregando notícias...</p>";

  try {
    // Usa o backend sem token
    const response = await fetch('http://localhost:5000/api/news');

    if (response.ok) {
      const data = await response.json();

      if (!data || !data.data || data.data.length === 0) {
        container.innerHTML = "<p>Nenhuma notícia encontrada.</p>";
        return;
      }

      container.innerHTML = data.data.slice(0, 6)
        .map(
          (n) => `
          <div class="news-card">
            <div class="news-content">
              <h3>${n.title}</h3>
              <p>${n.description.substring(0, 120)}...</p>
              <a href="${n.url}" target="_blank" class="news-link">Ler mais</a>
              <p class="news-date">${new Date(n.date).toLocaleString()}</p>
            </div>
          </div>
        `
        )
        .join("");
      return;
    }

    container.innerHTML = "<p>Erro ao carregar notícias - backend indisponível.</p>";
  } catch (error) {
    console.error("Erro ao carregar notícias:", error);
    container.innerHTML = "<p>Erro ao carregar notícias. Tente novamente mais tarde.</p>";
  }
}

// Atualiza a cada 2 minutos
setInterval(carregarNoticias, 120000);
carregarNoticias();
