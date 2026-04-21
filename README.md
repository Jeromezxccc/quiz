# 🛡️ QuizGuard (Anti-Cheat Web App) Setup Guide

Ito ang official guide para ma-setup at mapagana mo ang QuizGuard (Web Version) sa bagong laptop mo. Sundin lang nang mabuti ang mga steps sa ibaba.

---

## 🛠️ Mga Kailangang I-install (Prerequisites)

Bago mo ma-run ang system, kailangan mo munang i-install ang mga ito sa bago mong laptop:

1. **Visual Studio Code (VS Code)**
   - Ito ang gagamitin mo para buksan ang buong code.
   - **Link:** [Download VS Code](https://code.visualstudio.com/)
   - *Extension na kailangan:* Sa loob ng VS Code, pumunta sa Extensions (Ctrl+Shift+X) at hanapin ang **Live Server** (by Ritwick Dey). I-install ito dahil kailangan para ma-run yung HTML files.

2. **Node.js (Para sa Database)**
   - Kailangan ito para magamit yung `json-server` na nagsisilbing database at backend API ng system (ang nagbabasa ng `db.json`).
   - **Link:** [Download Node.js](https://nodejs.org/) (Piliin yung "LTS" version at i-install. I-next next lang hanggang matapos).

---

## 📂 Paano ilipat sa bagong laptop?

1. Kopyahin ang buong folder ng `anti-cheat-quiz` mula sa luma mong laptop papunta sa flash drive.
2. I-paste ang folder sa bagong laptop (halimbawa sa Documents o Desktop).
3. Ingatan na huwag ma-delete ang file na `db.json` dahil nandito naka-save ang lahat ng user accounts (admin/students), quizzes, at records. Kung gusto mo i-reset ang database, pwede kang mag-iwan lang ng default admin at i-delete yung ibang laman.

---

## 🚀 Paano i-Run ang System?

May dalawang parte para mapagana ang system: ang **Database** at ang **Website (Frontend)**. Kailangan sabay silang tumatakbo.

### Step 1: I-run ang Database (JSON Server)
1. Buksan ang buong folder ng `anti-cheat-quiz` sa **VS Code**.
2. Sa VS Code, magbukas ng Terminal (`Terminal -> New Terminal` sa menu bar o press `Ctrl` + `~`).
3. I-type ang command na ito at i-press ang Enter:
   ```bash
   npx json-server --watch db.json --port 3000
   ```
   *(Kung first time mo i-run ito sa laptop na yun, baka mag-prompt na i-install ang json-server package, press mo lang `y` at Enter).*
4. Kapag nakita mo na sa terminal na "JSON Server is running" sa `http://localhost:3000`, ibig sabihin gumagana na ang database mo. **Huwag mong isasara ang terminal na ito habang ginagamit ang system.**

### Step 2: I-run ang Website (Frontend)
1. Habang naka-open ang project sa VS Code, hanapin sa gilid ang `index.html` o `login.html`.
2. Sa pinaka-ibabang kanang bahagi ng VS Code, i-click ang **"Go Live"** button. 
   - *(Alternative: I-right click ang `index.html` tapos piliin ang "Open with Live Server".)*
3. Awtomatikong magbubukas ang Google Chrome o default browser mo at pwede mo nang gamitin ang QuizGuard.

---

## 💡 Importanteng Paalala
- **Hindi makaka-login or maglo-load:** Kapag blangko lang ang mga listahan o walang nangyayari pag nag-login ka, ibig sabihin hindi tumatakbo ang **Step 1** (Database). Laging i-run muna ang json-server.
- **Kung ayaw gumana ng npx command:** Siguraduhing nai-install mo ng maayos ang Node.js. Kapag bagong install ang Node.js, kailangan mong i-restart muna ang iyong laptop o isara at buksang muli ang VS Code para mabasa ang command.
