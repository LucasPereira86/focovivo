# FocoVivo

🌿 **Produtividade sem Esgotamento. Foco com Equilíbrio.**

Plataforma de gestão de burnout, foco e produtividade com Pomodoro inteligente, gamificação e acompanhamento de bem-estar.

## Funcionalidades

- ⏱️ Timer Pomodoro com modos personalizáveis
- 🎮 Gamificação (XP, níveis, conquistas)
- 📊 Dashboard com gráficos de progresso
- 🧘 Check-in diário de humor
- 👥 Gestão de times
- 🌙 Modo escuro
- 🔐 Autenticação Firebase

## Tecnologias

- HTML5, CSS3, JavaScript (Vanilla)
- Firebase (Authentication + Firestore)
- Chart.js

## Como usar

1. Clone o repositório
2. Configure suas credenciais Firebase em `scripts/firebase-config.js`
3. Ative Authentication (Email/Password) no Firebase Console
4. Crie um Firestore Database em modo de teste
5. Abra `index.html` no navegador

## Estrutura

```
focusflow/
├── index.html          # Landing page
├── login.html          # Login
├── register.html       # Cadastro
├── forgot-password.html
├── app.html            # Dashboard principal
├── styles/
│   ├── index.css       # Design system
│   ├── auth.css        # Estilos de autenticação
│   └── app.css         # Estilos do app
├── scripts/
│   ├── firebase-config.js
│   ├── auth.js
│   ├── pomodoro.js
│   ├── gamification.js
│   ├── mood.js
│   ├── dashboard.js
│   ├── teams.js
│   └── app.js
└── assets/
    └── (imagens)
```

## Licença

MIT
