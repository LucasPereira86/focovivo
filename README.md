# 🌿 FocoVivo

![License](https://img.shields.io/badge/license-MIT-green)
![Status](https://img.shields.io/badge/status-active-brightgreen)
![Firebase](https://img.shields.io/badge/Firebase-integrated-orange)

> **Produtividade sem Esgotamento. Foco com Equilíbrio.**

Plataforma completa de gestão de burnout, foco e produtividade. Combina técnica Pomodoro inteligente, gamificação saudável e acompanhamento de bem-estar emocional.

---

## ✨ Preview

![FocoVivo Dashboard](assets/mockup-dashboard.png)

---

## 🚀 Funcionalidades

| Recurso | Descrição |
|---------|-----------|
| ⏱️ **Timer Pomodoro** | Modos de foco, pausa curta e longa com tempos personalizáveis |
| 🎮 **Gamificação** | Sistema de XP, níveis e 12 conquistas desbloqueáveis |
| 📊 **Dashboard** | Gráficos de produtividade semanal e tendências de humor |
| 🧘 **Check-in de Humor** | Registro diário de bem-estar com escala de 1-5 |
| 👥 **Times** | Crie equipes, convide membros e veja estatísticas coletivas |
| 🌙 **Modo Escuro** | Interface adaptável para uso noturno |
| 🔔 **Notificações** | Alertas de pausa e lembretes de bem-estar |
| 🔐 **Autenticação** | Login seguro com Firebase Authentication |

---

## 🛠️ Tecnologias

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat&logo=chartdotjs&logoColor=white)

---

## 📁 Estrutura do Projeto

```
focovivo/
├── 📄 index.html           # Landing page
├── 📄 login.html           # Página de login
├── 📄 register.html        # Página de cadastro
├── 📄 app.html             # Dashboard principal
├── 📁 styles/
│   ├── index.css           # Design system
│   ├── auth.css            # Estilos de autenticação
│   └── app.css             # Estilos do app + dark mode
├── 📁 scripts/
│   ├── firebase-config.js  # Configuração Firebase
│   ├── auth.js             # Autenticação
│   ├── pomodoro.js         # Timer Pomodoro
│   ├── gamification.js     # XP, níveis, conquistas
│   ├── mood.js             # Check-in de humor
│   ├── dashboard.js        # Gráficos e estatísticas
│   ├── teams.js            # Gestão de times
│   └── app.js              # Controller principal
└── 📁 assets/              # Imagens e ícones
```

---

## ⚡ Como Executar

### 1. Clone o repositório
```bash
git clone https://github.com/seu-usuario/focovivo.git
cd focovivo
```

### 2. Configure o Firebase
- Crie um projeto no [Firebase Console](https://console.firebase.google.com)
- Ative **Authentication** (Email/Password)
- Crie um **Firestore Database** em modo de teste
- Copie as credenciais para `scripts/firebase-config.js`

### 3. Execute
Abra `index.html` no navegador ou use um servidor local:
```bash
npx serve .
```

---

## 🎯 Roadmap

- [x] Timer Pomodoro funcional
- [x] Sistema de gamificação
- [x] Dashboard com gráficos
- [x] Check-in de humor
- [x] Gestão de times
- [ ] PWA (Progressive Web App)
- [ ] Integração com Stripe (pagamentos)
- [ ] App mobile (React Native)

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 👨‍💻 Autor

Desenvolvido com 💚 para ajudar pessoas a trabalhar melhor, não mais.

---

⭐ **Se este projeto te ajudou, deixe uma estrela!**
